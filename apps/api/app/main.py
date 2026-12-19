"""AVIENCE / Loop API entry point.

Run from apps/api:
    pip install -r requirements.txt
    uvicorn app.main:app --host 127.0.0.1 --port 8000

Serves the Loop frontend at / and the care-shop endpoints at /api/shop/*.
Set OLOSTEP_API_KEY to turn labelled demo snapshots into live Olostep checks.
"""
from __future__ import annotations

import os
from pathlib import Path

API_ROOT = Path(__file__).resolve().parents[1]
(DATA_DIR := API_ROOT / "data").mkdir(parents=True, exist_ok=True)
os.environ.setdefault("DATABASE_URL", f"sqlite:///{DATA_DIR / 'saath.db'}")

from fastapi import FastAPI  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import JSONResponse  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402

from .db.engine import engine  # noqa: E402
from .db.models import Base  # noqa: E402
from .errors import ApiError  # noqa: E402
from .routes import shop  # noqa: E402

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AVIENCE · Loop API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ApiError)
async def api_error_handler(_request, exc: ApiError) -> JSONResponse:
    return JSONResponse(status_code=exc.status, content=exc.body())


@app.get("/api/health")
def health() -> dict:
    from .integrations.olostep.client import Client

    return {"ok": True, "service": "avience-loop-api",
            "olostep_live": Client().live, "shop": True}


app.include_router(shop.router)

FRONTEND_DIR = API_ROOT.parents[1] / "frontend" / "loop"
if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="loop")
