from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import require_roles
from ..database import get_db
from ..models import User, Member, Role

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[schemas.UserOut])
def list_users(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.developer)),
):
    return (
        db.query(User)
        .filter(User.organization_id == user.organization_id)
        .order_by(User.full_name)
        .all()
    )


@router.patch("/{user_id}/role", response_model=schemas.UserOut)
def update_role(
    user_id: int,
    payload: schemas.UserRoleUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.developer)),
):
    if user_id == user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="You cannot change your own role")

    target = (
        db.query(User)
        .filter(User.id == user_id, User.organization_id == user.organization_id)
        .first()
    )
    if not target:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="User not found")

    target.role = payload.role
    db.commit()
    db.refresh(target)
    return target


@router.patch("/{user_id}/title", response_model=schemas.UserOut)
def update_title(
    user_id: int,
    payload: schemas.UserTitleUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.developer)),
):
    target = (
        db.query(User)
        .filter(User.id == user_id, User.organization_id == user.organization_id)
        .first()
    )
    if not target:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="User not found")

    target.title = payload.title or None
    db.commit()
    db.refresh(target)
    return target


@router.post("/{user_id}/approve", response_model=schemas.UserOut)
def approve_user(
    user_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.developer)),
):
    target = (
        db.query(User)
        .filter(User.id == user_id, User.organization_id == user.organization_id)
        .first()
    )
    if not target:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="User not found")

    target.is_approved = True
    if not target.member_profile:
        member = Member(
            organization_id=target.organization_id,
            user_id=target.id,
            full_name=target.full_name,
        )
        db.add(member)
    db.commit()
    db.refresh(target)
    return target


@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.developer)),
):
    if user_id == user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="You cannot delete your own account")

    target = (
        db.query(User)
        .filter(User.id == user_id, User.organization_id == user.organization_id)
        .first()
    )
    if not target:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="User not found")

    if target.member_profile:
        target.member_profile.user_id = None

    db.delete(target)
    db.commit()
    return {"ok": True}
