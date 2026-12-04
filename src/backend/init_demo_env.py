"""Create the private configuration for a local Family Budget Tracker demo."""

import os
import secrets
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def main() -> None:
    template = (ROOT / ".env.example").read_text(encoding="utf-8").splitlines()
    values = {"SECRET_KEY": secrets.token_hex(32), "DEMO_PASSWORD": secrets.token_urlsafe(18)}
    for name, value in values.items():
        entry = f"{name}="
        if template.count(entry) != 1:
            raise SystemExit(f"Expected one empty {name} entry in .env.example.")
        template[template.index(entry)] = entry + value
    try:
        fd = os.open(ROOT / ".env", os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        raise SystemExit(".env already exists. Use your existing settings or edit that file locally.")
    with os.fdopen(fd, "w", encoding="utf-8") as output:
        output.write("\n".join(template) + "\n")
    print("Created .env. Use its DEMO_PASSWORD for the member and admin demo logins.")


if __name__ == "__main__":
    main()
