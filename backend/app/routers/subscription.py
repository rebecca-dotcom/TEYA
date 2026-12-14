from datetime import datetime

import stripe
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user
from ..config import settings
from ..database import get_db
from ..models import Member, Subscription, User

router = APIRouter(prefix="/subscription", tags=["subscription"])

_cached_price_id: str | None = None


def _stripe_enabled() -> bool:
    return bool(settings.stripe_secret_key)


def _get_or_create_price() -> str:
    global _cached_price_id
    if _cached_price_id:
        return _cached_price_id
    if settings.stripe_price_id:
        _cached_price_id = settings.stripe_price_id
        return _cached_price_id
    stripe.api_key = settings.stripe_secret_key
    price = stripe.Price.create(
        unit_amount=1000,
        currency="eur",
        recurring={"interval": "month"},
        product_data={"name": "TEYA Monthly Membership"},
    )
    _cached_price_id = price.id
    return _cached_price_id


@router.get("/status", response_model=schemas.SubscriptionOut)
def get_status(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    member = db.query(Member).filter(Member.user_id == user.id).first()
    if not member:
        return schemas.SubscriptionOut(status="inactive")

    sub = db.query(Subscription).filter(Subscription.member_id == member.id).first()
    if not sub:
        return schemas.SubscriptionOut(status="inactive")

    return sub


@router.post("/checkout")
def create_checkout(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not _stripe_enabled():
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail="Payments not configured yet")

    member = db.query(Member).filter(Member.user_id == user.id).first()
    if not member:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Account not approved yet — wait for the president to approve you first")

    stripe.api_key = settings.stripe_secret_key

    sub = db.query(Subscription).filter(Subscription.member_id == member.id).first()

    customer_id = sub.stripe_customer_id if sub else None
    if not customer_id:
        customer = stripe.Customer.create(
            name=member.full_name,
            email=user.email or "",
            metadata={"member_id": str(member.id)},
        )
        customer_id = customer.id

    price_id = _get_or_create_price()

    session = stripe.checkout.Session.create(
        customer=customer_id,
        payment_method_types=["card"],
        line_items=[{"price": price_id, "quantity": 1}],
        mode="subscription",
        success_url=f"{settings.frontend_url}/subscription?success=1",
        cancel_url=f"{settings.frontend_url}/subscription?canceled=1",
    )

    if not sub:
        sub = Subscription(member_id=member.id, stripe_customer_id=customer_id, status="pending")
        db.add(sub)
    else:
        sub.stripe_customer_id = customer_id
        sub.status = "pending"
    db.commit()

    return {"checkout_url": session.url}


@router.post("/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature", "")

    if settings.stripe_webhook_secret:
        try:
            event = stripe.Webhook.construct_event(payload, sig_header, settings.stripe_webhook_secret)
        except stripe.error.SignatureVerificationError:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Invalid signature")
    else:
        import json
        event = json.loads(payload)

    stripe.api_key = settings.stripe_secret_key
    event_type = event["type"]

    if event_type in ("customer.subscription.created", "customer.subscription.updated"):
        stripe_sub = event["data"]["object"]
        customer_id = stripe_sub["customer"]
        sub = db.query(Subscription).filter(Subscription.stripe_customer_id == customer_id).first()
        if sub:
            sub.stripe_subscription_id = stripe_sub["id"]
            sub.status = stripe_sub["status"]
            period_end = stripe_sub.get("current_period_end")
            if period_end:
                sub.current_period_end = datetime.utcfromtimestamp(period_end)
            db.commit()

    elif event_type == "customer.subscription.deleted":
        stripe_sub = event["data"]["object"]
        customer_id = stripe_sub["customer"]
        sub = db.query(Subscription).filter(Subscription.stripe_customer_id == customer_id).first()
        if sub:
            sub.status = "canceled"
            sub.stripe_subscription_id = None
            db.commit()

    elif event_type == "invoice.payment_succeeded":
        invoice = event["data"]["object"]
        customer_id = invoice["customer"]
        stripe_sub_id = invoice.get("subscription")
        sub = db.query(Subscription).filter(Subscription.stripe_customer_id == customer_id).first()
        if sub and stripe_sub_id:
            sub.status = "active"
            sub.stripe_subscription_id = stripe_sub_id
            db.commit()

    elif event_type == "invoice.payment_failed":
        invoice = event["data"]["object"]
        customer_id = invoice["customer"]
        sub = db.query(Subscription).filter(Subscription.stripe_customer_id == customer_id).first()
        if sub:
            sub.status = "past_due"
            db.commit()

    return {"received": True}
