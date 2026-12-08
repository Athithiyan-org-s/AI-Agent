"""Private CPU embedding service. Model files are provisioned by the operator."""
from contextlib import asynccontextmanager
from pathlib import Path
from threading import Lock
from typing import Literal, Annotated
import os

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from semantic_embeddings import embedding_version, validate_vectors

Text = Annotated[str, Field(min_length=1, max_length=1024)]


class RequestBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    version: str = Field(max_length=80)
    kind: Literal["query", "document"]
    texts: list[Text] = Field(min_length=1, max_length=64)


@asynccontextmanager
async def lifespan(app):
    from sentence_transformers import SentenceTransformer

    version = embedding_version()
    directory = Path(os.environ["AI_EMBEDDING_MODEL_DIR"]).resolve(strict=True)
    if not directory.is_dir() or directory.name != version.rsplit(":", 1)[1]:
        raise RuntimeError("Mount an approved local model revision directory")
    # The model snapshot is an operator-trusted artifact, never a user upload.
    model = SentenceTransformer(str(directory), device="cpu", truncate_dim=256,
                                local_files_only=True, trust_remote_code=False,
                                model_kwargs={"use_safetensors": True})
    model.eval()
    app.state.model = model
    app.state.version = version
    app.state.lock = Lock()
    yield
    del app.state.model


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/health")
def health():
    return {"status": "ready"}


@app.post("/embed")
def embeddings(body: RequestBody):
    if body.version != app.state.version or (body.kind == "query" and len(body.texts) != 1):
        raise HTTPException(400, "Invalid embedding request")
    if not app.state.lock.acquire(blocking=False):
        raise HTTPException(503, "Embedding capacity exhausted")
    try:
        encode = app.state.model.encode_query if body.kind == "query" else app.state.model.encode_document
        result = encode(body.texts, batch_size=8, normalize_embeddings=True,
                        convert_to_numpy=True, show_progress_bar=False).tolist()
        # Round only after normalization; keep the payload within the SQL batch bound.
        vectors = [[round(float(x), 8) for x in row] for row in result]
        return {"version": app.state.version, "vectors": validate_vectors(vectors, len(body.texts))}
    except Exception:
        raise HTTPException(503, "Embedding unavailable") from None
    finally:
        app.state.lock.release()
