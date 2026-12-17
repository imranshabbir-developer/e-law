from django.db.models import Count, Q
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User, UserRole
from apps.cases.models import Case, CaseStatus, Hearing
from apps.common.permissions import IsFirmStaff
from apps.common.tenancy import firm_queryset

from .models import FirmTask
from .serializers import FirmTaskSerializer


class TaskListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = FirmTaskSerializer
    filterset_fields = ["status", "priority", "assignee", "case"]
    search_fields = ["title", "description"]

    def get_queryset(self):
        qs = firm_queryset(
            FirmTask.objects.select_related("case", "assignee", "created_by"),
            self.request.user,
        )
        user = self.request.user
        if user.role in {UserRole.JUNIOR, UserRole.MUNSHI}:
            qs = qs.filter(Q(assignee=user) | Q(created_by=user))
        return qs

    def perform_create(self, serializer):
        serializer.save(firm=self.request.user.firm, created_by=self.request.user)


class TaskDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = FirmTaskSerializer

    def get_queryset(self):
        return firm_queryset(FirmTask.objects.select_related("case", "assignee"), self.request.user)


class JuniorKpiView(APIView):
    permission_classes = [IsFirmStaff]

    def get(self, request):
        user = request.user
        if user.role not in {UserRole.FIRM_ADMIN, UserRole.SUPER_ADMIN}:
            return Response({"detail": "Firm admin only."}, status=403)
        firm_id = user.firm_id
        juniors = User.objects.filter(firm_id=firm_id, role=UserRole.JUNIOR, is_active=True)
        rows = []
        for j in juniors:
            active = Case.objects.filter(
                firm_id=firm_id,
                assigned_advocate=j,
                status__in=[CaseStatus.ACTIVE, CaseStatus.REOPENED],
            ).count()
            hearings = Hearing.objects.filter(case__assigned_advocate=j, case__firm_id=firm_id).count()
            open_tasks = FirmTask.objects.filter(
                firm_id=firm_id, assignee=j, status__in=["todo", "doing"]
            ).count()
            done_tasks = FirmTask.objects.filter(firm_id=firm_id, assignee=j, status="done").count()
            rows.append(
                {
                    "user_id": j.id,
                    "name": j.get_full_name() or j.username,
                    "active_cases": active,
                    "hearings_recorded": hearings,
                    "open_tasks": open_tasks,
                    "done_tasks": done_tasks,
                }
            )
        return Response({"juniors": rows})
