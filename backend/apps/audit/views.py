from rest_framework import generics

from apps.accounts.models import UserRole
from apps.common.permissions import IsFirmAdmin

from .models import AuditLog
from .serializers import AuditLogSerializer


class AuditLogListView(generics.ListAPIView):
    permission_classes = [IsFirmAdmin]
    serializer_class = AuditLogSerializer
    filterset_fields = ["action", "model_name"]
    search_fields = ["object_id", "action", "model_name"]

    def get_queryset(self):
        user = self.request.user
        if user.role == UserRole.SUPER_ADMIN:
            return AuditLog.objects.select_related("actor", "firm").all()
        return AuditLog.objects.filter(firm=user.firm).select_related("actor")
