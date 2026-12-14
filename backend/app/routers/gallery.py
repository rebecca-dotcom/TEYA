import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, decode_token
from ..database import get_db
from ..models import GalleryPhoto, User, ADMIN_ROLES

router = APIRouter(prefix="/gallery", tags=["gallery"])

UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / "uploads" / "gallery"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}


@router.post("", response_model=schemas.GalleryPhotoOut)
async def upload_photo(
    caption: str | None = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Only image files are allowed")

    org_dir = UPLOAD_DIR / str(user.organization_id)
    org_dir.mkdir(exist_ok=True)

    safe_name = f"{uuid.uuid4().hex}_{Path(file.filename).name}"
    dest = org_dir / safe_name
    contents = await file.read()
    dest.write_bytes(contents)

    photo = GalleryPhoto(
        organization_id=user.organization_id,
        caption=caption,
        filename=file.filename,
        stored_path=str(dest),
        uploaded_by_id=user.id,
    )
    db.add(photo)
    db.commit()
    db.refresh(photo)
    return photo


@router.get("", response_model=list[schemas.GalleryPhotoOut])
def list_photos(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(GalleryPhoto)
        .filter(GalleryPhoto.organization_id == user.organization_id)
        .order_by(GalleryPhoto.uploaded_at.desc())
        .all()
    )


@router.get("/{photo_id}/image")
def get_photo_image(photo_id: int, token: str = Query(...), db: Session = Depends(get_db)):
    payload = decode_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    photo = db.query(GalleryPhoto).filter(GalleryPhoto.id == photo_id).first()
    if not photo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Photo not found")

    path = Path(photo.stored_path)
    if not path.exists():
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Image file missing")

    return FileResponse(path, filename=photo.filename)


@router.delete("/{photo_id}")
def delete_photo(photo_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    photo = (
        db.query(GalleryPhoto)
        .filter(GalleryPhoto.id == photo_id, GalleryPhoto.organization_id == user.organization_id)
        .first()
    )
    if not photo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Photo not found")

    if photo.uploaded_by_id != user.id and user.role not in {r.value for r in ADMIN_ROLES}:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Cannot delete someone else's photo")

    path = Path(photo.stored_path)
    if path.exists():
        path.unlink()

    db.delete(photo)
    db.commit()
    return {"ok": True}
