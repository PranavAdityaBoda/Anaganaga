FROM python:3.12-slim@sha256:df5f432ededef71dda688441d1e57f631b2427541ac6cce5cf65da41745d3f76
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
