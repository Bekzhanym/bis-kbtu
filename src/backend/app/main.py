import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from sqlalchemy.exc import IntegrityError

from .core.config import CORS_ORIGINS, RECURRING_CHECK_SECONDS
from .database import Base, SessionLocal, engine
from .recurring import process_all
from .routers import (
    assistant, auth, bank_import, budgets, categories, notifications, personal_budgets, recurring, reports, telegram,
    transactions, users,
)
from .seed import seed

log = logging.getLogger(__name__)


async def _recurring_loop() -> None:
    """Creates due recurring payments, sends reminders and Telegram messages even when nobody is online."""
    while True:
        try:
            await asyncio.to_thread(process_all)
        except Exception:  # one failed pass must not stop the loop
            log.exception("Recurring payments pass failed")
        await asyncio.sleep(RECURRING_CHECK_SECONDS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    # create_all() skips tables that already exist, so indexes added later
    # would never reach an old database file. Create the missing ones here.
    for table in Base.metadata.sorted_tables:
        for index in table.indexes:
            index.create(bind=engine, checkfirst=True)
    with SessionLocal() as db:
        seed(db)
    loop = asyncio.create_task(_recurring_loop()) if RECURRING_CHECK_SECONDS > 0 else None
    yield
    if loop:
        loop.cancel()


app = FastAPI(title="Family Budget Tracker API", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])


@app.exception_handler(IntegrityError)
async def integrity_error(_: Request, exc: IntegrityError):
    # Last line of defence: DB constraints (PK/FK/UNIQUE/CHECK) rejected the write
    return JSONResponse(status_code=409, content={"detail": "Database constraint violated"})


@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse("/docs")


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok"}


for r in (auth, users, categories, transactions, budgets, personal_budgets, reports, telegram, recurring, notifications,
          bank_import, assistant):
    app.include_router(r.router)