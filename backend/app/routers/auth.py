from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import hash_password, verify_password, create_access_token, get_current_user
from ..config import settings
from ..database import get_db
from ..models import User, Organization, Role

router = APIRouter(prefix="/auth", tags=["auth"])


def get_or_create_default_org(db: Session) -> Organization:
    org = db.query(Organization).filter(Organization.slug == "teya").first()
    if org is None:
        org = Organization(name="TEYA", slug="teya")
        db.add(org)
        db.commit()
        db.refresh(org)
    return org


@router.post("/register", response_model=schemas.Token)
def register(payload: schemas.UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Username already taken")

    org = get_or_create_default_org(db)

    is_first_user = db.query(User).filter(User.organization_id == org.id).count() == 0
    role = Role.president if is_first_user else Role.member

    user = User(
        organization_id=org.id,
        username=payload.username,
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
        role=role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id)})
    return schemas.Token(access_token=token, user=schemas.UserOut.model_validate(user))


@router.post("/login", response_model=schemas.Token)
def login(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")

    token = create_access_token({"sub": str(user.id)})
    return schemas.Token(access_token=token, user=schemas.UserOut.model_validate(user))


@router.get("/me", response_model=schemas.UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.post("/_reset_bootstrap")
def reset_bootstrap(secret: str, db: Session = Depends(get_db)):
    """One-time maintenance route to clear a bad bootstrap account on a fresh
    deploy with no real data yet. Remove this endpoint after use."""
    if secret != settings.jwt_secret:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Invalid secret")

    org = db.query(Organization).filter(Organization.slug == "teya").first()
    if org:
        db.query(User).filter(User.organization_id == org.id).delete()
        db.commit()
    return {"ok": True}
