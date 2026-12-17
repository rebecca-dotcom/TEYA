import uuid
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import Meeting, MeetingMinutes, User, ADMIN_ROLES

router = APIRouter(prefix="/meetings", tags=["meeting-minutes"])

UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / "uploads" / "minutes"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/{meeting_id}/minutes", response_model=schemas.MeetingMinutesOut)
async def save_minutes(
    meeting_id: int,
    body: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(*ADMIN_ROLES)),
):
    meeting = db.query(Meeting).filter(
        Meeting.id == meeting_id,
        Meeting.organization_id == user.organization_id,
    ).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found.")

    minutes = db.query(MeetingMinutes).filter(MeetingMinutes.meeting_id == meeting_id).first()

    new_filename = None
    new_stored_path = None

    if file and file.filename:
        safe_name = f"{uuid.uuid4().hex}_{Path(file.filename).name}"
        dest = UPLOAD_DIR / safe_name
        dest.write_bytes(await file.read())
        new_filename = file.filename
        new_stored_path = str(dest)

    if minutes:
        # Update existing — delete old file if replaced
        if new_stored_path and minutes.stored_path:
            old = Path(minutes.stored_path)
            if old.exists():
                old.unlink()
        if body is not None:
            minutes.body = body
        if new_filename:
            minutes.filename = new_filename
            minutes.stored_path = new_stored_path
        minutes.recorded_by_id = user.id
    else:
        minutes = MeetingMinutes(
            meeting_id=meeting_id,
            body=body,
            filename=new_filename,
            stored_path=new_stored_path,
            recorded_by_id=user.id,
        )
        db.add(minutes)

    db.commit()
    db.refresh(minutes)
    return minutes


@router.get("/{meeting_id}/minutes/file")
def download_minutes_file(
    meeting_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    minutes = db.query(MeetingMinutes).filter(MeetingMinutes.meeting_id == meeting_id).first()
    if not minutes or not minutes.stored_path:
        raise HTTPException(status_code=404, detail="No file attached.")
    path = Path(minutes.stored_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="File missing on server.")
    return FileResponse(path, filename=minutes.filename)


@router.delete("/{meeting_id}/minutes", status_code=204)
def delete_minutes(
    meeting_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(*ADMIN_ROLES)),
):
    minutes = db.query(MeetingMinutes).filter(MeetingMinutes.meeting_id == meeting_id).first()
    if not minutes:
        raise HTTPException(status_code=404, detail="No minutes found.")
    if minutes.stored_path:
        p = Path(minutes.stored_path)
        if p.exists():
            p.unlink()
    db.delete(minutes)
    db.commit()
