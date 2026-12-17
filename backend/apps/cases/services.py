from django.db.models import Count, Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.accounts.models import UserRole
from apps.cases.models import Case, CaseStatus, Hearing
from apps.masterdata.models import Court


def scope_cases_for_user(qs, user):
    if user.role == UserRole.SUPER_ADMIN:
        return qs
    if not user.firm_id:
        return qs.none()
    qs = qs.filter(firm_id=user.firm_id)
    if user.role == UserRole.FIRM_ADMIN:
        return qs
    if user.role in {UserRole.JUNIOR, UserRole.MUNSHI}:
        return qs.filter(Q(assigned_advocate=user) | Q(assigned_munshi=user)).distinct()
    if user.role == UserRole.CLIENT:
        profile = getattr(user, "client_profile", None)
        if not profile or not profile.is_active:
            return qs.none()
        if profile.access_scope == "all":
            return qs.filter(client=profile.client_account)
        case_ids = profile.case_access.values_list("case_id", flat=True)
        return qs.filter(id__in=case_ids)
    return qs.none()


def find_duplicate_cases(firm_id, case_number, year, court_id, exclude_id=None):
    if not case_number or not year or not court_id:
        return Case.objects.none()
    qs = Case.objects.filter(
        firm_id=firm_id, case_number=case_number, year=year, court_id=court_id
    )
    if exclude_id:
        qs = qs.exclude(pk=exclude_id)
    return qs


def check_city_conflict(advocate_id, hearing_date, court_id, exclude_case_id=None):
    """Warn when advocate has hearings in different cities on the same day."""
    if not advocate_id or not hearing_date or not court_id:
        return []
    court = Court.objects.filter(pk=court_id).select_related("district").first()
    if not court:
        return []
    city = court.city or (court.district.name if court.district else "")
    other = (
        Case.objects.filter(
            assigned_advocate_id=advocate_id,
            next_hearing_date=hearing_date,
            status__in=[CaseStatus.ACTIVE, CaseStatus.REOPENED],
        )
        .exclude(court_id=court_id)
        .select_related("court", "court__district")
    )
    if exclude_case_id:
        other = other.exclude(pk=exclude_case_id)
    conflicts = []
    for c in other:
        other_city = c.court.city or (c.court.district.name if c.court.district else "")
        if other_city and city and other_city != city:
            conflicts.append(
                {
                    "case_id": c.id,
                    "title": c.title,
                    "city": other_city,
                    "court": c.court.name,
                }
            )
    return conflicts


def apply_hearing_update(case: Case, hearing: Hearing, *, date_awaited: bool = False):
    """Apply hearing side-effects to the case. Enforces next-date rule."""
    disposed_outcome = hearing.outcome and hearing.outcome.code == "disposed"
    if case.status in {CaseStatus.ACTIVE, CaseStatus.REOPENED} and not disposed_outcome:
        if not hearing.next_date and not date_awaited:
            raise ValidationError(
                {
                    "next_date": "Active cases require a next date or explicit date_awaited flag."
                }
            )
    case.date_awaited = bool(date_awaited) and not hearing.next_date
    if hearing.next_date:
        case.next_hearing_date = hearing.next_date
        case.date_awaited = False
    elif date_awaited:
        case.next_hearing_date = None
    if hearing.stage_id:
        case.current_stage_id = hearing.stage_id
    if disposed_outcome:
        case.status = CaseStatus.DISPOSED
        case.next_hearing_date = None
        case.date_awaited = False
        if not case.disposal_date:
            case.disposal_date = hearing.hearing_date or timezone.localdate()
    case.save()
    return case


def dispose_case(case: Case, disposal_result, disposal_date):
    case.status = CaseStatus.DISPOSED
    case.disposal_result = disposal_result
    case.disposal_date = disposal_date
    case.next_hearing_date = None
    case.date_awaited = False
    case.save()
    return case


def reopen_case(case: Case, stage=None, next_hearing_date=None, date_awaited=False):
    case.status = CaseStatus.REOPENED
    case.disposal_result = None
    case.disposal_date = None
    if stage:
        case.current_stage = stage
    case.next_hearing_date = next_hearing_date
    case.date_awaited = date_awaited and not next_hearing_date
    case.save()
    return case


def workload_by_advocate(firm_id):
    return (
        Case.objects.filter(
            firm_id=firm_id, status__in=[CaseStatus.ACTIVE, CaseStatus.REOPENED]
        )
        .values("assigned_advocate_id", "assigned_advocate__first_name", "assigned_advocate__username")
        .annotate(active_cases=Count("id"))
        .order_by("-active_cases")
    )


def _named_counts(qs, name_field, limit=8):
    rows = (
        qs.values(name_field)
        .annotate(value=Count("id"))
        .order_by("-value")[:limit]
    )
    return [
        {"name": row[name_field] or "Unspecified", "value": row["value"]}
        for row in rows
        if row["value"]
    ]


def build_dashboard_analytics(qs, *, today=None, include_workload=False, firm_id=None):
    """Chart-ready aggregates for role dashboards. Uses live case data only."""
    from datetime import timedelta

    today = today or timezone.localdate()
    active = qs.filter(status__in=[CaseStatus.ACTIVE, CaseStatus.REOPENED])
    week_end = today + timedelta(days=7)

    by_status = [
        {"name": "Active", "value": qs.filter(status=CaseStatus.ACTIVE).count()},
        {"name": "Reopened", "value": qs.filter(status=CaseStatus.REOPENED).count()},
        {"name": "Disposed", "value": qs.filter(status=CaseStatus.DISPOSED).count()},
    ]
    by_status = [row for row in by_status if row["value"]]

    hearings_calendar = []
    for offset in range(0, 14):
        day = today + timedelta(days=offset)
        hearings_calendar.append(
            {
                "date": day.isoformat(),
                "label": day.strftime("%d %b"),
                "value": active.filter(next_hearing_date=day).count(),
            }
        )

    data = {
        "by_status": by_status,
        "by_category": _named_counts(active, "category__name"),
        "by_stage": _named_counts(active, "current_stage__name"),
        "by_district": _named_counts(active, "district__name"),
        "by_court_level": _named_counts(active, "court_level__name"),
        "by_priority": _named_counts(active, "priority"),
        "hearings_calendar": hearings_calendar,
        "upcoming_week": active.filter(
            next_hearing_date__gte=today, next_hearing_date__lte=week_end
        ).count(),
        "high_priority": active.filter(priority__in=["high", "urgent"]).count(),
    }

    if include_workload and firm_id:
        data["workload"] = [
            {
                "name": (
                    f"{row['assigned_advocate__first_name']}".strip()
                    or row["assigned_advocate__username"]
                ),
                "username": row["assigned_advocate__username"],
                "value": row["active_cases"],
                # Keep legacy shape for existing clients
                "assigned_advocate__username": row["assigned_advocate__username"],
                "active_cases": row["active_cases"],
            }
            for row in workload_by_advocate(firm_id)
        ]
    return data
