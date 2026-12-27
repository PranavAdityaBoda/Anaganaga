FROM python:3.15-slim@sha256:0f67aa500f18586fe4e9bb124c4431661e28e5254fddab76027fc8b8fc751b8a
COPY --from=ghcr.io/astral-sh/uv:0.9@sha256:538e0b39736e7feae937a65983e49d2ab75e1559d35041f9878b7b7e51de91e4 /uv /bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
# Python and the packages are compiled once here. Otherwise the slow free server does it for every PDF.
RUN python -m compileall -q /usr/local/lib/python3.12 && uv sync --frozen --no-dev --compile-bytecode
COPY server server
COPY web web
RUN useradd --no-create-home app
USER app
# Render sets PORT. One process keeps the daily spending count in one place.
CMD ["sh", "-c", "exec .venv/bin/uvicorn server.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
