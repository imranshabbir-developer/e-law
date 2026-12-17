from django.urls import path

from .views import (
    CaseDetailView,
    CaseListCreateView,
    CaseSoftDeleteView,
    DashboardStatsView,
    DisposeCaseView,
    GlobalSearchView,
    HearingCreateView,
    MiscAppDetailView,
    MiscAppListCreateView,
    NoticeAttemptListCreateView,
    NoticeDetailView,
    NoticeListCreateView,
    ReopenCaseView,
)

urlpatterns = [
    path("", CaseListCreateView.as_view(), name="case-list"),
    path("dashboard/", DashboardStatsView.as_view(), name="case-dashboard"),
    path("search/", GlobalSearchView.as_view(), name="case-search"),
    path("<int:pk>/", CaseDetailView.as_view(), name="case-detail"),
    path("<int:pk>/delete/", CaseSoftDeleteView.as_view(), name="case-delete"),
    path("<int:pk>/hearings/", HearingCreateView.as_view(), name="case-hearing"),
    path("<int:pk>/notices/", NoticeListCreateView.as_view(), name="case-notices"),
    path("notices/<int:pk>/", NoticeDetailView.as_view(), name="notice-detail"),
    path(
        "notices/<int:notice_id>/attempts/",
        NoticeAttemptListCreateView.as_view(),
        name="notice-attempts",
    ),
    path("<int:pk>/misc-applications/", MiscAppListCreateView.as_view(), name="case-misc"),
    path("misc-applications/<int:pk>/", MiscAppDetailView.as_view(), name="misc-detail"),
    path("<int:pk>/dispose/", DisposeCaseView.as_view(), name="case-dispose"),
    path("<int:pk>/reopen/", ReopenCaseView.as_view(), name="case-reopen"),
]
