from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.common.permissions import IsSuperAdmin

from .models import (
    CaseCategory,
    CaseStage,
    CaseType,
    Court,
    CourtLevel,
    DisposalResult,
    District,
    HearingOutcome,
    Province,
)
from .serializers import (
    CaseCategorySerializer,
    CaseStageSerializer,
    CaseTypeSerializer,
    CourtLevelSerializer,
    CourtSerializer,
    DisposalResultSerializer,
    DistrictSerializer,
    HearingOutcomeSerializer,
    ProvinceSerializer,
)


class ReadWriteMasterViewSet(viewsets.ModelViewSet):
    """Authenticated read; Super Admin write."""

    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [IsSuperAdmin()]
        return [IsAuthenticated()]


class ProvinceViewSet(ReadWriteMasterViewSet):
    queryset = Province.objects.all()
    serializer_class = ProvinceSerializer
    filterset_fields = ["is_active", "code"]
    search_fields = ["name", "code"]


class DistrictViewSet(ReadWriteMasterViewSet):
    queryset = District.objects.select_related("province").all()
    serializer_class = DistrictSerializer
    filterset_fields = ["province", "is_active"]
    search_fields = ["name"]


class CourtLevelViewSet(ReadWriteMasterViewSet):
    queryset = CourtLevel.objects.all()
    serializer_class = CourtLevelSerializer
    filterset_fields = ["is_active"]
    search_fields = ["name", "code"]


class CourtViewSet(ReadWriteMasterViewSet):
    queryset = Court.objects.select_related("court_level", "province", "district").all()
    serializer_class = CourtSerializer
    filterset_fields = ["province", "district", "court_level", "is_active"]
    search_fields = ["name", "city"]


class CaseCategoryViewSet(ReadWriteMasterViewSet):
    queryset = CaseCategory.objects.all()
    serializer_class = CaseCategorySerializer
    filterset_fields = ["is_active", "is_criminal"]
    search_fields = ["name", "code"]


class CaseTypeViewSet(ReadWriteMasterViewSet):
    queryset = CaseType.objects.select_related("category").all()
    serializer_class = CaseTypeSerializer
    filterset_fields = ["category", "is_active"]
    search_fields = ["name", "code"]


class CaseStageViewSet(ReadWriteMasterViewSet):
    queryset = CaseStage.objects.select_related("category").all()
    serializer_class = CaseStageSerializer
    filterset_fields = ["category", "is_active"]
    search_fields = ["name", "code"]
    ordering_fields = ["sort_order", "name"]


class HearingOutcomeViewSet(ReadWriteMasterViewSet):
    queryset = HearingOutcome.objects.all()
    serializer_class = HearingOutcomeSerializer
    filterset_fields = ["is_active"]


class DisposalResultViewSet(ReadWriteMasterViewSet):
    queryset = DisposalResult.objects.all()
    serializer_class = DisposalResultSerializer
    filterset_fields = ["is_active"]
