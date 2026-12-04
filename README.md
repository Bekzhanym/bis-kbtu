# Family Budget Tracker (BIS, KBTU, Task 9)

Семейный учёт расходов: регистрация и вход, добавление расходов, месячные лимиты по категориям и отчёт.

| Часть | Технологии |
|---|---|
| backend | FastAPI, SQLAlchemy, SQLite (или PostgreSQL через `DATABASE_URL`), JWT |
| frontend | React, TypeScript, Vite, React Router |
| mobile | Flutter (Android, iOS), см. [mobile/README.md](mobile/README.md) |

## Запуск для разработки (два терминала)

```bash
# 1) backend: запускать первым
cd backend
uv venv .venv && uv pip install -p .venv -r requirements-dev.txt   # один раз
.venv/bin/uvicorn app.main:app --reload --port 8000                 # http://localhost:8000/docs

# 2) frontend
cd frontend
npm install        # один раз
npm run dev        # http://localhost:5173
```

При первом запуске база создаётся из `backend/data/*.csv`. Демо-пароль у всех пользователей из CSV: **`demo12345`**.
- `alex.sebelev@example.com`: админ
- `dana.m@example.com`: участник

Чтобы пересоздать базу, остановите backend и удалите `backend/budget.db`.

## Тесты
```bash
cd backend && .venv/bin/python -m pytest -q   # API: авторизация, права, валидация, ROLLBACK, отчёт
cd frontend && npm test                       # валидация форм и фильтры на клиенте
```
Тесты запускаются в GitHub Actions на каждый push (`.github/workflows/tests.yml`).
Отчёт о тестировании: [docs/test-reports.md](docs/test-reports.md). Требования к авторизации: [docs/auth-requirements.md](docs/auth-requirements.md).

## Деплой (Docker)
```bash
SECRET_KEY=$(openssl rand -hex 32) docker compose up --build -d   # http://localhost:8080
```
Frontend запускается после того, как backend прошёл healthcheck (`/api/health`).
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
Вкладка «Помощник» использует Gemini (`gemini-3.5-flash`). Можно ввести свой вопрос или нажать на готовый: 16 вопросов о семейном бюджете, лимитах, личных расходах и сравнении месяцев доступны на русском, казахском и английском.

Вместе с вопросом модель получает имя и роль пользователя, итоги семьи по категориям за текущий и прошлый месяц, семейные лимиты и до 150 собственных расходов (дата, категория и сумма). Поля email и заметок в контекст не включаются.

Получите ключ в [Google AI Studio](https://aistudio.google.com/apikey). Для локального запуска задайте `export GEMINI_API_KEY='ваш_ключ'` в терминале backend до запуска сервера. Для Docker задайте эту переменную перед `docker compose up --build -d`. Ключ не добавляйте в Git и не задавайте во frontend. Без ключа вкладка показывает, что помощник не настроен. Лимит: 20 вопросов в час на пользователя.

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

## Команда
| ID | GitHub | Основная задача | Доп. задача | Неделя 12 | Неделя 13 |
|---|---|---|---|---|---|
| 24B031914 | bekzhanym | БД, запросы frontend → backend, деплой | сервер (healthcheck), индексы БД | фронт-дизайн: уведомления, загрузка, пустые состояния, иконки | Flutter-приложение, часть 1 (`mobile/`) |
| 24B032028 | Almas861444 | Backend: эндпоинты, авторизация | access и refresh токены, [10 требований](docs/auth-requirements.md) | Telegram-бот, уведомления о лимитах, уникальная привязка чата | Telegram: `/week`, `/month`, `/year`, `/limits` |
| 24B031677 | deeeemka | GitHub, frontend: главная, регистрация, вход, расходы | фильтры (сумма от/до, поиск, сортировка), дашборд | защита от ошибок: дубликаты, лишний ноль, лимит, дата в будущем, отмена удаления | импорт выписки Kaspi (PDF) |
| 24B032010 | muenjmtst | БД: месячный отчёт, ограниченный доступ | сравнение с прошлым месяцем | геймификация: достижения, оценка бюджета, уровни | ИИ-помощник (Claude) |
| 24B032166 | mukhamedzhannn | Тестирование frontend-валидации | CI, [10 тест-репортов](docs/test-reports.md) | мобильная версия, языки (рус, қаз, eng) | регулярные платежи |
