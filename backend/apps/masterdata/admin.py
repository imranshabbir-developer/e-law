from django.contrib import admin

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

admin.site.register(Province)
admin.site.register(District)
admin.site.register(CourtLevel)
admin.site.register(Court)
admin.site.register(CaseCategory)
admin.site.register(CaseType)
admin.site.register(CaseStage)
admin.site.register(HearingOutcome)
admin.site.register(DisposalResult)
