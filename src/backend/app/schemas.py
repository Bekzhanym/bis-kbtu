from datetime import date, datetime, timedelta
from datetime import date as date_type
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Email = Annotated[EmailStr, AfterValidator(lambda v: v.strip().lower()), Field(max_length=254)]
def _letters_and_digits(v: str) -> str:
    # Same rule as the frontend: at least one letter (any alphabet) and one digit
    if not any(c.isalpha() for c in v) or not any(c.isdigit() for c in v):
        raise ValueError("Password must contain letters and digits")
    return v


Password = Annotated[str, Field(min_length=8, max_length=128), AfterValidator(_letters_and_digits)]
Money = Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)]
Note = Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=200)]
Role = Literal["admin", "member"]


def _first_of_month(v: date) -> date:
    if v.day != 1:
        raise ValueError("month_start must be the first day of a month")
    return v


MonthStart = Annotated[date, AfterValidator(_first_of_month)]


def _not_in_future(v: date) -> date:
    # +1 day of slack: the user's time zone may already be "tomorrow" compared to the server
    if v > date.today() + timedelta(days=1):
        raise ValueError("Expense date cannot be in the future")
    return v


ExpenseDate = Annotated[date, AfterValidator(_not_in_future)]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- auth / profile ----------
class RegisterIn(BaseModel):
    full_name: Name
    email: Email
    password: Password


class LoginIn(BaseModel):
    email: Email
    password: str


class UserOut(ORM):
    user_id: int
    full_name: str
    email: str
    role: Role


class TokenOut(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserOut


class RefreshIn(BaseModel):
    refresh_token: str


class ProfileUpdate(BaseModel):
    full_name: Name | None = None
    email: Email | None = None


class PasswordChange(BaseModel):
    current_password: str
    new_password: Password


class RoleUpdate(BaseModel):
    role: Role


# ---------- categories ----------
class CategoryOut(ORM):
    category_id: int
    category_name: str
    is_seed_category: bool = False
    description: str | None
    is_active: bool


class CategoryIn(BaseModel):
    category_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
    description: Note = None


class CategoryUpdate(BaseModel):
    category_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)] | None = None
    description: Note = None
    is_active: bool | None = None


# ---------- transactions ----------
class TransactionIn(BaseModel):
    # user_id is NOT accepted from the client: it comes from the auth token
    model_config = ConfigDict(extra="forbid")
    category_id: int
    amount: Money
    transaction_date: ExpenseDate
    note: Note = None


class TransactionUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category_id: int | None = None
    amount: Money | None = None
    transaction_date: ExpenseDate | None = None
    note: Note = None


class SplitIn(BaseModel):
    items: list[TransactionIn] = Field(min_length=2, max_length=20)


class TransactionOut(BaseModel):
    transaction_id: int
    user_id: int
    user_full_name: str
    category_id: int
    category_name: str
    is_seed_category: bool = False
    amount: Decimal
    transaction_date: date
    note: str | None
    is_mine: bool


# ---------- budgets ----------
class BudgetIn(BaseModel):
    category_id: int
    month_start: MonthStart
    monthly_limit: Money


class BudgetUpdate(BaseModel):
    monthly_limit: Money


class BudgetOut(BaseModel):
    budget_id: int
    category_id: int
    category_name: str
    is_seed_category: bool = False
    month_start: date
    monthly_limit: Decimal

# ---------- personal budgets ----------
class PersonalBudgetIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category_id: int
    month_start: MonthStart
    monthly_limit: Money


class PersonalBudgetUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    monthly_limit: Money


class PersonalBudgetOut(BaseModel):
    personal_budget_id: int
    category_id: int
    category_name: str
    is_seed_category: bool = False
    month_start: date
    monthly_limit: Decimal
    spent: Decimal
    remaining: Decimal
    over_limit: bool

