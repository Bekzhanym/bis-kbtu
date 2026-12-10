# Family Budget Tracker

| BIS End-term | |
| --- | --- |
| Lecture day and time | Friday, 13:00–16:00 |
| Group number and name | — |
| Team number | 7 |
| Project name | Family Budget Tracker |

| Student ID | GitHub username | My contribution |
| --- | --- | --- |
| 24B031914 | [Bekzhanym](https://github.com/Bekzhanym) | Модели БД и демоданные, клиент API, Docker и индексы, обратная связь в интерфейсе, приложение Flutter. |
| 24B032028 | [Almas861444](https://github.com/Almas861444) | Backend API, вход и обновление токенов, тесты доступа, Telegram-бот и личные лимиты. |
| 24B031677 | [deeeemka](https://github.com/deeeemka) | Страницы веб-приложения, поиск и фильтры, графики, защита от ошибок ввода, импорт выписок Kaspi. |
| 24B032010 | [muenjmtst](https://github.com/muenjmtst) | Месячный отчёт, сравнение месяцев и CSV, панель администратора, достижения, помощник Gemini с 16 готовыми вопросами, исправление сборки Flutter. |
| 24B032166 | [mukhamedzhannn](https://github.com/mukhamedzhannn) | Валидация форм, тестовые сценарии и CI, переключение языка, регулярные платежи. |

## Что делает система

Семья записывает расходы в тенге и видит, сколько осталось от месячных лимитов. Участники добавляют покупки, ищут их по категории или заметке и сравнивают траты с прошлым месяцем. Администратор управляет общими лимитами, категориями и ролями. Заметки к расходам и личные лимиты видит только их владелец.

## Как запустить демо

Для локального запуска нужны Git, Python 3.12 и Node.js 22 с npm. Команды подходят для macOS и Linux. Сначала склонируйте репозиторий и один раз создайте конфигурацию демо:

```bash
git clone https://github.com/Bekzhanym/bis-kbtu.git
cd bis-kbtu
python3 src/backend/init_demo_env.py
```

Скрипт создаёт закрытый файл `.env` в корне, генерирует ключ подписи и пароль для локальных демоаккаунтов. Если у вас уже есть `.env`, скрипт сохранит его. Описание настроек приведено в [.env.example](.env.example).

**Вариант с Docker Compose.** Из корня репозитория запустите `docker compose up --build -d`. Когда backend пройдёт проверку готовности, откройте [веб-приложение](http://localhost:8080). База хранится в именованном томе Docker.

**Вариант для разработки.** Запустите backend в первом терминале из корня репозитория:

```bash
cd src/backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m uvicorn app.main:app --env-file ../../.env --port 8000
```

Во втором терминале, также из корня репозитория:

```bash
cd src/frontend
npm ci
npm run dev
```

Откройте [веб-приложение](http://localhost:5173). При первом запуске с заданным `DEMO_PASSWORD` пустая база загружает четыре CSV из [seed/](seed/). Для просмотра примеров выберите **октябрь 2026**. Демоаккаунт участника — `dana.m@example.com`, администратора — `alex.sebelev@example.com`. Для входа возьмите значение `DEMO_PASSWORD` из своего локального `.env`.

**Существующая установка.** Для прежней локальной SQLite-базы задайте `DATABASE_URL` с абсолютным путём к существующему файлу перед запуском из нового каталога. Уже сохранённые пароли меняются через профиль пользователя. На хостинге обновите корни исходников сборки на `src/frontend` и `src/backend`. Dockerfile сервера собирается из контекста корня репозитория, чтобы иметь доступ к `seed/`.

## Четыре компонента демо

| Компонент | Статус | Что показать |
| --- | --- | --- |
| 5+ функций | Работает | Войти, добавить, изменить и удалить расход, задать лимит, сравнить два месяца, скачать отчёт CSV. [API расходов](src/backend/app/routers/transactions.py) · [Экран отчёта](src/frontend/src/pages/ReportPage.tsx) |
| Несколько языков | Проверено в браузере | Открыть заполненный отчёт за октябрь 2026 и переключить Рус / Қаз / Eng. Проверить названия категорий, месяц, суммы в тенге и заголовки CSV. Обновить страницу и открыть форму расхода. [Переводы](src/frontend/src/lib/i18nCore.ts) · [Вопросы](src/frontend/src/lib/assistantQuestions.ts) |
| Поиск | Работает | Войти администратором, открыть расходы за октябрь 2026, показать все и ввести `Транспорт` в русском интерфейсе со свежими демоданными. Из трёх записей останется одна на 18 000 ₸. [Фильтры](src/frontend/src/lib/filters.ts) |
| Панель администратора | Работает | Открыть категории, месячные лимиты и роли. Для обычного участника защищённые операции возвращают HTTP 403. [Панель](src/frontend/src/pages/AdminPage.tsx) · [Проверка прав](src/backend/app/deps.py) |

## Материалы и структура

- [Цель, задачи, сравнение конкурентов и SWOT](docs/project-overview.md).
- [Use-case диаграмма](docs/use-case-diagram.png), [ER-диаграмма](docs/er-diagram.png), [архитектура](docs/architecture.png). В [обзоре](docs/project-overview.md#design-diagrams) есть редактируемые файлы Graphviz и [шесть снимков экранов демо](docs/project-overview.md#demo-screenshots).
- [Использование ИИ и проверка результатов](AI_USAGE.md).
- [Backend на FastAPI](src/backend/), [веб-клиент на React и TypeScript](src/frontend/), [мобильный клиент на Flutter и инструкция по запуску](src/mobile/README.md).
- [Демоданные](seed/), [пример конфигурации](.env.example), [сценарии валидации](docs/test-reports.md) и [требования к авторизации](docs/auth-requirements.md).

## Тесты

Из каждого каталога выполните соответствующие команды. Для backend и frontend сначала установите зависимости по инструкции выше.

| Каталог | Проверки |
| --- | --- |
| `src/backend` | `.venv/bin/python -m pytest -q` |
| `src/frontend` | `npm run lint`, `npm test`, `npm run build` |
| `src/mobile` | `flutter pub get`, `flutter analyze`, `flutter test` |

При push и pull request [GitHub Actions](.github/workflows/tests.yml) также собирает демо в Docker и проверяет вход через веб-сервер.

Время жизни токенов: `ACCESS_TOKEN_MINUTES` (15) и `REFRESH_TOKEN_DAYS` (7).
Индексы БД (`ix_transactions_user_date`, `ix_transactions_date_category`, `ix_transactions_category`, `ix_budgets_month`) создаются при старте, в том числе в старой базе.

## Telegram-бот (уведомления о лимитах)
Бот пишет автору расхода и всем администраторам, когда по категории потрачено 80% лимита и когда лимит превышен.
Один Telegram-чат можно привязать только к одному аккаунту, код привязки одноразовый и действует 10 минут.

1. Создайте бота у [@BotFather](https://t.me/BotFather) и получите токен.
2. Задайте переменные окружения backend: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` (без @), `TELEGRAM_WEBHOOK_SECRET` (любая случайная строка).
3. Один раз зарегистрируйте webhook:
   ```bash
   curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" \
     -d "url=https://<адрес-backend>/api/telegram/webhook" -d "secret_token=$TELEGRAM_WEBHOOK_SECRET"
   ```
4. В приложении: Профиль → «Подключить Telegram» → Start в боте.

Команды бота (для привязанного чата): `/week`, `/month`, `/year` (отчёт: всего у семьи, ваши расходы, топ категорий, сравнение с прошлым периодом), `/limits` (лимиты месяца), `/help`, `/stop`.
Чтобы команды появились в меню Telegram, один раз выполните:
```bash
curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setMyCommands" -H "Content-Type: application/json" -d '{"commands":[
  {"command":"week","description":"Отчёт за неделю"},{"command":"month","description":"Отчёт за месяц"},
  {"command":"year","description":"Отчёт за год"},{"command":"limits","description":"Лимиты по категориям"},
  {"command":"help","description":"Список команд"},{"command":"stop","description":"Отключить уведомления"}]}'
```

Без токена бот просто выключен, остальное приложение работает как обычно.

## Регулярные платежи, уведомления и тема
Подробности: [docs/week14.md](docs/week14.md).
- Регулярные платежи (подписки, аренда, интернет) создаются сами в нужный день. Их можно изменить, поставить на паузу, у каждого видна дата следующего списания.
- Колокольчик в шапке сообщает, когда платёж добавлен, и напоминает за несколько дней. Настройки: Профиль → «Уведомления о платежах». При подключённом Telegram сообщения приходят и в бота.
- Backend сам проверяет платежи раз в 15 минут: `RECURRING_CHECK_SECONDS` (по умолчанию 900, `0` выключает проверку; при запросах с сайта платежи всё равно создаются).
- Тёмная и светлая тема: кнопка 🌙 / ☀️ в шапке.

## ИИ-помощник
Вкладка «Помощник» использует Gemini (`gemini-3.5-flash`). Можно ввести свой вопрос или нажать на готовый: 16 вопросов о семейном бюджете, лимитах, личных расходах и сравнении месяцев доступны на русском, казахском и английском. При отправке вопроса сайт передаёт серверу выбранный язык. Сервер указывает его в инструкции для Gemini.

Вместе с вопросом модель получает имя и роль пользователя, итоги семьи по категориям за текущий и прошлый месяц, семейные лимиты и до 150 собственных расходов (дата, категория и сумма). Поля email и заметок в контекст не включаются.

Получите ключ в [Google AI Studio](https://aistudio.google.com/apikey). Добавьте значение `GEMINI_API_KEY` в локальный корневой `.env` и перезапустите backend. При запуске через Compose повторите `docker compose up -d`. Без ключа вкладка показывает, что помощник не настроен. Лимит: 20 вопросов в час на пользователя.

## Права доступа
| Действие | Участник | Админ |
|---|---|---|
| Свои расходы: добавить, изменить, удалить | да | да |
| Чужие расходы | нет | видит, но без заметок |
| Месячный отчёт (общие итоги, без email и заметок) | да | да |
| Категории, лимиты, роли, список пользователей с email | нет | да |

`user_id` расхода берётся из токена, а не из запроса клиента. Пароли хранятся отдельно, в таблице `credentials` (PBKDF2-хэш), а не в четырёх основных таблицах.

## API (кратко)
- `POST /api/auth/register`, `POST /api/auth/login` → access (15 мин) + refresh (7 дней) токены
- `POST /api/auth/refresh`, `GET/PATCH /api/auth/me`, `POST /api/auth/change-password` (старые refresh-токены перестают работать)
- `GET/POST /api/transactions`, `POST /api/transactions/split` (атомарно), `PATCH/DELETE /api/transactions/{id}`
- `GET /api/transactions?min_amount=&max_amount=&category_id=&month=`: фильтры
- `GET /api/reports/monthly?month=2026-10-01`, `GET /api/reports/compare?month=2026-10-01[&with=2026-09-01]`: сравнение с прошлым месяцем
- `GET/POST/PATCH/DELETE /api/recurring`: регулярные платежи; `GET /api/notifications`, `GET/PUT /api/notifications/settings`, `POST /api/notifications/read-all`, `POST /api/notifications/{id}/read`, `DELETE /api/notifications`
- `GET/POST/PATCH /api/categories` (изменение: только админ), `GET/POST/PATCH/DELETE /api/budgets` (админ), `GET /api/users`, `PATCH /api/users/{id}/role` (админ)
