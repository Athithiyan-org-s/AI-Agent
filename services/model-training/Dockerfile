FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN python -m pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch==2.9.1 && \
    python -m pip install --no-cache-dir -r requirements.txt
COPY train.py ./
ENV HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 HF_HUB_DISABLE_TELEMETRY=1 HOME=/tmp
USER 65532:65532
ENTRYPOINT ["python", "/app/train.py"]
