from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from . import models
from .config import settings
from .database import engine
from .routers import (
    auth,
    users,
    members,
    events,
    committees,
    documents,
    finance,
    elections,
    announcements,
    dashboard,
)

models.Base.metadata.create_all(bind=engine)


def _add_missing_columns():
    """Lightweight stopgap for adding new nullable columns to existing tables
    without a full migration tool. Only ever ADDs columns, never drops/alters
    existing ones, so it's safe to run on every startup."""
    inspector = inspect(engine)
    if "users" in inspector.get_table_names():
        existing = {c["name"] for c in inspector.get_columns("users")}
        if "title" not in existing:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN title VARCHAR"))
        if "is_approved" not in existing:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN is_approved BOOLEAN NOT NULL DEFAULT TRUE"))
                conn.execute(text("UPDATE users SET is_approved = TRUE"))


_add_missing_columns()

app = FastAPI(title="TEYA Connect API")

allowed_origins = {"http://localhost:5173", settings.frontend_url}

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(allowed_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(members.router)
app.include_router(events.router)
app.include_router(committees.router)
app.include_router(documents.router)
app.include_router(finance.router)
app.include_router(elections.router)
app.include_router(announcements.router)
app.include_router(dashboard.router)


@app.get("/health")
def health():
    return {"status": "ok"}
