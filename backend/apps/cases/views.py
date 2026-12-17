from django.db.models import Q
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import UserRole
from apps.audit.services import log_action
from apps.cases.models import Case, MiscApplication, Notice, NoticeAttempt
from apps.cases.serializers import (
    CaseCreateSerializer,
    CaseDetailSerializer,
    CaseListSerializer,
    DisposeSerializer,
    HearingCreateSerializer,
    HearingSerializer,
    MiscApplicationSerializer,
    NoticeAttemptSerializer,
    NoticeSerializer,
    ReopenSerializer,
)
from apps.cases.services import check_city_conflict, find_duplicate_cases, scope_cases_for_user
from apps.common.permissions import DenyClient, IsFirmStaff


class CaseListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsFirmStaff]
    filterset_fields = [
        "status",
        "category",
        "court",
        "district",
        "assigned_advocate",
        "client",
        "current_stage",
        "priority",
        "date_awaited",
    ]
    search_fields = [
        "title",
        "case_number",
        "office_file_number",
        "fir_number",
        "parties__name",
    ]
    ordering_fields = ["next_hearing_date", "updated_at", "title", "priority"]

    def get_queryset(self):
        qs = Case.objects.select_related(
            "category", "court", "district", "current_stage", "assigned_advocate", "client"
        )
        return scope_cases_for_user(qs, self.request.user).distinct()

    def get_serializer_class(self):
        if self.request.method == "POST":
            return CaseCreateSerializer
        return CaseListSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        case = serializer.save()
        dups = find_duplicate_cases(
            case.firm_id, case.case_number, case.year, case.court_id, exclude_id=case.id
        )
        conflicts = check_city_conflict(
            case.assigned_advocate_id, case.next_hearing_date, case.court_id, exclude_case_id=case.id
        )
        log_action(
            request.user,
            "create",
            "Case",
            case.id,
            firm=case.firm,
            new_value={"title": case.title},
        )
        data = CaseDetailSerializer(case, context={"request": request}).data
        data["duplicate_warnings"] = [{"id": c.id, "title": c.title} for c in dups[:5]]
        data["city_conflict_warnings"] = conflicts
        return Response(data, status=status.HTTP_201_CREATED)


class CaseDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsFirmStaff]

    def get_queryset(self):
        qs = Case.objects.select_related(
            "category",
            "court",
            "district",
            "province",
            "court_level",
            "current_stage",
            "assigned_advocate",
            "client",
            "disposal_result",
        ).prefetch_related("parties", "hearings", "notices", "misc_applications")
        return scope_cases_for_user(qs, self.request.user)

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return CaseCreateSerializer
        return CaseDetailSerializer

    def perform_update(self, serializer):
        old = {f: getattr(self.get_object(), f) for f in ("title", "next_hearing_date", "status")}
        case = serializer.save()
        log_action(
            self.request.user,
            "update",
            "Case",
            case.id,
            firm=case.firm,
            old_value=old,
            new_value={f: getattr(case, f) for f in old},
        )


class CaseSoftDeleteView(APIView):
    permission_classes = [IsFirmStaff]

    def post(self, request, pk):
        case = generics.get_object_or_404(scope_cases_for_user(Case.objects.all(), request.user), pk=pk)
        case.delete()
        log_action(request.user, "soft_delete", "Case", case.id, firm=case.firm)
        return Response({"detail": "Case deleted."})


class HearingCreateView(APIView):
    permission_classes = [IsFirmStaff]

    def post(self, request, pk):
        case = generics.get_object_or_404(scope_cases_for_user(Case.objects.all(), request.user), pk=pk)
        serializer = HearingCreateSerializer(
            data=request.data, context={"case": case, "request": request}
        )
        serializer.is_valid(raise_exception=True)
        hearing = serializer.save()
        case.refresh_from_db()
        conflicts = check_city_conflict(
            case.assigned_advocate_id, case.next_hearing_date, case.court_id, exclude_case_id=case.id
        )
        log_action(
            request.user,
            "hearing_create",
            "Hearing",
            hearing.id,
            firm=case.firm,
            new_value={"case_id": case.id, "hearing_date": str(hearing.hearing_date)},
        )
        data = HearingSerializer(hearing).data
        return Response(
            {"hearing": data, "case": CaseDetailSerializer(case, context={"request": request}).data, "city_conflict_warnings": conflicts},
            status=status.HTTP_201_CREATED,
        )


class NoticeListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = NoticeSerializer

    def get_case(self):
        return generics.get_object_or_404(
            scope_cases_for_user(Case.objects.all(), self.request.user), pk=self.kwargs["pk"]
        )

    def get_queryset(self):
        return Notice.objects.filter(case=self.get_case()).prefetch_related("attempts")

    def perform_create(self, serializer):
        serializer.save(case=self.get_case())


class NoticeDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = NoticeSerializer

    def get_queryset(self):
        case_ids = scope_cases_for_user(Case.objects.all(), self.request.user).values_list(
            "id", flat=True
        )
        return Notice.objects.filter(case_id__in=case_ids).prefetch_related("attempts")


class NoticeAttemptListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = NoticeAttemptSerializer

    def get_notice(self):
        case_ids = scope_cases_for_user(Case.objects.all(), self.request.user).values_list(
            "id", flat=True
        )
        return generics.get_object_or_404(
            Notice.objects.filter(case_id__in=case_ids), pk=self.kwargs["notice_id"]
        )

    def get_queryset(self):
        return NoticeAttempt.objects.filter(notice=self.get_notice())

    def perform_create(self, serializer):
        serializer.save(notice=self.get_notice(), recorded_by=self.request.user)


class MiscAppListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = MiscApplicationSerializer

    def get_case(self):
        return generics.get_object_or_404(
            scope_cases_for_user(Case.objects.all(), self.request.user), pk=self.kwargs["pk"]
        )

    def get_queryset(self):
        return MiscApplication.objects.filter(case=self.get_case())

    def perform_create(self, serializer):
        serializer.save(case=self.get_case())


class MiscAppDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = MiscApplicationSerializer

    def get_queryset(self):
        return MiscApplication.objects.filter(
            case__in=scope_cases_for_user(Case.objects.all(), self.request.user)
        )


class DisposeCaseView(APIView):
    permission_classes = [IsFirmStaff]

    def post(self, request, pk):
        case = generics.get_object_or_404(scope_cases_for_user(Case.objects.all(), request.user), pk=pk)
        serializer = DisposeSerializer(data=request.data, context={"case": case})
        serializer.is_valid(raise_exception=True)
        case = serializer.save()
        log_action(request.user, "dispose", "Case", case.id, firm=case.firm)
        return Response(CaseDetailSerializer(case, context={"request": request}).data)


class ReopenCaseView(APIView):
    permission_classes = [IsFirmStaff]

    def post(self, request, pk):
        case = generics.get_object_or_404(scope_cases_for_user(Case.objects.all(), request.user), pk=pk)
        serializer = ReopenSerializer(data=request.data, context={"case": case})
        serializer.is_valid(raise_exception=True)
        case = serializer.save()
        log_action(request.user, "reopen", "Case", case.id, firm=case.firm)
        return Response(CaseDetailSerializer(case, context={"request": request}).data)


class GlobalSearchView(APIView):
    permission_classes = [IsFirmStaff]

    def get(self, request):
        q = request.query_params.get("q", "").strip()
        if len(q) < 2:
            return Response({"results": []})
        qs = scope_cases_for_user(
            Case.objects.select_related("court", "current_stage"), request.user
        ).filter(
            Q(title__icontains=q)
            | Q(case_number__icontains=q)
            | Q(office_file_number__icontains=q)
            | Q(fir_number__icontains=q)
            | Q(parties__name__icontains=q)
        ).distinct()[:25]
        return Response({"results": CaseListSerializer(qs, many=True).data})


class DashboardStatsView(APIView):
    permission_classes = [DenyClient]

    def get(self, request):
        from django.db.models import Count
        from django.utils import timezone

        from apps.accounts.models import User
        from apps.cases.services import build_dashboard_analytics
        from apps.tenancy.models import Firm

        today = timezone.localdate()
        qs = scope_cases_for_user(Case.objects.all(), request.user)
        active = qs.filter(status__in=["active", "reopened"])
        include_workload = request.user.role in {
            UserRole.FIRM_ADMIN,
            UserRole.SUPER_ADMIN,
        } and bool(request.user.firm_id)
        charts = build_dashboard_analytics(
            qs,
            today=today,
            include_workload=include_workload,
            firm_id=request.user.firm_id,
        )
        data = {
            "role": request.user.role,
            "todays_hearings": active.filter(next_hearing_date=today).count(),
            "active_cases": active.count(),
            "pending_updates": active.filter(
                next_hearing_date__lt=today, date_awaited=False
            ).count(),
            "date_awaited": active.filter(date_awaited=True).count(),
            "disposed": qs.filter(status="disposed").count(),
            "upcoming_week": charts["upcoming_week"],
            "high_priority": charts["high_priority"],
            "charts": {
                "by_status": charts["by_status"],
                "by_category": charts["by_category"],
                "by_stage": charts["by_stage"],
                "by_district": charts["by_district"],
                "by_court_level": charts["by_court_level"],
                "by_priority": charts["by_priority"],
                "hearings_calendar": charts["hearings_calendar"],
                "workload": charts.get("workload", []),
            },
        }
        if include_workload:
            data["workload"] = charts.get("workload", [])

        if request.user.role == UserRole.SUPER_ADMIN:
            firms = Firm.objects.annotate(
                user_count=Count("users", distinct=True),
                case_count=Count("cases", distinct=True),
            )
            data["platform"] = {
                "firms_total": firms.count(),
                "firms_active": firms.filter(status="active").count(),
                "firms_suspended": firms.filter(status="suspended").count(),
                "users_total": User.objects.exclude(role=UserRole.SUPER_ADMIN).count(),
                "cases_total": Case.objects.count(),
                "cases_active": Case.objects.filter(
                    status__in=["active", "reopened"]
                ).count(),
                "firms_by_status": [
                    {"name": "Active", "value": firms.filter(status="active").count()},
                    {
                        "name": "Suspended",
                        "value": firms.filter(status="suspended").count(),
                    },
                ],
                "top_firms": [
                    {
                        "name": f.name,
                        "value": f.case_count,
                        "users": f.user_count,
                        "status": f.status,
                    }
                    for f in firms.order_by("-case_count")[:8]
                ],
            }
        return Response(data)
