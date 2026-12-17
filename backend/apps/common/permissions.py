from rest_framework.permissions import BasePermission

from apps.accounts.models import UserRole


class IsSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == UserRole.SUPER_ADMIN)


class IsFirmAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in {UserRole.SUPER_ADMIN, UserRole.FIRM_ADMIN}
        )


class IsFirmStaff(BasePermission):
    """Firm admin, junior, or munshi (not client, not necessarily super admin)."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.role == UserRole.SUPER_ADMIN:
            return True
        return request.user.role in {
            UserRole.FIRM_ADMIN,
            UserRole.JUNIOR,
            UserRole.MUNSHI,
        } and request.user.firm_id is not None


class IsClientUser(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == UserRole.CLIENT)


class DenyClient(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role != UserRole.CLIENT
        )
