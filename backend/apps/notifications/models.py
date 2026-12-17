from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class NotificationKind(models.TextChoices):
    HEARING_REMINDER = "hearing_reminder", "Hearing reminder"
    SYSTEM = "system", "System"
    CASE_UPDATE = "case_update", "Case update"


class Notification(TimeStampedModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications"
    )
    title = models.CharField(max_length=255)
    body = models.TextField(blank=True)
    link = models.CharField(max_length=512, blank=True)
    kind = models.CharField(
        max_length=32, choices=NotificationKind.choices, default=NotificationKind.SYSTEM
    )
    read_at = models.DateTimeField(null=True, blank=True)
    meta = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "read_at"])]

    def __str__(self) -> str:
        return self.title
