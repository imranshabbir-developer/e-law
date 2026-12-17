from django.urls import path

from .views import (
    ChangePasswordView,
    CsrfCookieView,
    LoginView,
    LogoutView,
    MeView,
    PermissionCatalogView,
    RefreshView,
    SignupView,
    StaffDetailView,
    StaffListCreateView,
    UserPermissionsView,
)

urlpatterns = [
    path("csrf/", CsrfCookieView.as_view(), name="csrf"),
    path("signup/", SignupView.as_view(), name="signup"),
    path("login/", LoginView.as_view(), name="login"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("refresh/", RefreshView.as_view(), name="refresh"),
    path("me/", MeView.as_view(), name="me"),
    path("change-password/", ChangePasswordView.as_view(), name="change-password"),
    path("permissions/", PermissionCatalogView.as_view(), name="permission-catalog"),
    path("staff/", StaffListCreateView.as_view(), name="staff-list"),
    path("staff/<int:pk>/", StaffDetailView.as_view(), name="staff-detail"),
    path("users/<int:pk>/permissions/", UserPermissionsView.as_view(), name="user-permissions"),
]
