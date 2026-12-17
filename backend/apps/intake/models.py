from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class IntakeStatus(models.TextChoices):
    NEW = "new", "New enquiry"
    CONSULTING = "consulting", "Consultation"
    CONFLICT_CHECK = "conflict_check", "Conflict check"
    ENGAGED = "engaged", "Engaged"
    DECLINED = "declined", "Declined"
    CONVERTED = "converted", "Converted to case"


class ConflictResult(models.TextChoices):
    CLEAR = "clear", "Clear"
    POSSIBLE = "possible", "Possible conflict"
    BLOCKED = "blocked", "Blocked"


class MatterIntake(TimeStampedModel):
    """First visit / engagement before a formal Case is registered."""

    firm = models.ForeignKey("tenancy.Firm", on_delete=models.CASCADE, related_name="intakes")
    client_account = models.ForeignKey(
        "clients.ClientAccount",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="intakes",
    )
    prospective_name = models.CharField(max_length=255)
    phone = models.CharField(max_length=32, blank=True)
    email = models.EmailField(blank=True)
    cnic_or_ntn = models.CharField(max_length=64, blank=True)
    opposing_party = models.CharField(max_length=255, blank=True)
    matter_summary = models.TextField(blank=True)
    consultation_notes = models.TextField(blank=True)
    category = models.ForeignKey(
        "masterdata.CaseCategory",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="intakes",
    )
    status = models.CharField(
        max_length=32, choices=IntakeStatus.choices, default=IntakeStatus.NEW
    )
    conflict_result = models.CharField(
        max_length=16, choices=ConflictResult.choices, default=ConflictResult.CLEAR
    )
    conflict_notes = models.TextField(blank=True)
    assigned_advocate = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="intakes",
    )
    engagement_date = models.DateField(null=True, blank=True)
    expected_fee = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    converted_case = models.ForeignKey(
        "cases.Case",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="source_intake",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="created_intakes",
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["firm", "status"]),
            models.Index(fields=["firm", "prospective_name"]),
        ]

    def __str__(self) -> str:
        return f"{self.prospective_name} ({self.status})"
