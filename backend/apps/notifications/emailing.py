"""Branded HTML email helpers for e-Wakeel reminders."""

from collections import defaultdict

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils.html import escape


BRAND_GREEN = "#006838"
BRAND_DARK = "#004d29"
BRAND_GOLD = "#c9a227"
BRAND_BG = "#f5f8f6"

# Distinct band colours by court platform / level keyword
COURT_BAND_STYLES = [
    ("high court", {"bg": "#004d29", "fg": "#ffffff", "accent": "#c9a227"}),
    ("supreme", {"bg": "#003820", "fg": "#ffffff", "accent": "#c9a227"}),
    ("sessions", {"bg": "#1f4e79", "fg": "#ffffff", "accent": "#9ec5fe"}),
    ("district", {"bg": "#1f4e79", "fg": "#ffffff", "accent": "#9ec5fe"}),
    ("civil", {"bg": "#0f6b4c", "fg": "#ffffff", "accent": "#a7e0c4"}),
    ("family", {"bg": "#6b4f1d", "fg": "#ffffff", "accent": "#e8d49a"}),
    ("tribunal", {"bg": "#3d4f5f", "fg": "#ffffff", "accent": "#c5d0da"}),
    ("banking", {"bg": "#3d4f5f", "fg": "#ffffff", "accent": "#c5d0da"}),
]
DEFAULT_BAND = {"bg": "#2f6b4f", "fg": "#ffffff", "accent": "#c9a227"}


def _band_style(court: str, court_level: str) -> dict:
    key = f"{court_level} {court}".lower()
    for needle, style in COURT_BAND_STYLES:
        if needle in key:
            return style
    return DEFAULT_BAND


def _group_key(case: dict) -> tuple[str, str]:
    """Sort/group by court level then court name."""
    level = (case.get("court_level") or "Court").strip()
    court = (case.get("court") or "Unspecified court").strip()
    return level, court


def _group_sort_key(case: dict) -> tuple:
    level, court = _group_key(case)
    priority = 50
    low = f"{level} {court}".lower()
    if "high court" in low or "supreme" in low:
        priority = 0
    elif "sessions" in low or "district" in low:
        priority = 10
    elif "civil" in low:
        priority = 20
    elif "family" in low:
        priority = 30
    return (priority, level.lower(), court.lower(), case.get("title") or "")


def _row(case: dict) -> str:
    title = escape(case.get("title") or "—")
    number = escape(case.get("number") or "—")
    purpose = escape(case.get("purpose") or case.get("note") or "—")
    advocate = escape(case.get("advocate") or "—")
    return f"""
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #dde5e0;font-size:13px;color:#1a2420;background:#ffffff;">
          <strong>{title}</strong><br/>
          <span style="color:#52605a;font-size:12px;">{number}</span>
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #dde5e0;font-size:12px;color:#52605a;background:#ffffff;">{purpose}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #dde5e0;font-size:12px;color:#52605a;background:#ffffff;">{advocate}</td>
      </tr>
    """


def _court_group_header(court: str, court_level: str, count: int) -> str:
    style = _band_style(court, court_level)
    court_e = escape(court)
    level_e = escape(court_level or "Court")
    return f"""
      <tr>
        <td colspan="3" style="padding:9px 12px;background:{style['bg']};color:{style['fg']};
                                border-bottom:1px solid {style['accent']};">
          <div style="font-size:12px;font-weight:700;letter-spacing:0.02em;">{court_e}</div>
          <div style="font-size:11px;opacity:0.92;margin-top:2px;">
            {level_e} · {count} matter{"s" if count != 1 else ""}
          </div>
        </td>
      </tr>
    """


def _rows_grouped_by_court(cases: list[dict]) -> str:
    ordered = sorted(cases, key=_group_sort_key)
    groups: dict[tuple[str, str], list] = defaultdict(list)
    order: list[tuple[str, str]] = []
    for case in ordered:
        key = _group_key(case)
        if key not in groups:
            order.append(key)
        groups[key].append(case)

    parts: list[str] = []
    for level, court in order:
        items = groups[(level, court)]
        parts.append(_court_group_header(court, level, len(items)))
        parts.extend(_row(c) for c in items)
    return "".join(parts)


