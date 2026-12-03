from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger, Boolean, CheckConstraint, Date, DateTime, ForeignKey, Index, Numeric, String, UniqueConstraint, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base

FK = dict(ondelete="RESTRICT", onupdate="RESTRICT")


class User(Base):
    __tablename__ = "users"
    __table_args__ = (CheckConstraint("role IN ('admin', 'member')", name="ck_users_role"),)

    user_id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(254), nullable=False, unique=True)
    role: Mapped[str] = mapped_column(String(10), nullable=False, default="member")


class Credential(Base):
    """Separate auth component: passwords are NOT stored in the four business tables."""
    __tablename__ = "credentials"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id", **FK), primary_key=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())


class Category(Base):
    __tablename__ = "categories"

    category_id: Mapped[int] = mapped_column(primary_key=True)
    category_name: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
    description: Mapped[str | None] = mapped_column(String(200))
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class Transaction(Base):
    __tablename__ = "transactions"
    __table_args__ = (
        CheckConstraint("amount > 0", name="ck_transactions_amount"),
        # Indexes for the most frequent queries:
        # "my expenses for a month" (filter by user_id + date range)
        Index("ix_transactions_user_date", "user_id", "transaction_date"),
        # monthly report: date range for the whole family, grouped by category
        Index("ix_transactions_date_category", "transaction_date", "category_id"),
        # category filter + FK lookups when a category is checked before deletion
        Index("ix_transactions_category", "category_id"),
    )

    transaction_id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id", **FK), nullable=False)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.category_id", **FK), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    transaction_date: Mapped[date] = mapped_column(Date, nullable=False)
    note: Mapped[str | None] = mapped_column(String(200))

    user: Mapped[User] = relationship(lazy="joined")
    category: Mapped[Category] = relationship(lazy="joined")


class Budget(Base):
    __tablename__ = "budgets"
    __table_args__ = (
        UniqueConstraint("category_id", "month_start", name="uq_budgets_category_month"),
        CheckConstraint("monthly_limit > 0", name="ck_budgets_limit"),
        # report and admin page load all limits of one month
        Index("ix_budgets_month", "month_start"),
    )

    budget_id: Mapped[int] = mapped_column(primary_key=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.category_id", **FK), nullable=False)
    month_start: Mapped[date] = mapped_column(Date, nullable=False)
    monthly_limit: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    category: Mapped[Category] = relationship(lazy="joined")

class PersonalBudget(Base):
    """A member's own monthly limit for a category. Only its owner sees it."""
    __tablename__ = "personal_budgets"
    __table_args__ = (
        UniqueConstraint("user_id", "category_id", "month_start", name="uq_personal_budgets_user_category_month"),
        CheckConstraint("monthly_limit > 0", name="ck_personal_budgets_limit"),
        Index("ix_personal_budgets_user_month", "user_id", "month_start"),
    )

    personal_budget_id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id", **FK), nullable=False)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.category_id", **FK), nullable=False)
    month_start: Mapped[date] = mapped_column(Date, nullable=False)
    monthly_limit: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    category: Mapped[Category] = relationship(lazy="joined")

class TelegramLink(Base):
    """Which Telegram chat gets notifications for a user. One chat per user, one user per chat."""
    __tablename__ = "telegram_links"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id", **FK), primary_key=True)
    chat_id: Mapped[int] = mapped_column(BigInteger, nullable=False, unique=True)
    linked_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())


class TelegramLinkCode(Base):
    """One-time code from "Connect Telegram" in the profile; the user sends it to the bot as /start CODE."""
    __tablename__ = "telegram_link_codes"

    code: Mapped[str] = mapped_column(String(32), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id", **FK), nullable=False, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)


class RecurringExpense(Base):
    """A monthly payment (subscription, rent, internet...). A real transaction is created from it once a month."""
    __tablename__ = "recurring_expenses"
    __table_args__ = (
        CheckConstraint("amount > 0", name="ck_recurring_amount"),
        # 1..28 so the day exists in every month, including February
        CheckConstraint("day_of_month BETWEEN 1 AND 28", name="ck_recurring_day"),
    )

    recurring_id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id", **FK), nullable=False, index=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.category_id", **FK), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    note: Mapped[str | None] = mapped_column(String(200))
    day_of_month: Mapped[int] = mapped_column(nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    category: Mapped[Category] = relationship(lazy="joined")


class RecurringRun(Base):
    """Marks that a recurring expense was already turned into a transaction for a month (no double charges)."""
    __tablename__ = "recurring_runs"
    __table_args__ = (UniqueConstraint("recurring_id", "month_start", name="uq_recurring_month"),)

    run_id: Mapped[int] = mapped_column(primary_key=True)
    recurring_id: Mapped[int] = mapped_column(ForeignKey("recurring_expenses.recurring_id", ondelete="CASCADE"),
                                              nullable=False)
    month_start: Mapped[date] = mapped_column(Date, nullable=False)
    transaction_id: Mapped[int | None] = mapped_column(ForeignKey("transactions.transaction_id", ondelete="SET NULL"))
