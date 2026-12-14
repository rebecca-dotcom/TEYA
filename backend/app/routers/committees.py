from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import Committee, User, Role

router = APIRouter(prefix="/committees", tags=["committees"])


@router.post("", response_model=schemas.CommitteeOut)
def create_committee(
    payload: schemas.CommitteeCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.secretary, Role.developer)),
):
    committee = Committee(organization_id=user.organization_id, **payload.model_dump())
    db.add(committee)
    db.commit()
    db.refresh(committee)
    return committee


@router.get("", response_model=list[schemas.CommitteeOut])
def list_committees(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Committee)
        .filter(Committee.organization_id == user.organization_id)
        .order_by(Committee.name)
        .all()
    )