def _section(title: str, subtitle: str, cases: list[dict], *, group_by_court: bool = True) -> str:
    if not cases:
        return ""
    rows = _rows_grouped_by_court(cases) if group_by_court else "".join(_row(c) for c in cases)
    return f"""
      <div style="margin:0 0 22px;">
        <h2 style="margin:0 0 4px;font-size:16px;color:{BRAND_DARK};">{escape(title)}</h2>
        <p style="margin:0 0 12px;font-size:12px;color:#52605a;">{escape(subtitle)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
               style="border:1px solid #dde5e0;border-radius:12px;overflow:hidden;background:#fff;">
          <thead>
            <tr style="background:{BRAND_GREEN};color:#fff;">
              <th align="left" style="padding:10px 12px;font-size:12px;font-weight:600;">Matter</th>
              <th align="left" style="padding:10px 12px;font-size:12px;font-weight:600;">Action / purpose</th>
              <th align="left" style="padding:10px 12px;font-size:12px;font-weight:600;">Advocate</th>
            </tr>
          </thead>
          <tbody>{rows}</tbody>
        </table>
      </div>
    """


def build_reminder_email(
    *,
    recipient_name: str,
    firm_name: str,
    target_date_label: str,
    hearings: list[dict],
    reports: list[dict],
    replies: list[dict],
) -> tuple[str, str, str]:
    """Return (subject, text_body, html_body)."""
    total = len(hearings) + len(reports) + len(replies)
    subject = f"{firm_name}: schedule & due items for {target_date_label} ({total})"
    app_url = settings.FRONTEND_URL.rstrip("/")
    greeting = escape(recipient_name or "Counsel")
    firm = escape(firm_name or "Your firm")

    html = f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:{BRAND_BG};font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{BRAND_BG};padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="640" cellpadding="0" cellspacing="0"
             style="max-width:640px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #dde5e0;">
        <tr>
          <td style="background:linear-gradient(135deg,{BRAND_DARK},{BRAND_GREEN});padding:22px 24px;color:#fff;">
            <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:{BRAND_GOLD};font-weight:600;">
              e-Wakeel · Court diary
            </div>
            <div style="font-size:22px;font-weight:700;margin-top:6px;">Upcoming schedule summary</div>
            <div style="font-size:13px;opacity:0.9;margin-top:4px;">{firm} · {escape(target_date_label)}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:24px;">
            <p style="margin:0 0 16px;font-size:14px;color:#1a2420;line-height:1.5;">
              Assalam o Alaikum <strong>{greeting}</strong>,
            </p>
            <p style="margin:0 0 20px;font-size:14px;color:#52605a;line-height:1.55;">
              Please find below the matters listed for <strong>{escape(target_date_label)}</strong>
              under <strong>{firm}</strong>. Kindly review the cause list and complete any
              pending reports or replies before the listed date.
            </p>
            {_section("Cause list", f"Hearings scheduled for {target_date_label} · grouped by court", hearings)}
            {_section("Reports due", "Filings and reports that require submission · grouped by court", reports)}
            {_section("Replies & comments due", "Pending responses that need your attention · grouped by court", replies)}
            <div style="margin-top:8px;text-align:center;">
              <a href="{app_url}/app/diary?tab=tomorrow"
                 style="display:inline-block;background:{BRAND_GREEN};color:#fff;text-decoration:none;
                        font-size:13px;font-weight:600;padding:12px 20px;border-radius:10px;">
                View full diary
              </a>
            </div>
          </td>
        </tr>
        <tr>
          <td style="background:#f0f5f2;padding:14px 24px;font-size:11px;color:#52605a;line-height:1.5;">
            This message was sent by <strong>e-Wakeel</strong> on behalf of {firm}.
            Please do not reply to this email. You can manage notification preferences from your account.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>"""

    text_lines = [
        f"{firm_name} — Upcoming schedule for {target_date_label}",
        "",
        f"Hearings: {len(hearings)} | Reports due: {len(reports)} | Replies due: {len(replies)}",
        "",
    ]
    for label, items in (
        ("CAUSE LIST", hearings),
        ("REPORTS DUE", reports),
        ("REPLIES & COMMENTS DUE", replies),
    ):
        if not items:
            continue
        text_lines.append(label)
        ordered = sorted(items, key=_group_sort_key)
        current = None
        for c in ordered:
            key = _group_key(c)
            if key != current:
                current = key
                text_lines.append(f"  [{key[1]} — {key[0]}]")
            text_lines.append(
                f"  - {c.get('title')} | {c.get('purpose') or c.get('note')} | {c.get('advocate')}"
            )
        text_lines.append("")
    text_lines.append(f"View diary: {app_url}/app/diary?tab=tomorrow")
    return subject, "\n".join(text_lines), html


def send_branded_email(*, to_email: str, subject: str, text_body: str, html_body: str) -> bool:
    if not to_email:
        return False
    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[to_email],
    )
    msg.attach_alternative(html_body, "text/html")
    msg.send(fail_silently=False)
    return True
