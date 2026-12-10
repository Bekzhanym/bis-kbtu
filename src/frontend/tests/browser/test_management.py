"""Set FBT_TEST_URL to a disposable demo and FBT_DEMO_PASSWORD to its seeded admin password.

These scenarios create demo accounts and a category. Telegram's external service is simulated.
"""
import os
import re
from uuid import uuid4

import pytest
from playwright.sync_api import expect


URL = os.environ.get("FBT_TEST_URL")
pytestmark = pytest.mark.skipif(not URL, reason="Set FBT_TEST_URL to the disposable demo")


@pytest.fixture()
def page(browser):
    context = browser.new_context(base_url=URL, locale="en-GB")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    yield page
    context.close()
    assert errors == []


def language(page, lang):
    buttons = {"en": "Eng", "ru": "Рус", "kk": "Қаз"}
    page.get_by_role("button", name=buttons[lang], exact=True).click()
    expect(page.locator("html")).to_have_attribute("lang", lang)


def make_member(page):
    suffix = uuid4().hex
    email, password = f"qa-{suffix}@example.org", f"Budget-{suffix}-9"
    response = page.request.post("/api/auth/register", data={
        "full_name": "QA Member", "email": email, "password": password,
    })
    assert response.status == 201
    return email, password


def login(page, email, password):
    page.goto("/login")
    page.locator("input[type=email]").fill(email)
    page.locator("input[type=password]").fill(password)
    page.locator("form .btn-primary").click()
    expect(page.locator("nav.tabs-nav")).to_be_visible()


@pytest.mark.skipif(not os.environ.get("FBT_DEMO_PASSWORD"), reason="Set FBT_DEMO_PASSWORD")
def test_admin_categories_limits_and_roles(page):
    member_email, _ = make_member(page)
    login(page, "alex.sebelev@example.com", os.environ["FBT_DEMO_PASSWORD"])
    page.goto("/admin?month=2030-05")
    page.get_by_role("button", name="Categories", exact=True).click()
    form = page.locator("main form")
    form.locator(".btn-primary").click()
    for lang, expected in [("en", "Required field"), ("kk", "Міндетті өріс"), ("ru", "Обязательное поле")]:
        language(page, lang)
        expect(form.locator(".field-error")).to_have_text(expected)

    name = f"QA {uuid4().hex[:10]}"
    form.locator("input").first.fill(name)
    form.locator("input").last.fill("Custom description")
    form.locator(".btn-primary").click()
    expect(page.get_by_role("status")).to_have_text("Категория добавлена")
    language(page, "kk")
    expect(page.get_by_role("status")).to_have_text("Санат қосылды")
    row = page.get_by_role("row").filter(has_text=name)
    expect(row).to_contain_text("Custom description")
    row.get_by_role("button", name="Өшіру").click()
    expect(row).to_contain_text("өшірілген")
    row.get_by_role("button", name="Қосу").click()
    expect(row).to_contain_text("белсенді")
    form.locator("input").first.fill(name)
    form.locator(".btn-primary").click()
    expect(page.get_by_role("alert")).to_have_text("Мұндай санат бар")
    language(page, "en")
    expect(page.get_by_role("alert")).to_have_text("This category already exists")

    page.get_by_role("button", name="Limits", exact=True).click()
    form.locator("select").select_option(label=name)
    form.locator("input").fill("10000,50")
    form.locator(".btn-primary").click()
    expect(row).to_contain_text("10,000.50")
    row.get_by_role("button", name="Edit").click()
    row.locator("input").fill("-1")
    row.get_by_role("button", name="Save").click()
    expect(page.get_by_role("alert")).to_have_text("Amount must be greater than 0")
    language(page, "ru")
    expect(page.get_by_role("alert")).to_have_text("Сумма должна быть больше 0")
    row.locator("input").fill("1234,56")
    row.get_by_role("button", name="Сохранить").click()
    expect(page.get_by_role("status")).to_have_text("Лимит обновлён")
    language(page, "kk")
    prompts = []

    def confirm(dialog):
        prompts.append(dialog.message)
        dialog.accept()

    page.once("dialog", confirm)
    row.get_by_role("button", name="Жою").click()
    expect(row).to_have_count(0)
    assert name in prompts[0] and "жою" in prompts[0].lower()
    page.get_by_role("button", name="Пайдаланушылар").click()
    expect(page.get_by_role("columnheader", name="Электрондық пошта")).to_be_visible()
    member = page.get_by_role("row").filter(has_text=member_email)
    member.get_by_role("button", name="Әкімші ету").click()
    expect(member.locator(".badge")).to_have_text("әкімші")
    language(page, "ru")
    member.get_by_role("button", name="Сделать участником").click()
    expect(member.locator(".badge")).to_have_text("участник")


