from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    CaseCategoryViewSet,
    CaseStageViewSet,
    CaseTypeViewSet,
    CourtLevelViewSet,
    CourtViewSet,
    DisposalResultViewSet,
    DistrictViewSet,
    HearingOutcomeViewSet,
    ProvinceViewSet,
)

router = DefaultRouter()
router.register("provinces", ProvinceViewSet)
router.register("districts", DistrictViewSet)
router.register("court-levels", CourtLevelViewSet)
router.register("courts", CourtViewSet)
router.register("categories", CaseCategoryViewSet)
router.register("case-types", CaseTypeViewSet)
router.register("stages", CaseStageViewSet)
router.register("hearing-outcomes", HearingOutcomeViewSet)
router.register("disposal-results", DisposalResultViewSet)

urlpatterns = [path("", include(router.urls))]
