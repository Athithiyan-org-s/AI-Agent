"""Operator-only, offline bounded training on an approved local dataset.

Supports supervised sequence classification and causal language-model fine-tuning.
No dataset/model download, telemetry, remote code, provider keys, or auto-publication.
"""
import argparse
import hashlib
import json
import os
import random
from pathlib import Path

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"

MAX_DATASET = 16 * 1024 * 1024
MAX_EXAMPLES = 5000


def read_dataset(path: Path, digest: str, mode: str, labels: int):
    if path.is_symlink() or not path.is_file() or path.stat().st_size > MAX_DATASET:
        raise ValueError("Invalid dataset file")
    data = path.read_bytes()
    if len(data) > MAX_DATASET or hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Dataset approval digest mismatch")
    rows = []
    for line in data.splitlines():
        if not line.strip():
            continue
        row = json.loads(line)
        if not isinstance(row, dict) or set(row) != ({"text", "label"} if mode == "classification" else {"text"}):
            raise ValueError("Invalid dataset record")
        if not isinstance(row["text"], str) or not 1 <= len(row["text"].encode()) <= 8192:
            raise ValueError("Invalid dataset text")
        if mode == "classification" and (type(row["label"]) is not int or not 0 <= row["label"] < labels):
            raise ValueError("Invalid label")
        rows.append(row)
        if len(rows) > MAX_EXAMPLES:
            raise ValueError("Dataset exceeds example limit")
    if len(rows) < 10:
        raise ValueError("At least ten approved examples required")
    return rows


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model-dir", type=Path, required=True)
    p.add_argument("--dataset", type=Path, required=True)
    p.add_argument("--dataset-sha256", required=True)
    p.add_argument("--approved-data", action="store_true", required=True)
    p.add_argument("--output", type=Path, required=True)
    p.add_argument("--mode", choices=("classification", "causal-lm"), default="classification")
    p.add_argument("--labels", type=int, choices=range(2, 33), default=2)
    p.add_argument("--epochs", type=int, choices=range(1, 4), default=1)
    p.add_argument("--batch-size", type=int, choices=range(1, 9), default=1)
    p.add_argument("--device", choices=("cpu", "cuda"), default="cpu")
    args = p.parse_args()
    if args.output.exists() or args.output.is_symlink() or args.model_dir.is_symlink() or not args.model_dir.is_dir():
        raise ValueError("Use a trusted model directory and a new output path")
    rows = read_dataset(args.dataset, args.dataset_sha256, args.mode, args.labels)
    import torch
    from transformers import AutoTokenizer, AutoModelForSequenceClassification, AutoModelForCausalLM
    if args.device == "cuda" and not torch.cuda.is_available():
        raise RuntimeError("CUDA device unavailable")
    torch.manual_seed(42)
    random.Random(42).shuffle(rows)
    split = max(1, len(rows) // 10)
    val_rows, train_rows = rows[:split], rows[split:]
    tokenizer = AutoTokenizer.from_pretrained(str(args.model_dir), local_files_only=True, trust_remote_code=False)
    if tokenizer.pad_token_id is None:
        if tokenizer.eos_token_id is None:
            raise ValueError("Model requires a supported padding token")
        tokenizer.pad_token = tokenizer.eos_token
    kwargs = {"local_files_only": True, "trust_remote_code": False, "use_safetensors": True}
    if args.mode == "classification":
        model = AutoModelForSequenceClassification.from_pretrained(str(args.model_dir),
            num_labels=args.labels, ignore_mismatched_sizes=True, **kwargs)
    else:
        model = AutoModelForCausalLM.from_pretrained(str(args.model_dir), **kwargs)
    model.config.pad_token_id = tokenizer.pad_token_id
    if sum(parameter.numel() for parameter in model.parameters()) > 1_000_000_000:
        raise ValueError("Training model exceeds one-billion-parameter bound")
    device = torch.device(args.device)
    model.to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=2e-5)

    def batches(records):
        for offset in range(0, len(records), args.batch_size):
            batch = records[offset:offset + args.batch_size]
            inputs = tokenizer([row["text"] for row in batch], padding=True, truncation=True,
                               max_length=256, return_tensors="pt")
            inputs = {key: value.to(device) for key, value in inputs.items()}
            if args.mode == "classification":
                inputs["labels"] = torch.tensor([row["label"] for row in batch], device=device)
            else:
                labels = inputs["input_ids"].clone()
                labels[inputs["attention_mask"] == 0] = -100
                if labels.shape[1] < 2:
                    raise ValueError("Causal LM record needs at least two tokens")
                inputs["labels"] = labels
            yield inputs

    model.train()
    for epoch in range(args.epochs):
        random.Random(42 + epoch).shuffle(train_rows)
        for inputs in batches(train_rows):
            optimizer.zero_grad(set_to_none=True)
            loss = model(**inputs).loss
            if not bool(torch.isfinite(loss)):
                raise RuntimeError("Nonfinite training loss")
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0, error_if_nonfinite=True)
            optimizer.step()
    model.eval()
    losses = []
    with torch.no_grad():
        for inputs in batches(val_rows):
            loss = model(**inputs).loss
            if not bool(torch.isfinite(loss)):
                raise RuntimeError("Nonfinite validation loss")
            losses.append(float(loss))
    args.output.mkdir(parents=False, exist_ok=False)
    model.save_pretrained(args.output, safe_serialization=True)
    tokenizer.save_pretrained(args.output)
    # Record aggregate metrics and artifact hashes, not dataset contents.
    manifest = {"mode": args.mode, "dataset_sha256": args.dataset_sha256, "examples": len(rows),
                "epochs": args.epochs, "device": args.device, "mean_holdout_loss": sum(losses) / len(losses),
                "artifacts": {}}
    for artifact in sorted(args.output.iterdir()):
        if artifact.is_file():
            with artifact.open("rb") as stream:
                manifest["artifacts"][artifact.name] = hashlib.file_digest(stream, "sha256").hexdigest()
    (args.output / "training-manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
