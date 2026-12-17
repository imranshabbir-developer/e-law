from django.db.models import Count
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.serializers import UserSerializer
from apps.common.permissions import IsSuperAdmin
from apps.tenancy.models import Firm, FirmStatus

from .serializers import FirmAdminCreateSerializer, FirmSerializer


class FirmListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsSuperAdmin]
    serializer_class = FirmSerializer
    search_fields = ["name", "slug"]
    filterset_fields = ["status", "subscription_status", "plan"]

    def get_queryset(self):
        return Firm.objects.annotate(
            user_count=Count("users", distinct=True),
            case_count=Count("cases", distinct=True),
        ).order_by("name")


class FirmDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsSuperAdmin]
    serializer_class = FirmSerializer
    queryset = Firm.objects.all()


class FirmSuspendView(APIView):
    permission_classes = [IsSuperAdmin]

    def post(self, request, pk):
        firm = generics.get_object_or_404(Firm, pk=pk)
        action = request.data.get("action", "suspend")
        firm.status = FirmStatus.SUSPENDED if action == "suspend" else FirmStatus.ACTIVE
        firm.save(update_fields=["status", "updated_at"])
        return Response(FirmSerializer(firm).data)


class FirmAdminCreateView(APIView):
    permission_classes = [IsSuperAdmin]

    def post(self, request):
        serializer = FirmAdminCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
