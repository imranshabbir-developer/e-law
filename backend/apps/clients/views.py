from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import UserRole
from apps.cases.models import Case
from apps.cases.serializers import CaseDetailSerializer, CaseListSerializer
from apps.cases.services import scope_cases_for_user
from apps.common.permissions import IsClientUser, IsFirmAdmin
from apps.common.tenancy import firm_queryset

from .models import ClientAccount, ClientCaseAccess, ClientUser
from .serializers import (
    ClientAccountSerializer,
    ClientUserCreateSerializer,
    ClientUserSerializer,
)


class ClientAccountListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsFirmAdmin]
    serializer_class = ClientAccountSerializer
    search_fields = ["name", "phone", "cnic_or_ntn"]
    filterset_fields = ["account_type", "is_active"]

    def get_queryset(self):
        return firm_queryset(ClientAccount.objects.all(), self.request.user)

    def perform_create(self, serializer):
        serializer.save(firm=self.request.user.firm)


class ClientAccountDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsFirmAdmin]
    serializer_class = ClientAccountSerializer

    def get_queryset(self):
        return firm_queryset(ClientAccount.objects.all(), self.request.user)


class ClientUserListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsFirmAdmin]

    def get_queryset(self):
        return ClientUser.objects.filter(
            client_account__firm=self.request.user.firm
        ).select_related("user", "client_account")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ClientUserCreateSerializer
        return ClientUserSerializer

    def create(self, request, *args, **kwargs):
        serializer = ClientUserCreateSerializer(
            data=request.data, context={"firm": request.user.firm}
        )
        serializer.is_valid(raise_exception=True)
        client_user = serializer.save()
        return Response(ClientUserSerializer(client_user).data, status=status.HTTP_201_CREATED)


class ClientUserDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsFirmAdmin]
    serializer_class = ClientUserSerializer

    def get_queryset(self):
        return ClientUser.objects.filter(client_account__firm=self.request.user.firm)

    def patch(self, request, *args, **kwargs):
        obj = self.get_object()
        if "is_active" in request.data:
            obj.is_active = request.data["is_active"]
            obj.user.is_active = request.data["is_active"]
            obj.user.save(update_fields=["is_active", "updated_at"])
            obj.save(update_fields=["is_active", "updated_at"])
        if "access_scope" in request.data:
            obj.access_scope = request.data["access_scope"]
            obj.save(update_fields=["access_scope", "updated_at"])
        if "case_ids" in request.data:
            obj.case_access.all().delete()
            for case_id in request.data["case_ids"]:
                ClientCaseAccess.objects.create(client_user=obj, case_id=case_id)
        return Response(ClientUserSerializer(obj).data)


class ClientPortalDashboardView(APIView):
    permission_classes = [IsClientUser]

    def get(self, request):
        from django.utils import timezone

        from apps.cases.services import build_dashboard_analytics

        qs = scope_cases_for_user(Case.objects.all(), request.user)
        today = timezone.localdate()
        charts = build_dashboard_analytics(qs, today=today)
        return Response(
            {
                "total": qs.count(),
                "active": qs.filter(status__in=["active", "reopened"]).count(),
                "disposed": qs.filter(status="disposed").count(),
                "hearings_this_week": charts["upcoming_week"],
                "date_awaited": qs.filter(
                    status__in=["active", "reopened"], date_awaited=True
                ).count(),
                "charts": {
                    "by_status": charts["by_status"],
                    "by_stage": charts["by_stage"],
                    "by_court_level": charts["by_court_level"],
                    "hearings_calendar": charts["hearings_calendar"],
                },
                "recently_updated": CaseListSerializer(
                    qs.order_by("-updated_at")[:8], many=True
                ).data,
            }
        )


class ClientCaseListView(generics.ListAPIView):
    permission_classes = [IsClientUser]
    serializer_class = CaseListSerializer
    search_fields = ["title", "case_number", "office_file_number"]
    filterset_fields = ["status", "court", "district", "current_stage"]

    def get_queryset(self):
        return scope_cases_for_user(
            Case.objects.select_related(
                "category", "court", "district", "current_stage", "assigned_advocate", "client"
            ),
            self.request.user,
        )


class ClientCaseDetailView(generics.RetrieveAPIView):
    permission_classes = [IsClientUser]
    serializer_class = CaseDetailSerializer

    def get_queryset(self):
        return scope_cases_for_user(
            Case.objects.select_related(
                "category",
                "court",
                "district",
                "province",
                "court_level",
                "current_stage",
                "assigned_advocate",
                "client",
                "disposal_result",
            ).prefetch_related("parties", "hearings", "notices", "misc_applications"),
            self.request.user,
        )
