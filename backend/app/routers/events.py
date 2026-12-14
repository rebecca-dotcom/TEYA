from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import Event, Member, Attendance, User, Role

router = APIRouter(prefix="/events", tags=["events"])


@router.post("", response_model=schemas.EventOut)
def create_event(
    payload: schemas.EventCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    event = Event(organization_id=user.organization_id, **payload.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.get("", response_model=list[schemas.EventOut])
def list_events(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Event)
        .filter(Event.organization_id == user.organization_id)
        .order_by(Event.starts_at.desc())
        .all()
    )


@router.post("/{event_id}/check-in", response_model=schemas.AttendanceOut)
def check_in(
    event_id: int,
    payload: schemas.CheckInRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    event = (
        db.query(Event)
        .filter(Event.id == event_id, Event.organization_id == user.organization_id)
        .first()
    )
    if not event:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Event not found")

    member = (
        db.query(Member)
        .filter(Member.public_id == payload.public_id, Member.organization_id == user.organization_id)
        .first()
    )
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Member not found for this QR code")

    existing = (
        db.query(Attendance)
        .filter(Attendance.event_id == event_id, Attendance.member_id == member.id)
        .first()
    )
    if existing:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=f"{member.full_name} is already checked in")

    attendance = Attendance(event_id=event_id, member_id=member.id)
    db.add(attendance)
    db.commit()
    db.refresh(attendance)
    return attendance


@router.get("/{event_id}/attendance", response_model=list[schemas.AttendanceOut])
def list_attendance(event_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    event = (
        db.query(Event)
        .filter(Event.id == event_id, Event.organization_id == user.organization_id)
        .first()
    )
    if not event:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Event not found")

    return (
        db.query(Attendance)
        .filter(Attendance.event_id == event_id)
        .order_by(Attendance.checked_in_at.desc())
        .all()
    )
