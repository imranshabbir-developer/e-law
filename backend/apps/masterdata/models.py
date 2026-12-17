from django.db import models

from apps.common.models import TimeStampedModel


class Province(TimeStampedModel):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=16, unique=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class District(TimeStampedModel):
    province = models.ForeignKey(Province, on_delete=models.CASCADE, related_name="districts")
    name = models.CharField(max_length=100)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        unique_together = [("province", "name")]

    def __str__(self) -> str:
        return f"{self.name}, {self.province.name}"


class CourtLevel(TimeStampedModel):
    name = models.CharField(max_length=150, unique=True)
    code = models.CharField(max_length=64, unique=True)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort_order", "name"]

    def __str__(self) -> str:
        return self.name


class Court(TimeStampedModel):
    name = models.CharField(max_length=255)
    court_level = models.ForeignKey(CourtLevel, on_delete=models.PROTECT, related_name="courts")
    province = models.ForeignKey(Province, on_delete=models.PROTECT, related_name="courts")
    district = models.ForeignKey(
        District, on_delete=models.PROTECT, related_name="courts", null=True, blank=True
    )
    city = models.CharField(max_length=100, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        indexes = [models.Index(fields=["province", "court_level"])]

    def __str__(self) -> str:
        return self.name


class CaseCategory(TimeStampedModel):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=64, unique=True)
    is_criminal = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "case categories"

    def __str__(self) -> str:
        return self.name


class CaseType(TimeStampedModel):
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=64, unique=True)
    category = models.ForeignKey(
        CaseCategory, on_delete=models.CASCADE, related_name="case_types", null=True, blank=True
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class CaseStage(TimeStampedModel):
    category = models.ForeignKey(CaseCategory, on_delete=models.CASCADE, related_name="stages")
    name = models.CharField(max_length=150)
    code = models.CharField(max_length=64)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["category", "sort_order"]
        unique_together = [("category", "code")]

    def __str__(self) -> str:
        return f"{self.category.code}: {self.name}"


class HearingOutcome(TimeStampedModel):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=64, unique=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class DisposalResult(TimeStampedModel):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=64, unique=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name
