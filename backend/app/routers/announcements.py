import threading

import smtplib
from email.mime.text import MIMEText

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles
from ..config import settings
from ..database import get_db
from ..models import Announcement, User, Role, ADMIN_ROLES

router = APIRouter(prefix="/announcements", tags=["announcements"])


def _smtp_send(msg: MIMEText):
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
        server.starttls()
        server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(msg)


def _notify_all_members(title: str, content: str, posted_by: str, recipients: list[tuple[str, str]]):
    if not all([settings.smtp_host, settings.smtp_user, settings.smtp_password]):
        return
    for full_name, email in recipients:
        try:
            body = (
                f"Hi {full_name},\n\n"
                f"A new announcement has been posted on TEYA Connect by {posted_by}.\n\n"
                f"📢  {title}\n\n"
                f"{content}\n\n"
                f"Log in to TEYA Connect to view the full announcement:\n"
                f"{settings.frontend_url}\n\n"
                f"— TEYA Connect"
            )
            msg = MIMEText(body)
            msg["Subject"] = f"[TEYA] {title}"
            msg["From"] = settings.smtp_user
            msg["To"] = email
            _smtp_send(msg)
        except Exception:
            pass


@router.post("", response_model=schemas.AnnouncementOut)
def create_announcement(
    payload: schemas.AnnouncementCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(*ADMIN_ROLES)),
):
    announcement = Announcement(organization_id=user.organization_id, posted_by_id=user.id, **payload.model_dump())
    db.add(announcement)
    db.commit()
    db.refresh(announcement)

    # Query emails while session is still open, then hand off to background thread
    recipients = [
        (u.full_name, u.email)
        for u in db.query(User).filter(
            User.organization_id == user.organization_id,
            User.email.isnot(None),
            User.email != "",
        ).all()
    ]
    threading.Thread(
        target=_notify_all_members,
        args=(announcement.title, announcement.body, user.full_name, recipients),
        daemon=True,
    ).start()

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
    user: User = Depends(require_roles(*ADMIN_ROLES)),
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
