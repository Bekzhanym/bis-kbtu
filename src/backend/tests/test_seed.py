import secrets

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app import seed as demo
from app.database import Base
from app.models import Credential, User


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
