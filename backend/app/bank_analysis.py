"""Automatic analysis of a Kaspi statement: totals, categories, merchants, transfers, repeated payments.

Rule-based and offline: the statement is not sent anywhere and nothing is saved.
"""
import re
from collections import defaultdict
from decimal import Decimal

from .bank_import import SPENDING, Row, guess_category, parse_all_rows

# money moved between the user's own accounts is neither income nor spending
OWN = re.compile(r"депозит", re.I)
TOP = 5


def _sum(rows: list[Row]) -> Decimal:
    return sum((r.amount for r in rows), Decimal("0"))


def _group(rows: list[Row], key) -> dict[str, list[Row]]:
    groups = defaultdict(list)
    for r in rows:
        groups[key(r)].append(r)
    return groups


def _totals(rows: list[Row], key, limit: int | None = None) -> list[dict]:
    items = [{"name": name, "total": _sum(g), "count": len(g)} for name, g in _group(rows, key).items()]
    return sorted(items, key=lambda i: (-i["total"], i["name"]))[:limit]


def analyze_statement(text: str) -> dict:
    rows = parse_all_rows(text)
    own = [r for r in rows if OWN.search(r.details)]
    external = [r for r in rows if not OWN.search(r.details)]
    incoming = [r for r in external if r.sign == "+"]
    outgoing = [r for r in external if r.sign == "-"]

    purchases = [r for r in outgoing if r.operation.lower() in SPENDING]
    transfers = [r for r in external if r.operation.lower() == "перевод"]
    cash = [r for r in outgoing if r.operation.lower() == "снятие"]

    people = []
    for name, group in _group(transfers, lambda r: r.details or "Без имени").items():
        sent = [r for r in group if r.sign == "-"]
        received = [r for r in group if r.sign == "+"]
        people.append({"name": name, "sent": _sum(sent), "received": _sum(received), "count": len(group)})
    people.sort(key=lambda p: (-(p["sent"] + p["received"]), p["name"]))

    # the same payee and amount in two or more different months looks like a subscription
    repeated = []
    for (name, amount), group in _group(purchases, lambda r: (r.details, r.amount)).items():
        months = len({(r.date.year, r.date.month) for r in group})
        if name and months >= 2:
            repeated.append({"name": name, "amount": amount, "months": months})
    repeated.sort(key=lambda i: (-i["amount"], i["name"]))

    largest = max(purchases, key=lambda r: r.amount, default=None)
    return {
        "income": _sum(incoming),
        "outgoing": _sum(outgoing),
        "net": _sum(incoming) - _sum(outgoing),
        "purchases": _sum(purchases),
        "transfers_out": _sum([r for r in transfers if r.sign == "-"]),
        "transfers_in": _sum([r for r in transfers if r.sign == "+"]),
        "cash": _sum(cash),
        "own_moves": _sum(own),
        "categories": _totals(purchases, lambda r: guess_category(r.details) or "Без категории"),
        "merchants": _totals(purchases, lambda r: r.details or "Без названия", TOP),
        "people": people[:TOP],
        "repeated": repeated[:TOP],
        "largest": {"name": largest.details, "amount": largest.amount, "date": largest.date} if largest else None,
    }
