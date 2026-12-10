from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user
from ..recurring import run_due
from ..recurring_dates import month_start, next_payment_date
from .transactions import _active_category

router = APIRouter(prefix="/api/recurring", tags=["recurring"])


def _charged_ids(db: Session, user: models.User) -> set[int]:
    """Recurring payments of this user that were already turned into a transaction this month."""
    rows = (db.query(models.RecurringRun.recurring_id)
            .join(models.RecurringExpense, models.RecurringExpense.recurring_id == models.RecurringRun.recurring_id)
            .filter(models.RecurringExpense.user_id == user.user_id,
                    models.RecurringRun.month_start == month_start(date.today())))
    return {r for (r,) in rows}


def _out(r: models.RecurringExpense, charged: set[int]) -> schemas.RecurringOut:
    done = r.recurring_id in charged
    return schemas.RecurringOut(
        recurring_id=r.recurring_id, category_id=r.category_id,
        category_name=r.category.category_name, is_seed_category=r.category.is_seed_category, amount=r.amount,
        day_of_month=r.day_of_month, note=r.note, is_active=r.is_active,
        category_active=r.category.is_active, charged_this_month=done,
        next_payment_date=next_payment_date(r.day_of_month, date.today(), done) if r.is_active else None)


def _own(db: Session, recurring_id: int, user: models.User) -> models.RecurringExpense:
    r = db.get(models.RecurringExpense, recurring_id)
    # someone else's template looks the same as a missing one
    if not r or r.user_id != user.user_id:
        raise HTTPException(404, "Recurring expense not found")
    return r


@router.get("", response_model=list[schemas.RecurringOut])
def list_recurring(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    run_due(db)  # a payment whose day has come while nobody was online is created now
    rows = db.query(models.RecurringExpense).filter_by(user_id=user.user_id)
    charged = _charged_ids(db, user)
    return [_out(r, charged) for r in rows.order_by(models.RecurringExpense.day_of_month)]


@router.post("", response_model=schemas.RecurringOut, status_code=201)
def create_recurring(data: schemas.RecurringIn, user: models.User = Depends(get_current_user),
                     db: Session = Depends(get_db)):
    _active_category(db, data.category_id)
    r = models.RecurringExpense(user_id=user.user_id, **data.model_dump())
    r.note = r.note or None
    db.add(r)
    db.commit()
    run_due(db)  # if the day has already come this month, the expense appears right away
    db.refresh(r)
    return _out(r, _charged_ids(db, user))


@router.patch("/{recurring_id}", response_model=schemas.RecurringOut)
def update_recurring(recurring_id: int, data: schemas.RecurringUpdate,
                     user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = _own(db, recurring_id, user)
    fields = data.model_dump(exclude_unset=True)
    if fields.get("category_id") is not None and fields["category_id"] != r.category_id:
        _active_category(db, fields["category_id"])
    for k, v in fields.items():
        if v is not None or k == "note":
            setattr(r, k, v or None if k == "note" else v)
    db.commit()
    run_due(db)  # resumed or moved to an earlier day: if the day has already come, it is charged now
    db.refresh(r)
    return _out(r, _charged_ids(db, user))


@router.delete("/{recurring_id}", status_code=204)
def delete_recurring(recurring_id: int, user: models.User = Depends(get_current_user),
                     db: Session = Depends(get_db)):
    # transactions already created stay; only future ones stop
    r = _own(db, recurring_id, user)
    db.query(models.RecurringRun).filter_by(recurring_id=r.recurring_id).delete()
    db.delete(r)
    db.commit()
