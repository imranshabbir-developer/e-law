from django.urls import path

from .views import (
    ClientAccountDetailView,
    ClientAccountListCreateView,
    ClientCaseDetailView,
    ClientCaseListView,
    ClientPortalDashboardView,
    ClientUserDetailView,
    ClientUserListCreateView,
)

urlpatterns = [
    path("accounts/", ClientAccountListCreateView.as_view(), name="client-accounts"),
    path("accounts/<int:pk>/", ClientAccountDetailView.as_view(), name="client-account-detail"),
    path("users/", ClientUserListCreateView.as_view(), name="client-users"),
    path("users/<int:pk>/", ClientUserDetailView.as_view(), name="client-user-detail"),
    path("portal/dashboard/", ClientPortalDashboardView.as_view(), name="client-dashboard"),
    path("portal/cases/", ClientCaseListView.as_view(), name="client-cases"),
    path("portal/cases/<int:pk>/", ClientCaseDetailView.as_view(), name="client-case-detail"),
]
