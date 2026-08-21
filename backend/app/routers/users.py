from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import require_roles
from ..database import get_db
from ..models import User, Role

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[schemas.UserOut])
def list_users(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president)),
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
    user: User = Depends(require_roles(Role.president)),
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
