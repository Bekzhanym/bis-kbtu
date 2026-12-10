import csv
from datetime import date
from decimal import Decimal
from pathlib import Path

from sqlalchemy.orm import Session

from .core.config import DEMO_PASSWORD
from .core.security import hash_password
from .models import Budget, Category, Credential, SeedCategory, Transaction, User

DATA_DIR = Path(__file__).resolve().parents[3] / "seed"


def _rows(name: str):
    with open(DATA_DIR / name, newline="", encoding="utf-8") as f:
        yield from csv.DictReader(f)


def seed(db: Session) -> None:
    """Bootstrap demo data on request and preserve existing password hashes."""
    if not DEMO_PASSWORD:
        return

    demo_users = list(_rows("users_BIS.csv"))
    if not db.query(User).first():
        for r in demo_users:
            db.add(User(user_id=int(r["user_id"]), full_name=r["full_name"].strip(),
                        email=r["email"].strip().lower(), role=r["role"]))
        for r in _rows("categories_BIS.csv"):
            db.add(Category(category_id=int(r["category_id"]), category_name=r["category_name"],
                            description=r["description"] or None,
                            seed_origin=SeedCategory(),
                            is_active=r["is_active"].lower() in ("t", "true", "1")))
        db.flush()
        for r in _rows("transacions_BIS.csv"):
            db.add(Transaction(
                transaction_id=int(r["transaction_id"]), user_id=int(r["user_id"]),
                category_id=int(r["category_id"]), amount=Decimal(r["amount"]),
                transaction_date=date.fromisoformat(r["transaction_date"]), note=r["note"] or None))
        for r in _rows("budgets_BIS.csv"):
            db.add(Budget(budget_id=int(r["budget_id"]), category_id=int(r["category_id"]),
                          month_start=date.fromisoformat(r["month_start"]),
                          monthly_limit=Decimal(r["monthly_limit"])))
        db.flush()

    for row in demo_users:
        user_id = int(row["user_id"])
        user = db.get(User, user_id)
        if user and user.email == row["email"].strip().lower() and not db.get(Credential, user_id):
            db.add(Credential(user_id=user_id, password_hash=hash_password(DEMO_PASSWORD)))
    db.commit()
