from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models

from apps.common.models import TimeStampedModel


class UserRole(models.TextChoices):
    SUPER_ADMIN = "super_admin", "Super Admin"
    FIRM_ADMIN = "firm_admin", "Firm Admin"
    JUNIOR = "junior", "Junior Advocate"
    MUNSHI = "munshi", "Munshi / Clerk"
    CLIENT = "client", "Client User"


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, username, email, password, **extra_fields):
        if not username:
            raise ValueError("Username is required")
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(username=username, email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, username, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(username, email, password, **extra_fields)

    def create_superuser(self, username, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", UserRole.SUPER_ADMIN)
        extra_fields.setdefault("firm", None)
        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")
        return self._create_user(username, email, password, **extra_fields)


class User(AbstractUser, TimeStampedModel):
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=32, choices=UserRole.choices, default=UserRole.JUNIOR)
    firm = models.ForeignKey(
        "tenancy.Firm",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="users",
    )
    phone = models.CharField(max_length=32, blank=True)
    must_change_password = models.BooleanField(default=False)
    email_verified = models.BooleanField(default=False)
    # Explicit module grants. Empty list means "use role defaults" until first assign.
    permission_codes = models.JSONField(default=list, blank=True)

    objects = UserManager()

    REQUIRED_FIELDS = ["email"]

    class Meta:
        indexes = [
            models.Index(fields=["firm", "role"]),
            models.Index(fields=["email"]),
        ]

    def __str__(self) -> str:
        return f"{self.username} ({self.role})"

    @property
    def is_platform_admin(self) -> bool:
        return self.role == UserRole.SUPER_ADMIN

    @property
    def is_firm_admin(self) -> bool:
        return self.role == UserRole.FIRM_ADMIN

    @property
    def is_staff_advocate(self) -> bool:
        return self.role in {UserRole.FIRM_ADMIN, UserRole.JUNIOR, UserRole.MUNSHI}

    def has_app_permission(self, code: str) -> bool:
        from apps.accounts.permissions_catalog import user_has_permission

        return user_has_permission(self, code)
