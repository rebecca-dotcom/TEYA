from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import Transaction, TransactionType, User, Role

router = APIRouter(prefix="/finance", tags=["finance"])


def _summary(db: Session, organization_id: int) -> schemas.FinanceSummary:
    income = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(Transaction.organization_id == organization_id, Transaction.type == TransactionType.income)
        .scalar()
    )
    expense = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(Transaction.organization_id == organization_id, Transaction.type == TransactionType.expense)
        .scalar()
    )
    return schemas.FinanceSummary(total_income=income, total_expense=expense, balance=income - expense)


@router.post("/transactions", response_model=schemas.TransactionOut)
def create_transaction(
    payload: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.treasurer, Role.developer)),
):
    data = payload.model_dump()
    if data.get("occurred_on") is None:
        data.pop("occurred_on")
    transaction = Transaction(organization_id=user.organization_id, recorded_by_id=user.id, **data)
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction


@router.get("/transactions", response_model=list[schemas.TransactionOut])
def list_transactions(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Transaction)
        .filter(Transaction.organization_id == user.organization_id)
        .order_by(Transaction.occurred_on.desc(), Transaction.id.desc())
        .all()
    )


@router.get("/summary", response_model=schemas.FinanceSummary)
def finance_summary(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _summary(db, user.organization_id)


@router.delete("/transactions/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.president, Role.treasurer, Role.developer)),
):
    transaction = (
        db.query(Transaction)
        .filter(Transaction.id == transaction_id, Transaction.organization_id == user.organization_id)
        .first()
    )
    if not transaction:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Transaction not found")
    db.delete(transaction)
    db.commit()
    return {"ok": True}
