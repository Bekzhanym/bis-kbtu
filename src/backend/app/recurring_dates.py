"""Pure date helpers for recurring payments (no database, easy to test)."""
from datetime import date


def month_start(d: date) -> date:
    return d.replace(day=1)


def add_month(d: date) -> date:
    """First day of the month after `d`."""
    return date(d.year + 1, 1, 1) if d.month == 12 else date(d.year, d.month + 1, 1)


def next_payment_date(day_of_month: int, today: date, charged_this_month: bool) -> date:
    """The date of the next charge.
    day_of_month is 1..28, so it exists in every month.
    If this month's charge is already made, or its day has already come, the next one is next month."""
    this_month = month_start(today).replace(day=day_of_month)
    if not charged_this_month and this_month > today:
        return this_month
    return add_month(today).replace(day=day_of_month)
