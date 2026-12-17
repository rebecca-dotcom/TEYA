import threading
import smtplib
from email.mime.text import MIMEText

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles
from ..config import settings
from ..database import get_db
from ..models import Meeting, User, Role, ADMIN_ROLES


def _notify_meeting(title: str, starts_at: str, location: str, scheduled_by: str, recipients: list[tuple[str, str]]):
    if not all([settings.smtp_host, settings.smtp_user, settings.smtp_password]):
        return
    for full_name, email in recipients:
        try:
            loc_line = f"📍  Location: {location}\n" if location else ""
            body = (
                f"Hi {full_name},\n\n"
                f"A new meeting has been scheduled on TEYA Connect by {scheduled_by}.\n\n"
                f"📅  {title}\n"
                f"🕐  {starts_at}\n"
                f"{loc_line}\n"
                f"Log in to TEYA Connect to view details:\n"
                f"{settings.frontend_url}\n\n"
                f"— TEYA Connect"
            )
            msg = MIMEText(body)
            msg["Subject"] = f"[TEYA] New Meeting: {title}"
            msg["From"] = settings.smtp_user
            msg["To"] = email
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
                server.starttls()
                server.login(settings.smtp_user, settings.smtp_password)
                server.send_message(msg)
        except Exception:
            pass

router = APIRouter(prefix="/meetings", tags=["meetings"])


@router.post("", response_model=schemas.MeetingOut)
def create_meeting(
    payload: schemas.MeetingCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(*ADMIN_ROLES)),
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

    recipients = [
        (u.full_name, u.email)
        for u in db.query(User).filter(
            User.organization_id == user.organization_id,
            User.email.isnot(None),
            User.email != "",
        ).all()
    ]
    starts_str = meeting.starts_at.strftime("%A, %d %B %Y at %H:%M")
    threading.Thread(
        target=_notify_meeting,
        args=(meeting.title, starts_str, meeting.location or "", user.full_name, recipients),
        daemon=True,
    ).start()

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
    user: User = Depends(require_roles(*ADMIN_ROLES)),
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