# ---------- reports ----------
class CategoryReport(BaseModel):
    category_id: int
    category_name: str
    is_seed_category: bool = False
    monthly_limit: Decimal | None
    spent: Decimal
    remaining: Decimal | None
    over_limit: bool

    my_spent: Decimal = Decimal(0)
    my_limit: Decimal | None = None
    my_remaining: Decimal | None = None
    my_over_limit: bool = False


class MemberReport(BaseModel):
    user_id: int
    full_name: str
    spent: Decimal


class MonthlyReport(BaseModel):
    month_start: date
    total_spent: Decimal
    total_limit: Decimal
    my_spent: Decimal
    my_total_limit: Decimal = Decimal(0)
    categories: list[CategoryReport]
    members: list[MemberReport]


class CategoryCompare(BaseModel):
    category_id: int
    category_name: str
    is_seed_category: bool = False
    spent: Decimal
    prev_spent: Decimal
    diff: Decimal
    diff_pct: float | None  # None when the previous month had 0


class MonthCompare(BaseModel):
    month_start: date
    prev_month_start: date
    total_spent: Decimal
    prev_total_spent: Decimal
    diff: Decimal
    diff_pct: float | None
    categories: list[CategoryCompare]


# ---------- recurring expenses ----------
DayOfMonth = Annotated[int, Field(ge=1, le=28)]


class RecurringIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category_id: int
    amount: Money
    day_of_month: DayOfMonth
    note: Note = None


class RecurringUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category_id: int | None = None
    amount: Money | None = None
    day_of_month: DayOfMonth | None = None
    note: Note = None
    is_active: bool | None = None


class RecurringOut(BaseModel):
    recurring_id: int
    category_id: int
    category_name: str
    is_seed_category: bool = False
    amount: Decimal
    day_of_month: int
    note: str | None
    is_active: bool
    category_active: bool = True
    charged_this_month: bool = False
    next_payment_date: date | None = None  # None while the payment is paused


# ---------- notifications about recurring payments ----------
class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    notification_id: int
    kind: str
    name: str
    amount: Decimal
    event_date: date
    is_read: bool
    created_at: datetime


class NotificationList(BaseModel):
    items: list[NotificationOut]
    unread_count: int


class NotificationSettingsIO(BaseModel):
    model_config = ConfigDict(extra="forbid")
    notify_charged: bool = True
    remind_days: int = Field(default=1, ge=0, le=7)  # 0 = no reminders


# ---------- bank statement import ----------
class ImportRow(BaseModel):
    transaction_date: date
    amount: Decimal
    operation: str
    details: str
    category_id: int | None
    selected: bool
    duplicate: bool  # the same date and amount is already among your expenses


class NamedTotal(BaseModel):
    name: str
    total: Decimal
    count: int


class PersonTransfers(BaseModel):
    name: str
    sent: Decimal
    received: Decimal
    count: int


class RepeatedPayment(BaseModel):
    name: str
    amount: Decimal
    months: int


class LargestExpense(BaseModel):
    name: str
    amount: Decimal
    date: date_type


class StatementAnalysis(BaseModel):
    income: Decimal
    outgoing: Decimal
    net: Decimal
    purchases: Decimal
    transfers_out: Decimal
    transfers_in: Decimal
    cash: Decimal
    own_moves: Decimal
    categories: list[NamedTotal]
    merchants: list[NamedTotal]
    people: list[PersonTransfers]
    repeated: list[RepeatedPayment]
    largest: LargestExpense | None


class ImportPreview(BaseModel):
    rows: list[ImportRow]
    skipped_income: int
    analysis: StatementAnalysis


class ImportConfirm(BaseModel):
    items: list[TransactionIn] = Field(min_length=1, max_length=500)


# ---------- AI assistant ----------
class AssistantIn(BaseModel):
    language: Literal["en", "ru", "kk"] | None = None
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=500)]


class AssistantOut(BaseModel):
    answer: str
    notice: Literal["empty_answer"] | None = None
