from django.conf import settings
from django.db import models

from apps.common.models import SoftDeleteModel, TimeStampedModel


class CaseStatus(models.TextChoices):
    ACTIVE = "active", "Active"
    DISPOSED = "disposed", "Disposed"
    REOPENED = "reopened", "Reopened"


class CasePriority(models.TextChoices):
    LOW = "low", "Low"
    NORMAL = "normal", "Normal"
    HIGH = "high", "High"
    URGENT = "urgent", "Urgent"


class PartySide(models.TextChoices):
    OUR = "our", "Our side"
    OPPOSITE = "opposite", "Opposite side"
    OTHER = "other", "Other"


class AdjournedBy(models.TextChoices):
    US = "us", "Us"
    OPPOSITE = "opposite", "Opposite party"
    COURT = "court", "Court"


class ServedStatus(models.TextChoices):
    SERVED = "served", "Served"
    UNSERVED = "unserved", "Unserved"
    PENDING = "pending", "Pending"


class MiscAppStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    ALLOWED = "allowed", "Allowed"
    DISMISSED = "dismissed", "Dismissed"
    WITHDRAWN = "withdrawn", "Withdrawn"


class Case(TimeStampedModel, SoftDeleteModel):
    firm = models.ForeignKey("tenancy.Firm", on_delete=models.CASCADE, related_name="cases")
    title = models.CharField(max_length=512)
    case_number = models.CharField(max_length=64, blank=True)
    year = models.PositiveIntegerField(null=True, blank=True)
    category = models.ForeignKey(
        "masterdata.CaseCategory", on_delete=models.PROTECT, related_name="cases"
    )
    case_type = models.ForeignKey(
        "masterdata.CaseType",
        on_delete=models.PROTECT,
        related_name="cases",
        null=True,
        blank=True,
    )
    province = models.ForeignKey(
        "masterdata.Province", on_delete=models.PROTECT, related_name="cases"
    )
    district = models.ForeignKey(
        "masterdata.District", on_delete=models.PROTECT, related_name="cases"
    )
    court_level = models.ForeignKey(
        "masterdata.CourtLevel", on_delete=models.PROTECT, related_name="cases"
    )
    court = models.ForeignKey("masterdata.Court", on_delete=models.PROTECT, related_name="cases")
    judge_bench = models.CharField(max_length=255, blank=True)
    court_room = models.CharField(max_length=64, blank=True)
    side_represented = models.CharField(max_length=64)
    client = models.ForeignKey(
        "clients.ClientAccount",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cases",
    )
    assigned_advocate = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="assigned_cases",
    )
    assigned_munshi = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="munshi_cases",
    )
    institution_date = models.DateField(null=True, blank=True)
    current_stage = models.ForeignKey(
        "masterdata.CaseStage", on_delete=models.PROTECT, related_name="cases"
    )
    next_hearing_date = models.DateField(null=True, blank=True)
    date_awaited = models.BooleanField(default=False)
    office_file_number = models.CharField(max_length=64, blank=True)
    parent_case = models.ForeignKey(
        "self", on_delete=models.SET_NULL, null=True, blank=True, related_name="child_cases"
    )
    connected_cases = models.ManyToManyField("self", blank=True, symmetrical=True)
    subject = models.TextField(blank=True)
    relief_claimed = models.TextField(blank=True)
    priority = models.CharField(
        max_length=16, choices=CasePriority.choices, default=CasePriority.NORMAL
    )
    status = models.CharField(max_length=16, choices=CaseStatus.choices, default=CaseStatus.ACTIVE)
    disposal_result = models.ForeignKey(
        "masterdata.DisposalResult",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cases",
    )
    disposal_date = models.DateField(null=True, blank=True)
    # Criminal fields
    fir_number = models.CharField(max_length=64, blank=True)
    fir_date = models.DateField(null=True, blank=True)
    police_station = models.CharField(max_length=128, blank=True)
    sections_of_law = models.CharField(max_length=512, blank=True)
    custody_or_bail = models.CharField(max_length=64, blank=True)
    # Day-before action reminders (reports / client replies)
    report_due_date = models.DateField(null=True, blank=True)
    report_note = models.CharField(max_length=255, blank=True)
    reply_due_date = models.DateField(null=True, blank=True)
    reply_note = models.CharField(max_length=255, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="created_cases",
    )

    class Meta:
        ordering = ["-updated_at"]
        indexes = [
            models.Index(fields=["firm", "next_hearing_date"]),
            models.Index(fields=["firm", "assigned_advocate"]),
            models.Index(fields=["firm", "status"]),
            models.Index(fields=["firm", "case_number", "year", "court"]),
            models.Index(fields=["firm", "date_awaited"]),
        ]

    def __str__(self) -> str:
        return self.title


