# Family Budget Tracker

When family members pay separately by card or in cash, a bank statement shows only part of the household's spending. Family Budget Tracker gives members a place to record purchases and see how much of each monthly category limit the family has used. Each member controls their own transaction notes and personal limits.

## Aim

Give a household one place to record expenses in tenge, set category limits and see when spending crosses a limit.

## Objectives

1. Let members add, edit and delete their own expenses. Reject invalid amounts and future dates.
2. Let admins manage family limits and roles. Give each member a private monthly limit for a category.
3. Show monthly spending by category, compare it with the limit and the previous month, and let users export the report as CSV.
4. Notify linked Telegram users when a new expense pushes spending above 80% or 100% of a category limit.
5. Support Russian, Kazakh and English in the web interface. Navigation, sign-in and the assistant's preset questions provide a three-language demo. Some expense and report labels still need translation.

## Competitor analysis

| Product | What it does well | Limitation for a household | How Family Budget Tracker addresses it |
| --- | --- | --- | --- |
| CoinKeeper | Tracks expenses by category and supports shared family accounting. | Its published family plan supports up to five users. [CoinKeeper plans](https://about.coinkeeper.me/pricing) | Each household member signs in with an individual role and can set private category limits. |
| Kaspi Gold | Records card activity automatically and provides PDF statements. A parent can also view a child's card statement. [Kaspi Gold statements](https://guide.kaspi.kz/client/ru/gold/bank/q108) · [Child card statements](https://guide.kaspi.kz/client/ru/gold_for_parent/security/general/q14922) | Cash purchases paid directly to a merchant have no corresponding card transaction. | Members can enter cash purchases alongside expenses imported from a Kaspi statement. |
| Spendee | Shared wallets let a family record purchases together. | The wallet owner needs Plus or Premium to enable sharing. Budgets belong to individual users. [Spendee shared wallets](https://www.spendee.com/help/shared-wallets/) | The admin sets family-wide category limits and members can add private limits for the same month. |

## SWOT

| | Helpful factors | Limitations and risks |
| --- | --- | --- |
| **Inside the project** | **Strengths.** The monthly report combines family and personal limits. Role checks protect private notes. Kaspi import and recurring expenses reduce manual entry. Automated tests cover the API, web client and mobile app. | **Weaknesses.** Each installation serves one household. Kazakh and English cover part of the interface. Import supports only Kaspi statements. Live assistant replies require a Gemini API key. |
| **Outside the project** | **Opportunities.** Support other banks' statements, finish translations for expense entry and reports, and bring recurring-payment reminders to the mobile app. | **Threats.** Changes to Kaspi's statement layout could break import. An outage at Telegram or Gemini could interrupt an integration. A misconfigured public deployment could expose household data. |

## Design diagrams

The ER diagram covers all 12 [database tables](../src/backend/app/models.py), including recurring-payment notifications and per-user reminder settings. The use-case diagram shows how a member manages those reminders. The architecture diagram shows the optional CSV import into an empty database when a private demo password is set.

| Diagram | View | Editable source |
| --- | --- | --- |
| Use cases for members, admins and external services | [PNG](use-case-diagram.png) | [Graphviz DOT](use-case-diagram.dot) |
| Database tables, keys and relationships | [PNG](er-diagram.png) | [Graphviz DOT](er-diagram.dot) |
| Clients, backend, database and integrations | [PNG](architecture.png) | [Graphviz DOT](architecture.dot) |

## Demo screenshots

The web demo used the [seed files](../seed/) for October 2026.

| Screen | What to look for |
| --- | --- |
| [Dashboard and expense entry](screenshots/01-dashboard.png) | Family spending totals 128,000 KZT against limits of 170,000 KZT. Food is 10,000 KZT over its limit. |
| [Search](screenshots/02-search.png) | Searching for Transport reduces three family expenses to one October transaction for 18,000 KZT. |
| [Admin panel](screenshots/03-admin.png) | An admin can edit the monthly limits for Food, Transport and Entertainment. |
| [Kazakh sign-in](screenshots/04-language.png) | The selected language changes the field labels, sign-in button and demo-account instructions. |
| [Monthly report](screenshots/05-report.png) | Category totals appear alongside limits. The CSV button downloaded the October report during this check. |
| [Assistant questions](screenshots/06-assistant.png) | The Limits tab displays four questions. The demo ran without a Gemini API key, so sending is disabled. |
