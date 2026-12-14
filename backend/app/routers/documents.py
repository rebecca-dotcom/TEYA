import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import Document, DocumentCategory, User, Role, Member

router = APIRouter(prefix="/documents", tags=["documents"])

UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)


@router.post("", response_model=schemas.DocumentOut)
async def upload_document(
    title: str = Form(...),
    category: DocumentCategory = Form(DocumentCategory.other),
    description: str | None = Form(None),
    committee: str | None = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    org_dir = UPLOAD_DIR / str(user.organization_id)
    org_dir.mkdir(exist_ok=True)

    safe_name = f"{uuid.uuid4().hex}_{Path(file.filename).name}"
    dest = org_dir / safe_name
    contents = await file.read()
    dest.write_bytes(contents)

    document = Document(
        organization_id=user.organization_id,
        title=title,
        category=category,
        description=description,
        committee=committee or None,
        filename=file.filename,
        stored_path=str(dest),
        uploaded_by_id=user.id,
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return document


@router.get("", response_model=list[schemas.DocumentOut])
def list_documents(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    all_docs = (
        db.query(Document)
        .filter(Document.organization_id == user.organization_id)
        .order_by(Document.uploaded_at.desc())
        .all()
    )

    if user.role in (Role.president, Role.secretary, Role.treasurer, Role.developer):
        return all_docs

    member = db.query(Member).filter(Member.user_id == user.id).first()
    member_committee = member.committee if member else None

    return [d for d in all_docs if d.committee is None or d.committee == member_committee]


@router.get("/{document_id}/download")
def download_document(document_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    document = (
        db.query(Document)
        .filter(Document.id == document_id, Document.organization_id == user.organization_id)
        .first()
    )
    if not document:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Document not found")

    path = Path(document.stored_path)
    if not path.exists():
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="File missing on server")

    return FileResponse(path, filename=document.filename)


@router.delete("/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    document = (
        db.query(Document)
        .filter(Document.id == document_id, Document.organization_id == user.organization_id)
        .first()
    )
    if not document:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Document not found")

    path = Path(document.stored_path)
    if path.exists():
        path.unlink()

    db.delete(document)
    db.commit()
    return {"ok": True}
