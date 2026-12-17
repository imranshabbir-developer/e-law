from django.urls import path

from .views import FirmAdminCreateView, FirmDetailView, FirmListCreateView, FirmSuspendView

urlpatterns = [
    path("firms/", FirmListCreateView.as_view(), name="firm-list"),
    path("firms/<int:pk>/", FirmDetailView.as_view(), name="firm-detail"),
    path("firms/<int:pk>/status/", FirmSuspendView.as_view(), name="firm-status"),
    path("firm-admins/", FirmAdminCreateView.as_view(), name="firm-admin-create"),
]
