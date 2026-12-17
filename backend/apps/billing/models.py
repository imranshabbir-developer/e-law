from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class FeeType(models.TextChoices):
    PROFESSIONAL = "professional", "Professional fee"
    RETAINER = "retainer", "Retainer"
    APPEARANCE = "appearance", "Appearance / hearing"
    MISC = "misc", "Miscellaneous"


class AgreementStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    ACTIVE = "active", "Active"
    COMPLETED = "completed", "Completed"
    CANCELLED = "cancelled", "Cancelled"


class InvoiceStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    ISSUED = "issued", "Issued"
    PARTIAL = "partial", "Partially paid"
    PAID = "paid", "Paid"
    VOID = "void", "Void"


class PaymentMethod(models.TextChoices):
    CASH = "cash", "Cash"
    BANK = "bank", "Bank transfer"
    CHEQUE = "cheque", "Cheque"
    ONLINE = "online", "Online"
    OTHER = "other", "Other"


class ExpenseCategory(models.TextChoices):
    COURT_FEE = "court_fee", "Court fee"
    STAMP = "stamp", "Stamp / duty"
    TRAVEL = "travel", "Travel"
    PROCESS = "process", "Process / service"
    OTHER = "other", "Other"


class FeeAgreement(TimeStampedModel):
    firm = models.ForeignKey("tenancy.Firm", on_delete=models.CASCADE, related_name="fee_agreements")
    case = models.ForeignKey(
        "cases.Case", on_delete=models.CASCADE, related_name="fee_agreements", null=True, blank=True
    )
    client_account = models.ForeignKey(
        "clients.ClientAccount", on_delete=models.CASCADE, related_name="fee_agreements"
    )
    fee_type = models.CharField(max_length=32, choices=FeeType.choices, default=FeeType.PROFESSIONAL)
    title = models.CharField(max_length=255)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=8, default="PKR")
    installment_count = models.PositiveSmallIntegerField(default=1)
    status = models.CharField(
        max_length=16, choices=AgreementStatus.choices, default=AgreementStatus.ACTIVE
    )
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="fee_agreements"
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["firm", "status"])]

    def __str__(self) -> str:
        return f"{self.title} ({self.total_amount} {self.currency})"


class Invoice(TimeStampedModel):
    firm = models.ForeignKey("tenancy.Firm", on_delete=models.CASCADE, related_name="invoices")
    fee_agreement = models.ForeignKey(
        FeeAgreement, on_delete=models.SET_NULL, null=True, blank=True, related_name="invoices"
    )
    case = models.ForeignKey(
        "cases.Case", on_delete=models.SET_NULL, null=True, blank=True, related_name="invoices"
    )
    client_account = models.ForeignKey(
        "clients.ClientAccount", on_delete=models.CASCADE, related_name="invoices"
    )
    number = models.CharField(max_length=64)
    issue_date = models.DateField()
    due_date = models.DateField(null=True, blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=16, choices=InvoiceStatus.choices, default=InvoiceStatus.ISSUED)
    description = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="invoices"
    )

    class Meta:
        ordering = ["-issue_date", "-id"]
        unique_together = [("firm", "number")]
        indexes = [models.Index(fields=["firm", "status"])]

    @property
    def total(self):
        return self.amount + self.tax_amount

    def __str__(self) -> str:
        return self.number


class Payment(TimeStampedModel):
    firm = models.ForeignKey("tenancy.Firm", on_delete=models.CASCADE, related_name="payments")
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name="payments")
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    paid_on = models.DateField()
    method = models.CharField(max_length=16, choices=PaymentMethod.choices, default=PaymentMethod.CASH)
    reference = models.CharField(max_length=128, blank=True)
    notes = models.TextField(blank=True)
    received_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="payments_received"
    )

    class Meta:
        ordering = ["-paid_on", "-id"]

    def __str__(self) -> str:
        return f"{self.amount} on {self.paid_on}"


class Expense(TimeStampedModel):
    firm = models.ForeignKey("tenancy.Firm", on_delete=models.CASCADE, related_name="expenses")
    case = models.ForeignKey(
        "cases.Case", on_delete=models.CASCADE, related_name="expenses", null=True, blank=True
    )
    category = models.CharField(
        max_length=32, choices=ExpenseCategory.choices, default=ExpenseCategory.OTHER
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    spent_on = models.DateField()
    description = models.CharField(max_length=255, blank=True)
    reimbursable = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="expenses"
    )

    class Meta:
        ordering = ["-spent_on", "-id"]
        indexes = [models.Index(fields=["firm", "spent_on"])]
