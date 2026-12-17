from django.urls import path

from .views import (
    DiaryDisposedView,
    DiaryNoNextDateView,
    DiaryPendingUpdateView,
    DiaryRangeView,
    DiaryTodayView,
    DiaryTomorrowView,
    DiaryUpcomingView,
)

urlpatterns = [
    path("today/", DiaryTodayView.as_view(), name="diary-today"),
    path("tomorrow/", DiaryTomorrowView.as_view(), name="diary-tomorrow"),
    path("range/", DiaryRangeView.as_view(), name="diary-range"),
    path("upcoming/", DiaryUpcomingView.as_view(), name="diary-upcoming"),
    path("pending-update/", DiaryPendingUpdateView.as_view(), name="diary-pending"),
    path("no-next-date/", DiaryNoNextDateView.as_view(), name="diary-no-date"),
    path("disposed/", DiaryDisposedView.as_view(), name="diary-disposed"),
]
