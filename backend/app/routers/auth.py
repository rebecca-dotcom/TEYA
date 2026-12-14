import smtplib
import threading
from email.mime.text import MIMEText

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


def _smtp_send(msg: MIMEText):
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
        server.starttls()
        server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(msg)


def _send_admin_notification(full_name: str, username: str):
    if not all([settings.smtp_host, settings.smtp_user, settings.smtp_password, settings.notification_email]):
        return
    try:
        body = (
            f"New member registration on TEYA Connect:\n\n"
            f"Name: {full_name}\n"
            f"Username: {username}\n\n"
            f"Go to the Team page to approve or reject this account."
        )
        msg = MIMEText(body)
        msg["Subject"] = f"New Member Registration: {full_name}"
        msg["From"] = settings.smtp_user
        msg["To"] = settings.notification_email
        _smtp_send(msg)
    except Exception:
        pass


def _send_welcome_email(full_name: str, registrant_email: str):
    if not all([settings.smtp_host, settings.smtp_user, settings.smtp_password]):
        return
    if not registrant_email:
        return
    try:
        body = (
            f"Hi {full_name},\n\n"
            f"Thank you for registering with TEYA Connect!\n\n"
            f"Your account has been created and is now pending approval by the president. "
            f"You'll be able to access the full app once your account is approved.\n\n"
            f"In the meantime, you can log in to check your status.\n\n"
            f"Welcome to TEYA!"
        )
        msg = MIMEText(body)
        msg["Subject"] = "Welcome to TEYA Connect — account pending approval"
        msg["From"] = settings.smtp_user
        msg["To"] = registrant_email
        _smtp_send(msg)
    except Exception:
        pass


@router.post("/register", response_model=schemas.Token)
def register(payload: schemas.UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Username already taken")

    org = get_or_create_default_org(db)

    user = User(
        organization_id=org.id,
        username=payload.username,
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
        email=payload.email or None,
        role=Role.member,
        is_approved=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    threading.Thread(
        target=_send_admin_notification,
        args=(payload.full_name, payload.username),
        daemon=True,
    ).start()
    threading.Thread(
        target=_send_welcome_email,
        args=(payload.full_name, payload.email or ""),
        daemon=True,
    ).start()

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
