# Isolated local training (Sprint 6)

The training runner uses local PyTorch/Transformers weights with safetensors,
no remote code, no provider credentials, and no network during container
execution. CPU is the default; the CUDA image selects the pinned cu128 PyTorch
wheel and one explicitly provisioned GPU. GPU allocator fraction is bounded,
but is not a hard bound on all CUDA driver/workspace allocations. No fallback
from an explicitly requested GPU to CPU. Real GPU/driver compatibility remains
unverified.

Use private read-only model and dataset mounts, and separate writable private
output/checkpoint paths. Create an independently reviewed model JSON with exactly
`model_id`, `revision`, `license`, `license_review` (review record reference),
and `artifacts` mapping each flat regular model file to SHA-256. Do not include
the manifest inside the approved model directory. Dataset manifest fields:
`dataset_sha256`, `license`, `consent_reference`, `purpose`,
`approved_for_training` (true). Review both manifests and pin their digests.
These records express operator approval, not an automated licensing determination.
Never use private workspace data without appropriate consent.

The CLI requires `--approved-data`, model and dataset manifests and their exact
digests. It bounds example size/count, parameter count, steps, wall-clock
checks between batches, epochs, batch size, CPU threads, and optional CUDA
allocator budget. Epoch checkpoints contain safe weights, tokenizer and
provenance (not optimizer pickle state); use a newly approved manifest for a
warm start. Interrupted outputs without the final manifest are not publishable.
Container memory, CPU, PID and external time limits supplement Python budgets.
No checkpoint is published to a hosted service or automatically installed for
inference.

The optional Compose file defines separate CPU and CUDA training profiles.
Use the explicit training command with local paths, license/consent manifests,
and approved digests. Output root must exist with permissions for UID 65532;
use a new output subdirectory for each run. No training, model conversion,
download, GPU activation or deployment was performed by this change.

## Transformers inference

The same Python local completion adapter can use an explicitly selected
Transformers/PyTorch causal model instead of llama.cpp. Choose
`compose.yaml` + `compose.torch-ai.yaml` (not the GGUF overlay). The
`local-ai` profile exposes the same authenticated loopback-only listener
at port 8040; the local durable-worker profile remains compatible. Set
`THINKFRAME_TORCH_MODEL_DIR`, `THINKFRAME_TORCH_MODEL_MANIFEST_PATH`, and
`THINKFRAME_TORCH_MODEL_MANIFEST_SHA256` to the independently approved,
read-only model directory and exact manifest. Use the existing model-token
file configuration. The manifest must include a usable local chat template,
safe weights, revision, license review, and exact artifact hashes. No model
download, remote code, tool calls, or hosted fallback is supported.

For CUDA, also select `compose.torch-cuda.yaml` and explicitly choose one
GPU and its memory admission budget. Allocation limits are not a dedicated
VRAM partition. CPU and CUDA do not silently fall back to each other.
The listener processes one generation at a time, with a 4096-token maximum
context, 512-token output cap, and cooperative generation deadline. A
cancelled client can discard its response; an already-running model kernel
cannot be interrupted by an HTTP disconnect. Actual model compatibility,
GPU hardware, licenses, and resource limits still require operator acceptance.
