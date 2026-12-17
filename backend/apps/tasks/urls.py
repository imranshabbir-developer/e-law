from django.urls import path

from .views import JuniorKpiView, TaskDetailView, TaskListCreateView

urlpatterns = [
    path("", TaskListCreateView.as_view(), name="tasks"),
    path("kpis/juniors/", JuniorKpiView.as_view(), name="junior-kpis"),
    path("<int:pk>/", TaskDetailView.as_view(), name="task-detail"),
]
