from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import Announcement, User, Role

router = APIRouter(prefix="/announcements", tags=["announcements"])


@router.post("", response_model=schemas.AnnouncementOut)
def create_announcement(
    payload: schemas.AnnouncementCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    announcement = Announcement(organization_id=user.organization_id, posted_by_id=user.id, **payload.model_dump())
    db.add(announcement)
    db.commit()
    db.refresh(announcement)
    return announcement


@router.get("", response_model=list[schemas.AnnouncementOut])
def list_announcements(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Announcement)
        .filter(Announcement.organization_id == user.organization_id)
        .order_by(Announcement.pinned.desc(), Announcement.created_at.desc())
        .all()
    )


@router.delete("/{announcement_id}")
def delete_announcement(
    announcement_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    announcement = (
        db.query(Announcement)
        .filter(Announcement.id == announcement_id, Announcement.organization_id == user.organization_id)
        .first()
    )
    if not announcement:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Announcement not found")
    db.delete(announcement)
    db.commit()
    return {"ok": True}
