FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.9 /uv /bin/uv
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
