from collections import defaultdict
from datetime import timedelta

from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cases.models import Case, CaseStatus
from apps.cases.serializers import CaseListSerializer
from apps.cases.services import scope_cases_for_user
from apps.common.permissions import IsFirmStaff


def _active_qs(user):
    return scope_cases_for_user(
        Case.objects.select_related(
            "court",
            "district",
            "current_stage",
            "assigned_advocate",
            "category",
            "client",
        ).prefetch_related("hearings", "parties"),
        user,
    ).filter(status__in=[CaseStatus.ACTIVE, CaseStatus.REOPENED])


def _parties_label(case):
    parties = list(case.parties.all())
    our = [p.name for p in parties if p.side == "our"]
    opp = [p.name for p in parties if p.side == "opposite"]
    if our or opp:
        return f"{', '.join(our) or '—'} vs {', '.join(opp) or '—'}"
    return case.title


def _case_number_label(case):
    if case.case_number and case.year:
        return f"{case.case_number}/{case.year}"
    return case.case_number or case.office_file_number or "—"


def _case_payload(case):
    last = case.hearings.order_by("-hearing_date", "-id").first()
    data = CaseListSerializer(case).data
    data["previous_proceedings"] = last.proceedings if last else ""
    data["next_purpose"] = last.next_purpose if last else ""
    data["parties_label"] = _parties_label(case)
    data["case_number_label"] = _case_number_label(case)
    remarks = []
    if last and last.next_purpose:
        remarks.append(last.next_purpose)
    if last and last.proceedings:
        remarks.append(last.proceedings)
    data["remarks"] = " | ".join(remarks) if remarks else (case.subject or "—")
    data["court_city"] = case.court.city or (
        case.district.name if case.district_id else ""
    )
    return data


class DiaryTodayView(APIView):
    permission_classes = [IsFirmStaff]

    def get(self, request):
        today = timezone.localdate()
        cases = _active_qs(request.user).filter(next_hearing_date=today)
        grouped = defaultdict(list)
        for case in cases:
            grouped[case.court.name].append(_case_payload(case))
        return Response(
            {
                "date": today.isoformat(),
                "groups": [{"court": k, "cases": v} for k, v in sorted(grouped.items())],
            }
        )


class DiaryTomorrowView(APIView):
    permission_classes = [IsFirmStaff]

    def get(self, request):
        day = timezone.localdate() + timedelta(days=1)
        cases = _active_qs(request.user).filter(next_hearing_date=day)
        return Response(
            {
                "date": day.isoformat(),
                "cases": [_case_payload(c) for c in cases],
                "printable": True,
            }
        )


class DiaryRangeView(APIView):
    permission_classes = [IsFirmStaff]

    def get(self, request):
        mode = request.query_params.get("mode", "week")
        today = timezone.localdate()
        if mode == "month":
            start = today.replace(day=1)
            if start.month == 12:
                end = start.replace(year=start.year + 1, month=1, day=1) - timedelta(days=1)
            else:
                end = start.replace(month=start.month + 1, day=1) - timedelta(days=1)
        else:
            start = today
            end = today + timedelta(days=6)
        cases = _active_qs(request.user).filter(
            next_hearing_date__gte=start, next_hearing_date__lte=end
        )
        counts = defaultdict(int)
        by_day = defaultdict(list)
        for c in cases:
            key = c.next_hearing_date.isoformat()
            counts[key] += 1
            by_day[key].append(_case_payload(c))
        return Response(
            {
                "start": start.isoformat(),
                "end": end.isoformat(),
                "counts": dict(counts),
                "days": [{"date": d, "cases": by_day[d]} for d in sorted(by_day.keys())],
            }
        )


class DiaryUpcomingView(APIView):
    permission_classes = [IsFirmStaff]

    def get(self, request):
        today = timezone.localdate()
        qs = _active_qs(request.user).filter(next_hearing_date__gte=today)
        for field in ("court", "assigned_advocate", "client", "current_stage"):
            val = request.query_params.get(field)
            if val:
                qs = qs.filter(**{field: val})
        return Response({"cases": CaseListSerializer(qs[:200], many=True).data})


class DiaryPendingUpdateView(APIView):
    permission_classes = [IsFirmStaff]

    def get(self, request):
        today = timezone.localdate()
        qs = _active_qs(request.user).filter(next_hearing_date__lt=today, date_awaited=False)
        return Response({"cases": CaseListSerializer(qs, many=True).data})


class DiaryNoNextDateView(APIView):
    permission_classes = [IsFirmStaff]

    def get(self, request):
        qs = _active_qs(request.user).filter(date_awaited=True)
        return Response({"cases": CaseListSerializer(qs, many=True).data})


class DiaryDisposedView(APIView):
    permission_classes = [IsFirmStaff]

    def get(self, request):
        qs = scope_cases_for_user(
            Case.objects.select_related(
                "court", "current_stage", "assigned_advocate", "category", "client", "disposal_result"
            ),
            request.user,
        ).filter(status=CaseStatus.DISPOSED)
        return Response({"cases": CaseListSerializer(qs[:200], many=True).data})
