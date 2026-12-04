"""Turns recurring expenses into real transactions when their day of the month comes,
and tells the owner about it (in-app notifications + Telegram)."""
import logging
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from . import models, telegram
from .database import SessionLocal
from .recurring_dates import month_start, next_payment_date

log = logging.getLogger(__name__)

DEFAULT_REMIND_DAYS = 1
TELEGRAM_MAX_AGE = timedelta(days=2)  # older unsent notifications are not pushed to Telegram any more


@dataclass
class _Settings:
    notify_charged: bool = True
    remind_days: int = DEFAULT_REMIND_DAYS


def get_settings(db: Session, user_id: int) -> models.NotificationSettings | _Settings:
    return db.get(models.NotificationSettings, user_id) or _Settings()


def _title(rec: models.RecurringExpense) -> str:
    return rec.note or rec.category.category_name


def _notify(db: Session, user_id: int, kind: str, name: str, amount: Decimal, event_date: date, key: str) -> bool:
    """Add a notification unless this exact event was already announced. Caller commits."""
    exists = db.query(models.Notification.notification_id).filter_by(user_id=user_id, dedupe_key=key).first()
    if exists:
        return False
    db.add(models.Notification(user_id=user_id, kind=kind, name=name[:200], amount=amount,
                               event_date=event_date, dedupe_key=key))
    return True


def run_due(db: Session, today: date | None = None) -> int:
    """Create this month's transaction for every active recurring expense whose day has come.
    Safe to call on every request: RecurringRun (unique per month) prevents double charges.
    Only the current month is filled; missed past months are not back-filled.
    The owner gets a notification for each created transaction (if they did not switch it off),
    and one warning per month if a payment cannot be charged because its category is disabled."""
    today = today or date.today()
    month = month_start(today)
    key_month = month.strftime("%Y-%m")
    done = {r for (r,) in db.query(models.RecurringRun.recurring_id).filter_by(month_start=month)}
    created = 0
    changed = False
    for rec in db.query(models.RecurringExpense).filter_by(is_active=True):
        if rec.recurring_id in done or rec.day_of_month > today.day:
            continue
        charge_date = month.replace(day=rec.day_of_month)
        if not rec.category.is_active:
            if get_settings(db, rec.user_id).notify_charged:
                changed |= _notify(db, rec.user_id, "payment_skipped", _title(rec), rec.amount, charge_date,
                                   f"skipped:{rec.recurring_id}:{key_month}")
            continue
        t = models.Transaction(user_id=rec.user_id, category_id=rec.category_id, amount=rec.amount,
                               transaction_date=charge_date, note=rec.note or "Регулярный платёж")
        db.add(t)
        db.flush()
        db.add(models.RecurringRun(recurring_id=rec.recurring_id, month_start=month, transaction_id=t.transaction_id))
        if get_settings(db, rec.user_id).notify_charged:
            _notify(db, rec.user_id, "payment_charged", _title(rec), rec.amount, charge_date,
                    f"charged:{rec.recurring_id}:{key_month}")
        created += 1
        changed = True
    if changed:
        db.commit()
    return created


def run_reminders(db: Session, today: date | None = None) -> int:
    """Remind owners N days before a payment is charged (N = remind_days, 0 = never).
    One reminder per payment per charge date."""
    today = today or date.today()
    month = month_start(today)
    done = {r for (r,) in db.query(models.RecurringRun.recurring_id).filter_by(month_start=month)}
    sent = 0
    for rec in db.query(models.RecurringExpense).filter_by(is_active=True):
        if not rec.category.is_active:
            continue
        remind_days = get_settings(db, rec.user_id).remind_days
        if remind_days <= 0:
            continue
        due = next_payment_date(rec.day_of_month, today, rec.recurring_id in done)
        if 1 <= (due - today).days <= remind_days:
            sent += _notify(db, rec.user_id, "payment_upcoming", _title(rec), rec.amount, due,
                            f"upcoming:{rec.recurring_id}:{due.isoformat()}")
    if sent:
        db.commit()
    return sent


# ---------- Telegram ----------
def telegram_text(n: models.Notification) -> str:
    """Telegram messages are in Russian, like the other bot messages."""
    amount = telegram.money(n.amount)
    when = n.event_date.strftime("%d.%m.%Y")
    if n.kind == "payment_charged":
        return f"🔁 Регулярный платёж «{n.name}» ({amount}) добавлен в расходы за {when}."
    if n.kind == "payment_upcoming":
        return f"⏰ Скоро регулярный платёж «{n.name}»: {amount}, списание {when}."
    return f"⚠️ Регулярный платёж «{n.name}» ({amount}) не добавлен: категория отключена."


def deliver_telegram(db: Session) -> int:
    """Send fresh notifications to the owners who linked Telegram. Never raises."""
    cutoff = datetime.now(timezone.utc).replace(tzinfo=None) - TELEGRAM_MAX_AGE
    pending = db.query(models.Notification).filter(
        models.Notification.telegram_sent.is_(False), models.Notification.created_at >= cutoff).all()
    sent = 0
    for n in pending:
        link = db.get(models.TelegramLink, n.user_id)
        if not link:
            continue  # stays unsent: if the user links Telegram within 2 days they still get it
        try:
            telegram._send(link.chat_id, telegram_text(n))
        except Exception:  # a notification must never break the app
            log.exception("Could not send notification %s to Telegram", n.notification_id)
            continue
        n.telegram_sent = True
        sent += 1
    if sent:
        db.commit()
    return sent


def process_all(today: date | None = None) -> None:
    """One full pass with its own session: charge what is due, remind, push to Telegram.
    Called by the background loop in main.py and after /api/notifications requests."""
    with SessionLocal() as db:
        run_due(db, today)
        run_reminders(db, today)
        deliver_telegram(db)