def test_recurring_and_profile_notifications(page):
    login(page, *make_member(page))
    page.goto("/transactions")
    section = page.locator("main section").last
    section.get_by_role("button", name="+ Payment").click()
    form = section.locator("form")
    form.locator(".btn-primary").click()
    language(page, "kk")
    expect(form).to_contain_text("Санатты таңдаңыз")
    form.locator("select").select_option(value="1")
    form.locator("input[inputmode=decimal]").fill("1234,56")
    form.locator("input[type=number]").fill("28")
    form.locator("input[maxlength]").fill("Аренда {amount}")
    form.locator(".btn-primary").click()
    payment = section.get_by_role("listitem").filter(has_text="Аренда {amount}")
    payment.get_by_role("button", name="Кідірту").click()
    expect(payment).to_contain_text("кідіртілген")
    language(page, "ru")
    payment.get_by_role("button", name="Включить").click()
    expect(payment.get_by_role("button", name="Пауза")).to_be_visible()
    payment.get_by_role("button", name="Изменить").click()
    form.locator("input[inputmode=decimal]").fill("2345.67")
    form.locator(".btn-primary").click()
    language(page, "en")
    expect(payment).to_contain_text("2,345.67")
    page.once("dialog", lambda dialog: dialog.accept())
    payment.get_by_role("button", name="Delete").click()
    expect(payment).to_have_count(0)

    page.goto("/profile")
    settings = page.locator("form:has(select)")
    settings.locator("select").select_option("3")
    settings.locator(".btn-primary").click()
    toast = page.locator(".toast").last
    expect(toast).to_contain_text("Notification settings saved")
    language(page, "kk")
    expect(toast).to_contain_text("Хабарландыру параметрлері сақталды")
    page.reload()
    expect(settings.locator("select")).to_have_value("3")
    expect(page.locator("html")).to_have_attribute("lang", "kk")

    # The link and notification responses are fixtures; no messages leave the browser.
    page.route("**/api/telegram/status", lambda route: route.fulfill(json={
        "enabled": True, "linked": False, "bot_username": "demo_bot",
    }))
    page.route("**/api/telegram/link", lambda route: route.fulfill(json={
        "url": None, "code": "demo-code", "expires_in": 600,
    }))
    page.route("**/api/notifications", lambda route: route.fulfill(json={
        "unread_count": 1, "items": [{
            "notification_id": 1, "kind": "payment_upcoming", "name": "Аренда {amount}",
            "amount": "2990.00", "event_date": "2030-03-28", "is_read": False, "created_at": "2030-03-27",
        }],
    }))
    page.reload()
    page.get_by_role("button", name="Telegram-ды қосу").click()
    steps = page.locator(".tg-steps")
    for lang, start in [("en", "Start"), ("ru", "Запустить"), ("kk", "Бастау")]:
        language(page, lang)
        expect(steps.locator("b")).to_have_text(start)
        expect(steps.locator("code")).to_have_text("/start demo-code")
    language(page, "en")
    page.locator(".bell > button").click()
    expect(page.get_by_role("dialog")).to_contain_text(re.compile(r"Upcoming payment.*Аренда \{amount\}.*2,990\.00.*28 Mar"))
