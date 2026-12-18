from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.database.store import DEFAULT_DB, open_store
from app.routes.petitions import router
from app.routes.workflows import router as workflows
from app.routes.dashboard import router as dashboard_router


class HealthResponse(BaseModel):
    status: Literal["ok"]


def create_app(db_path=DEFAULT_DB):
    @asynccontextmanager
    async def lifespan(application):
        application.state.db = open_store(db_path)
        try:
            yield
        finally:
            application.state.db.dispose()

    api = FastAPI(title="CivicPulse API", version="0.4.0", lifespan=lifespan)
    api.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Content-Type"],
    )

    @api.get("/api/health", tags=["Health"])
    async def health() -> HealthResponse:
        return HealthResponse(status="ok")

    api.include_router(router)
    api.include_router(workflows)
    api.include_router(dashboard_router)
    return api


app = create_app()
