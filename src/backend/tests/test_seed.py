import secrets

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app import seed as demo
from app.database import Base
from app.models import Category, Credential, SeedCategory, User


def test_demo_requires_opt_in_and_preserves_existing_logins(monkeypatch):
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        monkeypatch.setattr(demo, "DEMO_PASSWORD", "")
        demo.seed(db)
        assert db.query(User).count() == 0

        monkeypatch.setattr(demo, "DEMO_PASSWORD", secrets.token_hex(16))
        demo.seed(db)
        admin = db.query(User).filter_by(email="alex.sebelev@example.com").one()
        original_hash = db.get(Credential, admin.user_id).password_hash
        member = User(full_name="Fixture", email="fixture@example.com", role="member")
        db.add(member)
        db.commit()

        monkeypatch.setattr(demo, "DEMO_PASSWORD", secrets.token_hex(16))
        demo.seed(db)
        assert db.get(Credential, admin.user_id).password_hash == original_hash
        assert db.get(Credential, member.user_id) is None


def test_old_or_custom_matching_category_is_never_adopted(monkeypatch):
    engine = create_engine("sqlite://")
    old_tables = [table for table in Base.metadata.sorted_tables if table is not SeedCategory.__table__]
    Base.metadata.create_all(engine, tables=old_tables)
    with Session(engine) as db:
        db.add(User(full_name="Member", email="member@example.org", role="member"))
        db.add(Category(category_id=1, category_name="Food", description="Groceries, supermarkets, and dining out"))
        db.commit()
        Base.metadata.create_all(engine)  # the normal startup path for an existing installation
        monkeypatch.setattr(demo, "DEMO_PASSWORD", secrets.token_hex(16))
        demo.seed(db)
        assert not db.get(Category, 1).is_seed_category
