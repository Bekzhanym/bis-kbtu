"""Run against the disposable demo. Set FBT_TEST_URL and FBT_DEMO_PASSWORD."""
import os
import re

import pytest
from playwright.sync_api import expect


URL = os.getenv("FBT_TEST_URL")
PASSWORD = os.getenv("FBT_DEMO_PASSWORD")
pytestmark = pytest.mark.skipif(not URL or not PASSWORD, reason="Requires a disposable seeded demo")

# Expected visible copy, independent of the application's dictionaries.
LANGUAGES = {
    "en": ("Eng", ["Home", "Expenses", "Report", "Assistant", "Manage", "Profile"]),
    "ru": ("Рус", ["Главная", "Расходы", "Отчёт", "Помощник", "Управление", "Профиль"]),
    "kk": ("Қаз", ["Басты бет", "Шығындар", "Есеп", "Көмекші", "Басқару", "Профиль"]),
}


@pytest.mark.parametrize(("email", "admin"), [
    ("alex.sebelev@example.com", True), ("dana.m@example.com", False),
])
def test_language_and_session_survive_reload(browser, email, admin):
    page = browser.new_page()
    try:
        page.goto(f"{URL}/login")
        page.get_by_role("button", name="Eng", exact=True).click()
        page.locator("input[type=email]").fill(email)
        page.locator("input[type=password]").fill(PASSWORD)
        page.get_by_role("button", name="Log in").click()
        nav = page.get_by_role("navigation")
        expect(nav).to_be_visible()
        for code, (button, labels) in LANGUAGES.items():
            page.get_by_role("button", name=button, exact=True).click()
            page.reload()
            expect(page.locator("html")).to_have_attribute("lang", code)
            for label in labels:
                link = nav.get_by_role("link", name=label, exact=True)
                if label == labels[4] and not admin:
                    expect(link).to_have_count(0)
                    continue
                link.click()
                if label == labels[0]:
                    greeting = {"en": "Hi", "ru": "Привет", "kk": "Сәлем"}[code]
                    expect(page.locator("main h1")).to_have_text(re.compile(f"^{greeting}, "))
                elif label == labels[2]:
                    report = {"en": "Monthly report", "ru": "Месячный отчёт", "kk": "Айлық есеп"}[code]
                    expect(page.locator("main h1")).to_have_text(report)
                    expect(page.locator("main table").first).to_be_visible()
                    page.set_viewport_size({"width": 390, "height": 844})
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                    page.set_viewport_size({"width": 1280, "height": 900})
                else:
                    expect(page.locator("main h1")).to_have_text(label)
                expect(page.get_by_role("button", name=button, exact=True)).to_have_attribute("aria-pressed", "true")
        if not admin:
            page.goto(f"{URL}/admin")
            expect(page).to_have_url(f"{URL}/")
    finally:
        page.close()


def test_assistant_sends_ui_language_with_free_text(browser):
    # Only the assistant endpoints are stubbed. Login, roles and routing use the demo API.
    page = browser.new_page()
    requests = []

    def answer(route):
        requests.append(route.request.post_data_json)
        if len(requests) == 2:
            route.fulfill(status=429, json={"detail": "Too many questions, try again later"})
        elif len(requests) == 3:
            route.fulfill(json={"answer": "Көмекші жауап бере алмады.", "notice": "empty_answer"})
        else:
            route.fulfill(json={"answer": "Fixture reply"})

    try:
        page.route("**/api/assistant/status", lambda r: r.fulfill(json={"enabled": True}))
        page.route("**/api/assistant", answer)
        page.goto(f"{URL}/login")
        page.get_by_role("button", name="Eng", exact=True).click()
        page.locator("input[type=email]").fill("dana.m@example.com")
        page.locator("input[type=password]").fill(PASSWORD)
        page.get_by_role("button", name="Log in").click()
        page.get_by_role("navigation").get_by_role("link", name="Assistant").click()
        for code, (switch, _) in LANGUAGES.items():
            page.get_by_role("button", name=switch, exact=True).click()
            topics = page.locator(".chat-suggestions .tabs button")
            expect(topics).to_have_count(4)
            questions = set()
            for topic in topics.all():
                topic.click()
                chips = page.locator(".chips button")
                expect(chips).to_have_count(4)
                questions.update(chips.all_text_contents())
            assert len(questions) == 16
            page.locator(".chat-form input").fill("How much did I spend?")
            with page.expect_response(lambda r: r.url.endswith("/api/assistant")):
                page.locator(".chat-form button").click()
            assert requests[-1] == {"language": code, "question": "How much did I spend?"}
        expect(page.locator(".bubble-error")).to_contain_text("Сұрақтар тым көп")
        page.get_by_role("button", name="Eng", exact=True).click()
        expect(page.locator(".bubble-assistant").last).to_contain_text("Try rephrasing your question")
        expect(page.locator(".bubble-assistant").first).to_have_text("Fixture reply")
    finally:
        page.close()
