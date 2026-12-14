from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import Meeting, User, Role

router = APIRouter(prefix="/meetings", tags=["meetings"])


@router.post("", response_model=schemas.MeetingOut)
def create_meeting(
    payload: schemas.MeetingCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    meeting = Meeting(
        organization_id=user.organization_id,
        title=payload.title,
        description=payload.description,
        starts_at=payload.starts_at,
        location=payload.location,
        meeting_link=payload.meeting_link,
        created_by_id=user.id,
    )
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


@router.get("", response_model=list[schemas.MeetingOut])
def list_meetings(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Meeting)
        .filter(Meeting.organization_id == user.organization_id)
        .order_by(Meeting.starts_at.asc())
        .all()
    )


@router.delete("/{meeting_id}")
def delete_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    meeting = (
        db.query(Meeting)
        .filter(Meeting.id == meeting_id, Meeting.organization_id == user.organization_id)
        .first()
    )
    if not meeting:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Meeting not found")

    db.delete(meeting)
    db.commit()
    return {"ok": True}
