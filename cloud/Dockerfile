FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    TZ=Asia/Kolkata \
    CLOUD_REGION=asia-south1 \
    DELCERT_RETENTION_DAYS=14 \
    PORT=8080

RUN apt-get update && apt-get install -y --no-install-recommends \
    tzdata \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir \
    polars==1.12.0 \
    pydantic==2.9.2 \
    openpyxl==3.1.5

RUN useradd --create-home --uid 10001 appuser
WORKDIR /app

COPY engine/ /app/engine/

USER appuser
EXPOSE 8080

CMD ["python3", "-m", "engine.cli", "--serve", "--port", "8080"]
