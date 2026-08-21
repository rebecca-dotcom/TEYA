from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user
from ..database import get_db
from ..models import Member, Event, Election, ElectionStatus, Announcement, User
from .finance import _summary

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=schemas.DashboardSummary)
def dashboard_summary(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    member_count = db.query(Member).filter(Member.organization_id == user.organization_id).count()
    upcoming_events = (
        db.query(Event)
        .filter(Event.organization_id == user.organization_id, Event.starts_at >= datetime.utcnow())
        .count()
    )
    active_elections = (
        db.query(Election)
        .filter(Election.organization_id == user.organization_id, Election.status == ElectionStatus.open)
        .count()
    )
    recent_announcements = (
        db.query(Announcement)
        .filter(Announcement.organization_id == user.organization_id)
        .order_by(Announcement.created_at.desc())
        .limit(5)
        .all()
    )

    return schemas.DashboardSummary(
        member_count=member_count,
        upcoming_events=upcoming_events,
        finance=_summary(db, user.organization_id),
        active_elections=active_elections,
        recent_announcements=recent_announcements,
    )