class Party(TimeStampedModel):
    case = models.ForeignKey(Case, on_delete=models.CASCADE, related_name="parties")
    side = models.CharField(max_length=16, choices=PartySide.choices)
    name = models.CharField(max_length=255)
    role = models.CharField(max_length=64, blank=True)
    cnic_or_company = models.CharField(max_length=128, blank=True)
    phone = models.CharField(max_length=32, blank=True)
    address = models.TextField(blank=True)
    opposing_counsel = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["id"]
        verbose_name_plural = "parties"

    def __str__(self) -> str:
        return f"{self.name} ({self.side})"


class Hearing(TimeStampedModel):
    case = models.ForeignKey(Case, on_delete=models.CASCADE, related_name="hearings")
    hearing_date = models.DateField()
    stage = models.ForeignKey(
        "masterdata.CaseStage", on_delete=models.PROTECT, related_name="hearings", null=True, blank=True
    )
    proceedings = models.TextField(blank=True)
    outcome = models.ForeignKey(
        "masterdata.HearingOutcome",
        on_delete=models.PROTECT,
        related_name="hearings",
        null=True,
        blank=True,
    )
    adjourned_by = models.CharField(max_length=16, choices=AdjournedBy.choices, blank=True)
    filings_done = models.TextField(blank=True)
    cost_imposed = models.CharField(max_length=128, blank=True)
    next_date = models.DateField(null=True, blank=True)
    next_purpose = models.CharField(max_length=255, blank=True)
    task_before_next = models.TextField(blank=True)
    internal_note = models.TextField(blank=True)
    client_note = models.TextField(blank=True)
    date_change_reason = models.CharField(max_length=255, blank=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="recorded_hearings",
    )

    class Meta:
        ordering = ["-hearing_date", "-id"]
        indexes = [models.Index(fields=["case", "hearing_date"])]

    def save(self, *args, **kwargs):
        if self.pk:
            raise ValueError("Hearing history is append-only and cannot be updated.")
        return super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.case_id} @ {self.hearing_date}"


class ServiceMode(models.TextChoices):
    PERSONAL = "personal", "Personal service"
    REGISTERED_POST = "registered_post", "Registered post"
    COURIER = "courier", "Courier"
    AFFIXATION = "affixation", "Affixation"
    PUBLICATION = "publication", "Publication"
    OTHER = "other", "Other"


class Notice(TimeStampedModel):
    case = models.ForeignKey(Case, on_delete=models.CASCADE, related_name="notices")
    issued_to = models.CharField(max_length=255)
    issue_date = models.DateField()
    served_status = models.CharField(
        max_length=16, choices=ServedStatus.choices, default=ServedStatus.PENDING
    )
    service_mode = models.CharField(max_length=32, choices=ServiceMode.choices, blank=True)
    return_date = models.DateField(null=True, blank=True)
    acknowledgment_ref = models.CharField(max_length=128, blank=True)
    process_server = models.CharField(max_length=255, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-issue_date"]


class NoticeAttempt(TimeStampedModel):
    notice = models.ForeignKey(Notice, on_delete=models.CASCADE, related_name="attempts")
    attempt_date = models.DateField()
    mode = models.CharField(max_length=32, choices=ServiceMode.choices, blank=True)
    result = models.CharField(max_length=64, blank=True)
    notes = models.TextField(blank=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notice_attempts",
    )

    class Meta:
        ordering = ["-attempt_date", "-id"]


class MiscApplication(TimeStampedModel):
    case = models.ForeignKey(Case, on_delete=models.CASCADE, related_name="misc_applications")
    application_type = models.CharField(max_length=128)
    status = models.CharField(
        max_length=16, choices=MiscAppStatus.choices, default=MiscAppStatus.PENDING
    )
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]
