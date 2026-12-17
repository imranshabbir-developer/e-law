"""Dashboard module permissions used for role defaults and super-admin grants."""

from apps.accounts.models import UserRole

PERMISSION_CATALOG = [
    {"code": "dashboard", "label": "Dashboard", "group": "Core"},
    {"code": "diary", "label": "Court diary", "group": "Core"},
    {"code": "cases", "label": "Cases (view)", "group": "Core"},
    {"code": "cases_create", "label": "Register / edit cases", "group": "Core"},
    {"code": "intake", "label": "Matter intake", "group": "Firm"},
    {"code": "clients", "label": "Clients", "group": "Firm"},
    {"code": "documents", "label": "Document vault", "group": "Firm"},
    {"code": "tasks", "label": "Tasks", "group": "Firm"},
    {"code": "billing", "label": "Fees & billing (admin)", "group": "Firm"},
    {"code": "ops", "label": "Ops / junior KPIs", "group": "Firm"},
    {"code": "staff", "label": "Staff / users", "group": "Firm"},
    {"code": "reports", "label": "Reports & exports", "group": "Firm"},
    {"code": "audit", "label": "Audit log", "group": "Firm"},
    {"code": "notifications", "label": "Notifications", "group": "Core"},
    {"code": "firms", "label": "Firms (platform)", "group": "Platform"},
    {"code": "master", "label": "Master data (platform)", "group": "Platform"},
    {"code": "portal", "label": "Client portal", "group": "Client"},
]

ROLE_DEFAULT_PERMISSIONS = {
    UserRole.SUPER_ADMIN: [p["code"] for p in PERMISSION_CATALOG if p["code"] != "portal"],
    UserRole.FIRM_ADMIN: [
        "dashboard",
        "diary",
        "cases",
        "cases_create",
        "intake",
        "clients",
        "documents",
        "tasks",
        "billing",
        "ops",
        "staff",
        "reports",
        "audit",
        "notifications",
    ],
    UserRole.JUNIOR: [
        "dashboard",
        "diary",
        "cases",
        "cases_create",
        "intake",
        "documents",
        "tasks",
        "notifications",
    ],
    UserRole.MUNSHI: [
        "dashboard",
        "diary",
        "cases",
        "cases_create",
        "intake",
        "documents",
        "tasks",
        "notifications",
    ],
    UserRole.CLIENT: ["dashboard", "portal", "notifications"],
}


def default_permissions_for_role(role: str) -> list[str]:
    return list(ROLE_DEFAULT_PERMISSIONS.get(role, ["dashboard"]))


def apply_default_permissions(user, *, force: bool = False) -> list[str]:
    """Copy role defaults onto the user. force=True overwrites custom grants."""
    codes = default_permissions_for_role(user.role)
    if force or not user.permission_codes:
        user.permission_codes = codes
        user.save(update_fields=["permission_codes", "updated_at"])
    return list(user.permission_codes or codes)


def effective_permissions(user) -> list[str]:
    if getattr(user, "role", None) == UserRole.SUPER_ADMIN:
        # Super admin always retains platform access; still honour stored list if set
        stored = list(user.permission_codes or [])
        return stored or default_permissions_for_role(UserRole.SUPER_ADMIN)
    stored = list(user.permission_codes or [])
    if stored:
        return stored
    return default_permissions_for_role(user.role)


def user_has_permission(user, code: str) -> bool:
    if not user or not getattr(user, "is_authenticated", False):
        return False
    if user.role == UserRole.SUPER_ADMIN:
        return True
    return code in effective_permissions(user)
