import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./budget.db")
SECRET_KEY = os.getenv("SECRET_KEY", "")
if len(SECRET_KEY.encode("utf-8")) < 32:
    raise RuntimeError("Set SECRET_KEY to a random value of at least 32 bytes before starting the API.")
# Short-lived access token for API calls; long-lived refresh token to get a new one
ACCESS_TOKEN_MINUTES = int(os.getenv("ACCESS_TOKEN_MINUTES", "15"))
REFRESH_TOKEN_DAYS = int(os.getenv("REFRESH_TOKEN_DAYS", "7"))
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:5174").split(",")
# Demo accounts are created only when a local bootstrap password is configured.
DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "")
if DEMO_PASSWORD and not 8 <= len(DEMO_PASSWORD) <= 128:
    raise RuntimeError("DEMO_PASSWORD must be empty or between 8 and 128 characters.")

# Telegram bot (optional). Without a token the bot is simply switched off.
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
TELEGRAM_BOT_USERNAME = os.getenv("TELEGRAM_BOT_USERNAME", "")  # without @, used for t.me links
# Telegram sends this value in X-Telegram-Bot-Api-Secret-Token, so nobody else can call the webhook
TELEGRAM_WEBHOOK_SECRET = os.getenv("TELEGRAM_WEBHOOK_SECRET", "")

# AI assistant (Gemini API). Without a key the assistant is switched off.
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# How often (seconds) the server creates due recurring payments and sends reminders by itself.
# 0 switches the background loop off (tests do this; requests still create due payments).
RECURRING_CHECK_SECONDS = int(os.getenv("RECURRING_CHECK_SECONDS", "900"))
