from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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
