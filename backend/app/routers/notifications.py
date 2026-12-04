from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import SessionLocal, get_db
from ..deps import get_current_user
from ..recurring import deliver_telegram, get_settings, run_due, run_reminders

router = APIRouter(prefix="/api/notifications", tags=["notifications"])

MAX_ITEMS = 50


def _push_telegram() -> None:
    # after the response is sent, with its own session: Telegram can be slow
    with SessionLocal() as db:
        deliver_telegram(db)


def _unread(db: Session, user: models.User) -> int:
    return db.query(models.Notification).filter_by(user_id=user.user_id, is_read=False).count()


@router.get("", response_model=schemas.NotificationList)
def list_notifications(background: BackgroundTasks, user: models.User = Depends(get_current_user),
                       db: Session = Depends(get_db)):
    # the website asks for this regularly, so due payments and reminders appear without any scheduler
    run_due(db)
    run_reminders(db)
    background.add_task(_push_telegram)
    items = (db.query(models.Notification).filter_by(user_id=user.user_id)
             .order_by(models.Notification.created_at.desc(), models.Notification.notification_id.desc())
             .limit(MAX_ITEMS).all())
    return schemas.NotificationList(items=[schemas.NotificationOut.model_validate(n) for n in items],
                                    unread_count=_unread(db, user))


# fixed paths first: "/settings" must not be read as a notification id
@router.get("/settings", response_model=schemas.NotificationSettingsIO)
def read_settings(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    s = get_settings(db, user.user_id)
    return schemas.NotificationSettingsIO(notify_charged=s.notify_charged, remind_days=s.remind_days)


@router.put("/settings", response_model=schemas.NotificationSettingsIO)
def save_settings(data: schemas.NotificationSettingsIO, user: models.User = Depends(get_current_user),
                  db: Session = Depends(get_db)):
    row = db.get(models.NotificationSettings, user.user_id)
    if row is None:
        row = models.NotificationSettings(user_id=user.user_id)
        db.add(row)
    row.notify_charged = data.notify_charged
    row.remind_days = data.remind_days
    db.commit()
    return data


@router.post("/read-all", status_code=204)
def read_all(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(models.Notification).filter_by(user_id=user.user_id, is_read=False).update({"is_read": True})
    db.commit()


@router.delete("", status_code=204)
def clear_all(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(models.Notification).filter_by(user_id=user.user_id).delete()
    db.commit()


@router.post("/{notification_id}/read", status_code=204)
def read_one(notification_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = db.get(models.Notification, notification_id)
    # someone else's notification looks the same as a missing one
    if not n or n.user_id != user.user_id:
        raise HTTPException(404, "Notification not found")
    n.is_read = True
    db.commit()
