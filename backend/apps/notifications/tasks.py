from collections import defaultdict
from datetime import timedelta

from celery import shared_task
from django.utils import timezone

from apps.accounts.models import User, UserRole
from apps.cases.models import Case, CaseStatus
from apps.notifications.emailing import build_reminder_email, send_branded_email
from apps.notifications.models import Notification, NotificationKind


def _advocate_label(user) -> str:
    if not user:
        return "—"
    name = f"{user.first_name} {user.last_name}".strip()
    return name or user.username


def _case_payload(case: Case, *, note: str = "", purpose: str = "") -> dict:
    number = " / ".join(
        p for p in [case.case_number, str(case.year) if case.year else ""] if p
    )
    court_level = ""
    if case.court_level_id:
        court_level = case.court_level.name
    elif case.court_id and getattr(case.court, "court_level_id", None):
        court_level = case.court.court_level.name if case.court.court_level_id else ""
    return {
        "id": case.id,
        "title": case.title,
        "number": number or "—",
        "court": case.court.name if case.court_id else "—",
        "court_level": court_level or "Court",
        "purpose": purpose or note or "—",
        "note": note or "—",
        "advocate": _advocate_label(case.assigned_advocate),
    }


def _notify_in_app(user_id: int, title: str, body: str, meta: dict, link: str = "/app/diary") -> bool:
    exists = Notification.objects.filter(
        user_id=user_id,
        kind=NotificationKind.HEARING_REMINDER,
        meta__digest_key=meta.get("digest_key"),
    ).exists()
    if exists:
        return False
    Notification.objects.create(
        user_id=user_id,
        title=title,
        body=body,
        link=link,
        kind=NotificationKind.HEARING_REMINDER,
        meta=meta,
    )
    return True


def collect_day_before_bundles(target_date=None):
    """Group tomorrow hearings + due reports/replies by recipient user id."""
    target_date = target_date or (timezone.localdate() + timedelta(days=1))
    active = (
        Case.objects.filter(status__in=[CaseStatus.ACTIVE, CaseStatus.REOPENED])
        .select_related(
            "assigned_advocate",
            "assigned_munshi",
            "court",
            "court__court_level",
            "court_level",
            "firm",
        )
        .prefetch_related("hearings")
    )

    hearings = list(active.filter(next_hearing_date=target_date))
    reports = list(active.filter(report_due_date=target_date))
    replies = list(active.filter(reply_due_date=target_date))

    purpose_cache = {}
    for case in hearings + reports + replies:
        if case.id in purpose_cache:
            continue
        latest = next(iter(case.hearings.all()), None)
        purpose_cache[case.id] = (latest.next_purpose if latest else "") or ""

    bundles: dict[int, dict] = defaultdict(
        lambda: {"hearings": [], "reports": [], "replies": [], "firm": None, "user": None}
    )

    def add_for_user(user, case, bucket: str, note: str = ""):
        if not user or not user.is_active:
            return
        entry = bundles[user.id]
        entry["user"] = user
        entry["firm"] = case.firm
        payload = _case_payload(case, note=note, purpose=purpose_cache.get(case.id, ""))
        ids = {c["id"] for c in entry[bucket]}
        if case.id not in ids:
            entry[bucket].append(payload)

    firm_admin_cache: dict[int, list] = {}

    def firm_admins(firm_id: int):
        if firm_id not in firm_admin_cache:
            firm_admin_cache[firm_id] = list(
                User.objects.filter(firm_id=firm_id, role=UserRole.FIRM_ADMIN, is_active=True)
            )
        return firm_admin_cache[firm_id]

    for case in hearings:
        add_for_user(case.assigned_advocate, case, "hearings")
        if case.assigned_munshi_id:
            add_for_user(case.assigned_munshi, case, "hearings")
        for admin in firm_admins(case.firm_id):
            add_for_user(admin, case, "hearings")

    for case in reports:
        note = case.report_note or "Report / filing due"
        add_for_user(case.assigned_advocate, case, "reports", note)
        if case.assigned_munshi_id:
            add_for_user(case.assigned_munshi, case, "reports", note)
        for admin in firm_admins(case.firm_id):
            add_for_user(admin, case, "reports", note)

    for case in replies:
        note = case.reply_note or "Comment / reply due"
        add_for_user(case.assigned_advocate, case, "replies", note)
        if case.assigned_munshi_id:
            add_for_user(case.assigned_munshi, case, "replies", note)
        for admin in firm_admins(case.firm_id):
            add_for_user(admin, case, "replies", note)

    return target_date, bundles


