from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class TaskStatus(models.TextChoices):
    TODO = "todo", "To do"
    DOING = "doing", "In progress"
    DONE = "done", "Done"
    CANCELLED = "cancelled", "Cancelled"


class TaskPriority(models.TextChoices):
    LOW = "low", "Low"
    NORMAL = "normal", "Normal"
    HIGH = "high", "High"
    URGENT = "urgent", "Urgent"


class FirmTask(TimeStampedModel):
    firm = models.ForeignKey("tenancy.Firm", on_delete=models.CASCADE, related_name="tasks")
    case = models.ForeignKey(
        "cases.Case", on_delete=models.CASCADE, null=True, blank=True, related_name="tasks"
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    status = models.CharField(max_length=16, choices=TaskStatus.choices, default=TaskStatus.TODO)
    priority = models.CharField(
        max_length=16, choices=TaskPriority.choices, default=TaskPriority.NORMAL
    )
    due_date = models.DateField(null=True, blank=True)
    assignee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_tasks",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="created_tasks",
    )

    class Meta:
        ordering = ["status", "due_date", "-priority"]
        indexes = [
            models.Index(fields=["firm", "status"]),
            models.Index(fields=["firm", "assignee"]),
        ]

    def __str__(self) -> str:
        return self.title
