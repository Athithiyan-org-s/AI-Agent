#!/bin/sh
set -eu
: "${THINKFRAME_LOCAL_MODEL_SHA256:?Provision a trusted model digest}"
test -r /run/secrets/local-model-token
/opt/thinkframe/gguf-guard "$THINKFRAME_LOCAL_MODEL_SHA256"
layers="${THINKFRAME_LOCAL_GPU_LAYERS:-0}"
case "$layers" in ''|*[!0-9]*) exit 2 ;; esac
test "${#layers}" -le 3
if [ "$layers" -gt 0 ]; then
  : "${THINKFRAME_LOCAL_GPU_MEMORY_MIB:?Specify the approved GPU memory admission budget}"
  /opt/thinkframe/gpu-tools/gpu-guard "$THINKFRAME_LOCAL_GPU_MEMORY_MIB"
fi
# Clear inherited LLAMA_ARG_* and provider keys. Fixed local file, no download,
# no tools or browser UI. Runtime GPU visibility is controlled by the operator.
exec env -i PATH=/usr/bin:/bin LD_LIBRARY_PATH=/opt/llama/bin:/usr/local/cuda/lib64 \
  /opt/llama/bin/llama-server --model /models/model.gguf --alias thinkframe-local \
  --host 127.0.0.1 --port 8040 --ctx-size 4096 --parallel 1 --threads 4 \
  --n-gpu-layers "$layers" --api-key-file /run/secrets/local-model-token --no-webui