@shared_task
def send_hearing_reminders(target_date=None, send_email: bool = True):
    """
    Day-before digest: in-app notifications + branded email.
    Covers tomorrow hearings, report due dates, and reply/comment due dates.
    """
    from django.conf import settings

    if isinstance(target_date, str):
        from datetime import date as date_cls

        target_date = date_cls.fromisoformat(target_date)

    target_date, bundles = collect_day_before_bundles(target_date)
    label = target_date.strftime("%d %b %Y")
    created = 0
    emailed = 0
    errors = []

    for user_id, bundle in bundles.items():
        user = bundle["user"]
        firm = bundle["firm"]
        hearings = bundle["hearings"]
        reports = bundle["reports"]
        replies = bundle["replies"]
        if not (hearings or reports or replies):
            continue

        digest_key = f"{target_date.isoformat()}:{user_id}"
        title = f"Schedule for {label}"
        body_parts = []
        if hearings:
            body_parts.append(f"{len(hearings)} hearing(s)")
        if reports:
            body_parts.append(f"{len(reports)} report(s) due")
        if replies:
            body_parts.append(f"{len(replies)} reply/comment(s) due")
        body = ", ".join(body_parts) + f" — {firm.name if firm else 'your firm'}"

        if _notify_in_app(
            user_id,
            title,
            body,
            {
                "digest_key": digest_key,
                "hearing_date": target_date.isoformat(),
                "when": "tomorrow",
                "counts": {
                    "hearings": len(hearings),
                    "reports": len(reports),
                    "replies": len(replies),
                },
            },
            link="/app/diary?tab=tomorrow",
        ):
            created += 1

        if send_email and user.email:
            try:
                name = f"{user.first_name} {user.last_name}".strip() or user.username
                subject, text_body, html_body = build_reminder_email(
                    recipient_name=name,
                    firm_name=firm.name if firm else "e-Wakeel",
                    target_date_label=label,
                    hearings=hearings,
                    reports=reports,
                    replies=replies,
                )
                send_branded_email(
                    to_email=user.email,
                    subject=subject,
                    text_body=text_body,
                    html_body=html_body,
                )
                emailed += 1
            except Exception as exc:  # noqa: BLE001
                errors.append({"user_id": user_id, "email": user.email, "error": str(exc)})

    today = timezone.localdate()
    if target_date != today:
        for case in Case.objects.filter(
            status__in=[CaseStatus.ACTIVE, CaseStatus.REOPENED],
            next_hearing_date=today,
        ).select_related("assigned_advocate", "court"):
            recipients = {case.assigned_advocate_id}
            if case.assigned_munshi_id:
                recipients.add(case.assigned_munshi_id)
            for uid in recipients:
                if not uid:
                    continue
                meta = {
                    "digest_key": f"today:{today.isoformat()}:{case.id}:{uid}",
                    "case_id": case.id,
                    "hearing_date": today.isoformat(),
                    "when": "today",
                }
                if _notify_in_app(
                    uid,
                    f"Hearing today: {case.title}",
                    f"{case.court.name} — {today.strftime('%d %b %Y')}",
                    meta,
                    link=f"/app/cases/{case.id}",
                ):
                    created += 1

    return {
        "notifications": created,
        "emails": emailed,
        "target_date": target_date.isoformat(),
        "errors": errors,
        "email_backend": settings.EMAIL_BACKEND,
    }
