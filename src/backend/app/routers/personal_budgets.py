"""Personal limits: every member (not only an admin) sets their own monthly limit per category."""
from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user
from ..utils import month_range

router = APIRouter(prefix="/api/my-budgets", tags=["personal budgets"])


def my_spent(db: Session, user_id: int, category_id: int, month_start: date) -> Decimal:
    start, end = month_range(month_start)
    T = models.Transaction
    return Decimal(db.query(func.coalesce(func.sum(T.amount), 0)).filter(
        T.user_id == user_id, T.category_id == category_id,
        T.transaction_date >= start, T.transaction_date < end).scalar())


def _out(db: Session, b: models.PersonalBudget) -> schemas.PersonalBudgetOut:
    spent = my_spent(db, b.user_id, b.category_id, b.month_start)
    return schemas.PersonalBudgetOut(
        personal_budget_id=b.personal_budget_id, category_id=b.category_id,
        category_name=b.category.category_name, is_seed_category=b.category.is_seed_category, month_start=b.month_start,
        monthly_limit=b.monthly_limit, spent=spent,
        remaining=b.monthly_limit - spent, over_limit=spent > b.monthly_limit,
    )


def _own(db: Session, budget_id: int, user: models.User) -> models.PersonalBudget:
    b = db.get(models.PersonalBudget, budget_id)
    if not b or b.user_id != user.user_id:
        raise HTTPException(404, "Personal limit not found")
    return b


@router.get("", response_model=list[schemas.PersonalBudgetOut])
def list_my_budgets(month: date | None = Query(None), user: models.User = Depends(get_current_user),
                    db: Session = Depends(get_db)):
    q = db.query(models.PersonalBudget).filter(models.PersonalBudget.user_id == user.user_id)
    if month:
        q = q.filter(models.PersonalBudget.month_start == month.replace(day=1))
    rows = q.order_by(models.PersonalBudget.month_start.desc(), models.PersonalBudget.category_id)
    return [_out(db, b) for b in rows]


@router.post("", response_model=schemas.PersonalBudgetOut, status_code=201)
def create_my_budget(data: schemas.PersonalBudgetIn, user: models.User = Depends(get_current_user),
                     db: Session = Depends(get_db)):
    cat = db.get(models.Category, data.category_id)
    if not cat or not cat.is_active:
        raise HTTPException(400, "Category does not exist or is inactive")
    exists = db.query(models.PersonalBudget).filter_by(
        user_id=user.user_id, category_id=data.category_id, month_start=data.month_start).first()
    if exists:
        raise HTTPException(409, "You already have a personal limit for this category and month")
    b = models.PersonalBudget(user_id=user.user_id, **data.model_dump())
    db.add(b)
    db.commit()
    db.refresh(b)
    return _out(db, b)


@router.patch("/{budget_id}", response_model=schemas.PersonalBudgetOut)
def update_my_budget(budget_id: int, data: schemas.PersonalBudgetUpdate,
                     user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    b = _own(db, budget_id, user)
    b.monthly_limit = data.monthly_limit
    db.commit()
    db.refresh(b)
    return _out(db, b)


@router.delete("/{budget_id}", status_code=204)
def delete_my_budget(budget_id: int, user: models.User = Depends(get_current_user),
                     db: Session = Depends(get_db)):
    db.delete(_own(db, budget_id, user))
    db.commit()
