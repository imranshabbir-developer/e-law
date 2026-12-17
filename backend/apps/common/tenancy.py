from apps.accounts.models import UserRole


def get_user_firm_id(user):
    if not user or not user.is_authenticated:
        return None
    if user.role == UserRole.SUPER_ADMIN:
        return None
    return user.firm_id


def firm_queryset(qs, user, firm_field: str = "firm_id"):
    """Scope queryset to the user's firm. Super admin sees all unless firm query param used elsewhere."""
    if not user or not user.is_authenticated:
        return qs.none()
    if user.role == UserRole.SUPER_ADMIN:
        return qs
    if not user.firm_id:
        return qs.none()
    return qs.filter(**{firm_field: user.firm_id})
