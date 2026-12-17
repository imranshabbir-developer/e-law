from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class DocumentVisibility(models.TextChoices):
    FIRM = "firm", "Firm staff only"
    CLIENT = "client", "Shared with client"
    INTERNAL = "internal", "Internal (advocates/admin)"


class Document(TimeStampedModel):
    firm = models.ForeignKey("tenancy.Firm", on_delete=models.CASCADE, related_name="documents")
    case = models.ForeignKey(
        "cases.Case", on_delete=models.CASCADE, null=True, blank=True, related_name="documents"
    )
    client_account = models.ForeignKey(
        "clients.ClientAccount",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="documents",
    )
    title = models.CharField(max_length=255)
    category = models.CharField(max_length=64, blank=True)
    file = models.FileField(upload_to="firm_docs/%Y/%m/")
    visibility = models.CharField(
        max_length=16, choices=DocumentVisibility.choices, default=DocumentVisibility.FIRM
    )
    notes = models.TextField(blank=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="uploaded_docs"
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["firm", "case"])]

    def __str__(self) -> str:
        return self.title
