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
    gallery,
    meetings,
    subscription,
    leadership,
    meeting_minutes,
)

models.Base.metadata.create_all(bind=engine)


def _add_missing_columns():
    inspector = inspect(engine)
    tables = inspector.get_table_names()

    if "users" in tables:
        existing = {c["name"] for c in inspector.get_columns("users")}
        if "title" not in existing:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN title VARCHAR"))
        if "is_approved" not in existing:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN is_approved BOOLEAN NOT NULL DEFAULT TRUE"))
                conn.execute(text("UPDATE users SET is_approved = TRUE"))

    if "documents" in tables:
        existing = {c["name"] for c in inspector.get_columns("documents")}
        if "committee" not in existing:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE documents ADD COLUMN committee VARCHAR"))

    if "users" in tables:
        existing = {c["name"] for c in inspector.get_columns("users")}
        if "email" not in existing:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN email VARCHAR"))

    # Add new role enum values if not already present (PostgreSQL only)
    new_roles = [
        "developer", "chairlady", "deputy_chairlady",
        "chairman", "deputy_chairman", "sports_culture", "information",
    ]
    for role_val in new_roles:
        with engine.begin() as conn:
            try:
                conn.execute(text(f"ALTER TYPE role ADD VALUE IF NOT EXISTS '{role_val}'"))
            except Exception:
                pass


_add_missing_columns()

app = FastAPI(title="TEYA Connect API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.options("/{rest_of_path:path}")
async def preflight_handler(rest_of_path: str):
    from fastapi.responses import Response
    return Response(
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "*",
        }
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
app.include_router(gallery.router)
app.include_router(meetings.router)
app.include_router(subscription.router)
app.include_router(leadership.router)
app.include_router(meeting_minutes.router)


@app.get("/health")
def health():
    return {"status": "ok"}
