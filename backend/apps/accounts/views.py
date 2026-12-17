from django.conf import settings
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from django_ratelimit.decorators import ratelimit
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.common.permissions import IsFirmAdmin, IsSuperAdmin

from .cookies import clear_auth_cookies, set_auth_cookies
from .models import User, UserRole
from .permissions_catalog import (
    PERMISSION_CATALOG,
    apply_default_permissions,
    default_permissions_for_role,
    effective_permissions,
)
from .serializers import (
    ChangePasswordSerializer,
    LoginSerializer,
    SignupSerializer,
    StaffCreateSerializer,
    StaffUserSerializer,
    UserPermissionUpdateSerializer,
    UserSerializer,
)


def tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token), str(refresh)


class CsrfCookieView(APIView):
    permission_classes = [permissions.AllowAny]

    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class SignupView(APIView):
    permission_classes = [permissions.AllowAny]

    @method_decorator(ratelimit(key="ip", rate="10/h", block=True))
    def post(self, request):
        serializer = SignupSerializer(
            data=request.data,
            context={"require_email_verification": settings.EMAIL_ENABLED},
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        access, refresh = tokens_for_user(user)
        response = Response(
            {"user": UserSerializer(user).data, "must_change_password": user.must_change_password},
            status=status.HTTP_201_CREATED,
        )
        set_auth_cookies(response, access, refresh)
        return response


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    @method_decorator(ratelimit(key="ip", rate="30/m", block=True))
    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        access, refresh = tokens_for_user(user)
        response = Response(
            {"user": UserSerializer(user).data, "must_change_password": user.must_change_password}
        )
        set_auth_cookies(response, access, refresh)
        return response


class LogoutView(APIView):
    def post(self, request):
        refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if refresh:
            try:
                token = RefreshToken(refresh)
                token.blacklist()
            except Exception:
                pass
        response = Response({"detail": "Logged out."})
        clear_auth_cookies(response)
        return response


class RefreshView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        raw = request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if not raw:
            return Response({"detail": "Refresh token missing."}, status=status.HTTP_401_UNAUTHORIZED)
        try:
            token = RefreshToken(raw)
            user = User.objects.get(id=token["user_id"], is_active=True)
            if user.firm_id and user.firm.status != "active":
                return Response({"detail": "Firm suspended."}, status=status.HTTP_403_FORBIDDEN)
            access, refresh = tokens_for_user(user)
            response = Response({"detail": "Token refreshed."})
            set_auth_cookies(response, access, refresh)
            return response
        except Exception:
            response = Response({"detail": "Invalid refresh token."}, status=status.HTTP_401_UNAUTHORIZED)
            clear_auth_cookies(response)
            return response


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class ChangePasswordView(APIView):
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Password updated."})


class StaffListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsFirmAdmin]

    def get_queryset(self):
        user = self.request.user
        qs = User.objects.filter(firm=user.firm).exclude(role=UserRole.CLIENT)
        if user.role == UserRole.SUPER_ADMIN:
            firm_id = self.request.query_params.get("firm")
            if firm_id:
                qs = User.objects.filter(firm_id=firm_id).exclude(role=UserRole.CLIENT)
            else:
                qs = User.objects.exclude(role__in=[UserRole.SUPER_ADMIN, UserRole.CLIENT])
        return qs.order_by("first_name", "username")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return StaffCreateSerializer
        return StaffUserSerializer

    def create(self, request, *args, **kwargs):
        firm = request.user.firm
        if request.user.role == UserRole.SUPER_ADMIN:
            from apps.tenancy.models import Firm

            firm = Firm.objects.get(pk=request.data.get("firm"))
        serializer = StaffCreateSerializer(data=request.data, context={"firm": firm, "request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(StaffUserSerializer(user).data, status=status.HTTP_201_CREATED)


class StaffDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsFirmAdmin]
    serializer_class = StaffUserSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == UserRole.SUPER_ADMIN:
            return User.objects.exclude(role=UserRole.SUPER_ADMIN)
        return User.objects.filter(firm=user.firm).exclude(role=UserRole.CLIENT)

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        if request.user.role == UserRole.SUPER_ADMIN:
            serializer = UserPermissionUpdateSerializer(data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            data = serializer.validated_data
            if "permission_codes" in data:
                instance.permission_codes = data["permission_codes"]
            if "role" in data:
                instance.role = data["role"]
                if "permission_codes" not in data:
                    instance.permission_codes = default_permissions_for_role(instance.role)
            if "is_active" in data:
                instance.is_active = data["is_active"]
            for field in ("first_name", "last_name", "email", "phone"):
                if field in data:
                    setattr(instance, field, data[field])
            if "firm" in data:
                instance.firm_id = data["firm"]
            instance.save()
            return Response(StaffUserSerializer(instance).data)
        return super().patch(request, *args, **kwargs)


class PermissionCatalogView(APIView):
    permission_classes = [IsFirmAdmin]

    def get(self, request):
        return Response(
            {
                "catalog": PERMISSION_CATALOG,
                "role_defaults": {
                    role: default_permissions_for_role(role) for role, _ in UserRole.choices
                },
            }
        )


class UserPermissionsView(APIView):
    """Super-admin grant/revoke dashboard permissions for any user."""

    permission_classes = [IsSuperAdmin]

    def get(self, request, pk):
        user = User.objects.exclude(role=UserRole.SUPER_ADMIN).filter(pk=pk).first()
        if not user:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(
            {
                "user": StaffUserSerializer(user).data,
                "permissions": effective_permissions(user),
                "role_defaults": default_permissions_for_role(user.role),
                "catalog": PERMISSION_CATALOG,
            }
        )

    def put(self, request, pk):
        user = User.objects.exclude(role=UserRole.SUPER_ADMIN).filter(pk=pk).first()
        if not user:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        serializer = UserPermissionUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        if "role" in data:
            user.role = data["role"]
        user.permission_codes = data["permission_codes"]
        if "is_active" in data:
            user.is_active = data["is_active"]
        for field in ("first_name", "last_name", "email", "phone"):
            if field in data:
                setattr(user, field, data[field])
        if "firm" in data:
            user.firm_id = data["firm"]
        user.save()
        return Response(StaffUserSerializer(user).data)

    def post(self, request, pk):
        """Reset permissions to role defaults."""
        user = User.objects.exclude(role=UserRole.SUPER_ADMIN).filter(pk=pk).first()
        if not user:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        apply_default_permissions(user, force=True)
        return Response(StaffUserSerializer(user).data)
