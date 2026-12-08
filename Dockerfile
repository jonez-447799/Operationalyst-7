FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=8080

WORKDIR /app

COPY scripts/requirements.txt ./scripts/requirements.txt
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r ./scripts/requirements.txt

COPY scripts/ ./scripts/

EXPOSE 8080

CMD ["sh", "-c", "uvicorn scripts.freight_api:app --host 0.0.0.0 --port ${PORT:-8080}"]
