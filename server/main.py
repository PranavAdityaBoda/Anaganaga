from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="Anaganaga")


@app.get("/api/health")
def health():
    return {"ok": True}


@app.middleware("http")
async def check_for_new_files(request, call_next):
    """Without this, browsers can keep showing an old book or page after an update."""
    response = await call_next(request)
    response.headers.setdefault("Cache-Control", "no-cache")
    return response


app.mount("/", StaticFiles(directory=Path(__file__).parent.parent / "web", html=True))
