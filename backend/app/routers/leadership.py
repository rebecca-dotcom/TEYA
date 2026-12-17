from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import LeadershipTerm, User, ADMIN_ROLES

router = APIRouter(prefix="/leadership", tags=["leadership"])


@router.get("", response_model=list[schemas.LeadershipTermOut])
def list_terms(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(LeadershipTerm)
        .filter(LeadershipTerm.organization_id == user.organization_id)
        .order_by(LeadershipTerm.term_year_start.desc(), LeadershipTerm.position)
        .all()
    )


@router.post("", response_model=schemas.LeadershipTermOut)
def create_term(
    payload: schemas.LeadershipTermCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(*ADMIN_ROLES)),
):
    term = LeadershipTerm(
        organization_id=user.organization_id,
        created_by_id=user.id,
        **payload.model_dump(),
    )
    db.add(term)
    db.commit()
    db.refresh(term)
    return term


@router.delete("/{term_id}", status_code=204)
def delete_term(
    term_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(*ADMIN_ROLES)),
):
    term = db.query(LeadershipTerm).filter(
        LeadershipTerm.id == term_id,
        LeadershipTerm.organization_id == user.organization_id,
    ).first()
    if not term:
        raise HTTPException(status_code=404, detail="Term not found.")
    db.delete(term)
    db.commit()
