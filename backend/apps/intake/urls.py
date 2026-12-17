from django.urls import path

from .views import (
    IntakeConflictCheckView,
    IntakeConvertView,
    IntakeDetailView,
    IntakeListCreateView,
)

urlpatterns = [
    path("", IntakeListCreateView.as_view(), name="intake-list"),
    path("<int:pk>/", IntakeDetailView.as_view(), name="intake-detail"),
    path("<int:pk>/conflict-check/", IntakeConflictCheckView.as_view(), name="intake-conflict"),
    path("<int:pk>/convert/", IntakeConvertView.as_view(), name="intake-convert"),
]
