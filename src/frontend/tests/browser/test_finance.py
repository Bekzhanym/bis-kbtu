"""Run against a disposable demo database with the three seed categories.

Install pytest and playwright, then run 'playwright install chromium'.
Set FBT_TEST_URL to the local web server URL and run pytest on this file.
Each language creates a fresh member and exercises that member's own records.
Use FBT_CHROME_PATH to select an existing Chrome installation.
"""
import csv
import os
import re
from pathlib import Path
from uuid import uuid4

import pytest
from playwright.sync_api import expect


URL = os.environ.get("FBT_TEST_URL")
pytestmark = pytest.mark.skipif(not URL, reason="Set FBT_TEST_URL to the disposable demo")
LABELS = {
    "en": dict(switch="Eng", category="Food", limit="My personal limits", spent="My expenses", add="+ Expense",
               amount_error="Enter an amount", undo="Undo", empty="Nothing found", purchase="Purchase",
               import_button="Import from Kaspi", csv="Download CSV", header="Category"),
    "ru": dict(switch="Рус", category="Питание", limit="Мои личные лимиты", spent="Мои расходы", add="+ Расход",
               amount_error="Введите сумму", undo="Отменить", empty="Ничего не найдено", purchase="Покупка",
               import_button="Импорт из Kaspi", csv="Скачать CSV", header="Категория"),
    "kk": dict(switch="Қаз", category="Тамақтану", limit="Менің жеке лимиттерім", spent="Менің шығындарым", add="+ Шығын",
               amount_error="Соманы енгізіңіз", undo="Қайтару", empty="Ештеңе табылмады", purchase="Сатып алу",
               import_button="Kaspi-дан импорт", csv="CSV жүктеу", header="Санат"),
}


def check_limit(page, labels):
    section = page.locator("section").filter(has=page.get_by_role("heading", name=labels["limit"], exact=True))
    section.locator(".card-head button").click()
    form = section.locator("form")
    form.locator("select").select_option(label=labels["category"])
    form.locator("input").fill("789.10")
    form.locator(".btn-primary").click()
    row = section.locator(".bar-label")
    expect(row).to_contain_text(labels["category"])
    row.locator(".btn-ghost").click()
    row.locator("input").fill("890.20")
    row.locator(".btn-primary").click()
    expect(row).to_contain_text("890")
    dialogs = []

    def accept_delete(dialog):
        dialogs.append(dialog.message)
        dialog.accept()

    page.once("dialog", accept_delete)
    row.locator(".btn-danger").click()
    assert labels["category"] in dialogs[0]
    expect(row).to_have_count(0)


def switch_language(page, lang):
    page.get_by_role("button", name=LABELS[lang]["switch"], exact=True).click()
    expect(page.locator("html")).to_have_attribute("lang", lang)


def check_transactions(page, lang, note):
    labels = LABELS[lang]
    other = "ru" if lang == "en" else "en"
    page.get_by_role("button", name=labels["add"], exact=True).click()
    form = page.locator("form.form-grid").first
    form.locator(".btn-primary").click()
    expect(form).to_contain_text(labels["amount_error"])
    switch_language(page, other)
    expect(form).to_contain_text(LABELS[other]["amount_error"])
    switch_language(page, lang)
    form.locator("select").select_option(label=labels["category"])
    form.locator("input[inputmode=decimal]").fill("123.45")
    form.locator("input[type=date]").fill("2020-05-07")
    form.locator("input[maxlength]").fill(note)
    form.locator(".btn-primary").click()
    row = page.locator("tbody tr").filter(has_text=note)
    expect(row).to_contain_text(labels["category"])
    search = page.locator("input[type=search]")
    search.fill("no such transaction " + note)
    expect(page.get_by_text(labels["empty"], exact=True)).to_be_visible()
    search.fill(labels["category"])
    expect(row).to_be_visible()
    row.locator(".btn-ghost").click()
    edit = page.locator("tr form")
    edit.locator("input[inputmode=decimal]").fill("135.67")
    edit.locator(".btn-primary").click()
    expect(row).to_contain_text("135")
    row.locator(".btn-danger").click()
    expect(row).to_have_count(0)
    expect(page.get_by_role("button", name=labels["undo"], exact=True)).to_be_visible()
    switch_language(page, other)
    page.get_by_role("button", name=LABELS[other]["undo"], exact=True).click()
    switch_language(page, lang)
    expect(row).to_contain_text("135")


def check_pdf(page, labels, marker):
    # Chromium emits a real PDF with the statement's Russian operation and tenge glyph.
    statement = page.context.new_page()
    statement.set_content(f'<p style="font: 12px sans-serif">07.05.20 - 470,25 ₸ Покупка MAGNUM {marker}</p>')
    data = statement.pdf()
    statement.close()
    page.get_by_role("button", name=labels["import_button"], exact=True).click()
    page.locator('input[type="file"]').set_input_files({
        "name": "statement.pdf", "mimeType": "application/pdf", "buffer": data,
    })
    preview = page.locator(".import-box tbody tr")
    expect(preview).to_contain_text(labels["purchase"])
    expect(preview).to_contain_text(marker)
    expect(preview.locator("option:checked")).to_have_text(labels["category"])
    expect(preview.locator('input[type="checkbox"]')).to_be_checked()
    page.locator(".import-box .btn-primary").click()
    expect(page.locator(".stack-mobile tr").filter(has_text=marker)).to_contain_text("470")


@pytest.mark.parametrize("lang", LABELS)
def test_member_finance_workflow(browser, lang, tmp_path):
    labels = LABELS[lang]
    suffix = uuid4().hex
    context = browser.new_context(base_url=URL)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto("/register")
        switch_language(page, lang)
        form = page.locator("form")
        form.locator("[autocomplete=name]").fill("Finance Tester")
        form.locator('[type=email]').fill(f"finance-{suffix}@example.org")
        for password in form.locator('[type=password]').all():
            password.fill("Finance-" + suffix + "4")
        form.locator(".btn-primary").click()
        expect(page.locator("nav.tabs-nav")).to_be_visible()
        page.goto("/?month=2020-05")
        expect(page.locator("html")).to_have_attribute("lang", lang)
        check_limit(page, labels)
        page.goto("/transactions?month=2020-05")
        check_transactions(page, lang, "Expense " + suffix)
        check_pdf(page, labels, "Import" + suffix)
        page.goto("/?month=2020-05")
        total = page.locator(".progress-row").filter(has=page.get_by_text(labels["spent"], exact=True))
        amount = re.compile(r"^₸\s*605\.92$" if lang == "en" else r"^605,92\s*₸$")
        expect(total.locator("b")).to_have_text(amount)
        expect(page.locator(".legend")).to_contain_text(labels["category"])
        page.goto("/report?month=2020-05")
        expect(page.locator("tbody").first).to_contain_text(labels["category"])
        with page.expect_download() as download:
            page.get_by_role("button", name=labels["csv"], exact=True).click()
        target = tmp_path / "report.csv"
        download.value.save_as(target)
        with Path(target).open(encoding="utf-8-sig", newline="") as report:
            header, *rows = csv.reader(report)
        assert header[0] == labels["header"]
        assert any(row[0] == labels["category"] and float(row[1]) >= 605.92 for row in rows)
        assert errors == []
    finally:
        context.close()
