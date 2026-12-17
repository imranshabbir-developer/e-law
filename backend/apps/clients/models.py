from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class ClientAccountType(models.TextChoices):
    INDIVIDUAL = "individual", "Individual"
    COMPANY = "company", "Company"


class AccessScope(models.TextChoices):
    ALL = "all", "All cases"
    SELECTED = "selected", "Selected cases"


class ClientAccount(TimeStampedModel):
    firm = models.ForeignKey("tenancy.Firm", on_delete=models.CASCADE, related_name="client_accounts")
    account_type = models.CharField(
        max_length=20, choices=ClientAccountType.choices, default=ClientAccountType.INDIVIDUAL
    )
    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=32, blank=True)
    address = models.TextField(blank=True)
    cnic_or_ntn = models.CharField(max_length=64, blank=True)
    notes = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        indexes = [models.Index(fields=["firm", "name"])]

    def __str__(self) -> str:
        return self.name


class ClientUser(TimeStampedModel):
    client_account = models.ForeignKey(
        ClientAccount, on_delete=models.CASCADE, related_name="client_users"
    )
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="client_profile"
    )
    access_scope = models.CharField(max_length=20, choices=AccessScope.choices, default=AccessScope.ALL)
    is_active = models.BooleanField(default=True)

    class Meta:
        indexes = [models.Index(fields=["client_account", "is_active"])]

    def __str__(self) -> str:
        return f"{self.user.username} → {self.client_account.name}"


class ClientCaseAccess(TimeStampedModel):
    client_user = models.ForeignKey(
        ClientUser, on_delete=models.CASCADE, related_name="case_access"
    )
    case = models.ForeignKey("cases.Case", on_delete=models.CASCADE, related_name="client_access")

    class Meta:
        unique_together = [("client_user", "case")]
