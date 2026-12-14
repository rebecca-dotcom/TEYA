import re

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles, hash_password
from ..database import get_db
from ..models import Member, User, Role
from ..utils.qrcode_gen import generate_qr_data_uri

router = APIRouter(prefix="/members", tags=["members"])

DEFAULT_MEMBER_PASSWORD = "admin"


def _next_username(db: Session, organization_id: int) -> str:
    usernames = [
        u.username
        for u in db.query(User.username).filter(User.organization_id == organization_id).all()
    ]
    highest = 0
    for name in usernames:
        m = re.fullmatch(r"user(\d+)", name)
        if m:
            highest = max(highest, int(m.group(1)))
    return f"user{highest + 1}"


@router.post("", response_model=schemas.MemberOut)
def create_member(
    payload: schemas.MemberCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    member = Member(organization_id=user.organization_id, **payload.model_dump())
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.get("", response_model=list[schemas.MemberOut])
def list_members(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Member)
        .filter(Member.organization_id == user.organization_id)
        .order_by(Member.full_name)
        .all()
    )


@router.get("/{member_id}", response_model=schemas.MemberOut)
def get_member(member_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    member = (
        db.query(Member)
        .filter(Member.id == member_id, Member.organization_id == user.organization_id)
        .first()
    )
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Member not found")
    return member


@router.get("/{member_id}/digital-id")
def get_digital_id(member_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    member = (
        db.query(Member)
        .filter(Member.id == member_id, Member.organization_id == user.organization_id)
        .first()
    )
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Member not found")
    return {
        "member": schemas.MemberOut.model_validate(member),
        "qr_code": generate_qr_data_uri(member.public_id),
    }


@router.post("/{member_id}/create-login", response_model=schemas.MemberLoginOut)
def create_member_login(
    member_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    member = (
        db.query(Member)
        .filter(Member.id == member_id, Member.organization_id == user.organization_id)
        .first()
    )
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Member not found")
    if member.user_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="This member already has a login")

    username = _next_username(db, user.organization_id)
    login_user = User(
        organization_id=user.organization_id,
        username=username,
        hashed_password=hash_password(DEFAULT_MEMBER_PASSWORD),
        full_name=member.full_name,
        role=Role.member,
    )
    db.add(login_user)
    db.flush()

    member.user_id = login_user.id
    db.commit()

    return schemas.MemberLoginOut(
        username=username,
        password=DEFAULT_MEMBER_PASSWORD,
        member_id=member.id,
        member_name=member.full_name,
    )


@router.delete("/{member_id}")
def delete_member(
    member_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    member = (
        db.query(Member)
        .filter(Member.id == member_id, Member.organization_id == user.organization_id)
        .first()
    )
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Member not found")

    linked_user_id = member.user_id
    db.delete(member)
    db.commit()

    if linked_user_id:
        linked_user = db.query(User).filter(User.id == linked_user_id).first()
        if linked_user:
            try:
                db.delete(linked_user)
                db.commit()
            except IntegrityError:
                db.rollback()

    return {"ok": True}
