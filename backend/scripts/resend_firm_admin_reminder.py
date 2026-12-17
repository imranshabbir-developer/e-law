from datetime import date

import django
import os

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.local")
django.setup()

from django.conf import settings

from apps.notifications.emailing import build_reminder_email, send_branded_email
from apps.notifications.tasks import collect_day_before_bundles

TARGET = date(2026, 12, 18)
TO = "mimranshabbir.developer@gmail.com"

print("EMAIL_ENABLED", settings.EMAIL_ENABLED)
print("BACKEND", settings.EMAIL_BACKEND)
print("HOST", settings.EMAIL_HOST, settings.EMAIL_PORT)
print("USER", settings.EMAIL_HOST_USER)
print("FROM", settings.DEFAULT_FROM_EMAIL)

_, bundles = collect_day_before_bundles(TARGET)
print(
    "recipients",
    [
        (b["user"].email, len(b["hearings"]), len(b["reports"]), len(b["replies"]))
        for b in bundles.values()
    ],
)

match = None
for b in bundles.values():
    if (b["user"].email or "").lower() == TO.lower():
        match = b
        break

if not match:
    raise SystemExit("NO_MATCH_IN_BUNDLES for " + TO)

user = match["user"]
name = f"{user.first_name} {user.last_name}".strip() or user.username
subj, text, html = build_reminder_email(
    recipient_name=name,
    firm_name=match["firm"].name if match["firm"] else "e-Wakeel",
    target_date_label="18 Dec 2026",
    hearings=match["hearings"],
    reports=match["reports"],
    replies=match["replies"],
)
# Make this resend easy to spot in inbox
subj = f"[Latest] {subj}"
print("SUBJECT", subj)
try:
    send_branded_email(to_email=TO, subject=subj, text_body=text, html_body=html)
    print("SENT_OK to", TO)
except Exception as exc:
    print("SEND_FAIL", type(exc).__name__, exc)
    raise
