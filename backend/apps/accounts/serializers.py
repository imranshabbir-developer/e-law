from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.tenancy.models import Firm, SubscriptionStatus

from .models import User, UserRole
from .permissions_catalog import (
    PERMISSION_CATALOG,
    apply_default_permissions,
    default_permissions_for_role,
    effective_permissions,
)


class UserSerializer(serializers.ModelSerializer):
    firm_name = serializers.CharField(source="firm.name", read_only=True, allow_null=True)
    firm_address = serializers.CharField(source="firm.address", read_only=True, allow_null=True)
    firm_phone = serializers.CharField(source="firm.phone", read_only=True, allow_null=True)
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "firm",
            "firm_name",
            "firm_address",
            "firm_phone",
            "phone",
            "must_change_password",
            "email_verified",
            "is_active",
            "date_joined",
            "permission_codes",
            "permissions",
        )
        read_only_fields = fields

    def get_permissions(self, obj):
        return effective_permissions(obj)


class LoginSerializer(serializers.Serializer):
    login = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        login = attrs["login"].strip()
        password = attrs["password"]
        user = User.objects.filter(username__iexact=login).first()
        if user is None:
            user = User.objects.filter(email__iexact=login).first()
        if user is None:
            raise serializers.ValidationError({"login": "Invalid credentials."})
        auth_user = authenticate(
            request=self.context.get("request"),
            username=user.username,
            password=password,
        )
        if auth_user is None:
            raise serializers.ValidationError({"login": "Invalid credentials."})
        if not auth_user.is_active:
            raise serializers.ValidationError({"login": "Account is disabled."})
        if auth_user.firm_id and auth_user.firm.status != "active":
            raise serializers.ValidationError({"login": "Firm account is suspended."})
        attrs["user"] = auth_user
        return attrs


class SignupSerializer(serializers.Serializer):
    firm_name = serializers.CharField(max_length=255)
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    phone = serializers.CharField(max_length=32, required=False, allow_blank=True)

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Username already taken.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email already registered.")
        return value.lower()

    def validate_password(self, value):
        validate_password(value)
        return value

    @transaction.atomic
    def create(self, validated_data):
        firm = Firm.objects.create(
            name=validated_data["firm_name"],
            subscription_status=SubscriptionStatus.TRIAL,
            plan="free",
            trial_ends_at=timezone.now() + timezone.timedelta(days=365),
            phone=validated_data.get("phone", ""),
        )
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data["first_name"],
            last_name=validated_data.get("last_name", ""),
            phone=validated_data.get("phone", ""),
            role=UserRole.FIRM_ADMIN,
            firm=firm,
            email_verified=not self.context.get("require_email_verification", False),
        )
        apply_default_permissions(user, force=True)
        return user


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_new_password(self, value):
        validate_password(value, user=self.context["request"].user)
        return value

    def validate(self, attrs):
        user = self.context["request"].user
        if not user.must_change_password:
            if not attrs.get("current_password") or not user.check_password(attrs["current_password"]):
                raise serializers.ValidationError({"current_password": "Current password is incorrect."})
        return attrs

    def save(self, **kwargs):
        user = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.must_change_password = False
        user.save(update_fields=["password", "must_change_password", "updated_at"])
        return user


class StaffUserSerializer(serializers.ModelSerializer):
    firm_name = serializers.CharField(source="firm.name", read_only=True, allow_null=True)
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "firm",
            "firm_name",
            "phone",
            "is_active",
            "must_change_password",
            "date_joined",
            "permission_codes",
            "permissions",
        )
        read_only_fields = ("id", "date_joined", "firm_name", "permissions")

    def get_permissions(self, obj):
        return effective_permissions(obj)


class StaffCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    permission_codes = serializers.ListField(
        child=serializers.CharField(), required=False, allow_empty=True
    )

    class Meta:
        model = User
        fields = (
            "username",
            "email",
            "password",
            "first_name",
            "last_name",
            "role",
            "phone",
            "must_change_password",
            "permission_codes",
        )

    def validate_role(self, value):
        request = self.context.get("request")
        allowed = {UserRole.FIRM_ADMIN, UserRole.JUNIOR, UserRole.MUNSHI}
        if request and request.user.role == UserRole.SUPER_ADMIN:
            allowed.add(UserRole.CLIENT)
        if value not in allowed:
            raise serializers.ValidationError("Invalid staff role.")
        return value

    def validate_permission_codes(self, value):
        valid = {p["code"] for p in PERMISSION_CATALOG}
        unknown = set(value) - valid
        if unknown:
            raise serializers.ValidationError(f"Unknown permissions: {', '.join(sorted(unknown))}")
        return list(dict.fromkeys(value))

    def create(self, validated_data):
        firm = self.context["firm"]
        password = validated_data.pop("password")
        permission_codes = validated_data.pop("permission_codes", None)
        user = User(
            firm=firm,
            must_change_password=validated_data.pop("must_change_password", True),
            **validated_data,
        )
        user.set_password(password)
        if permission_codes is None:
            user.permission_codes = default_permissions_for_role(user.role)
        else:
            user.permission_codes = permission_codes
        user.save()
        return user


class UserPermissionUpdateSerializer(serializers.Serializer):
    permission_codes = serializers.ListField(child=serializers.CharField(), allow_empty=True)
    role = serializers.ChoiceField(choices=UserRole.choices, required=False)
    is_active = serializers.BooleanField(required=False)
    first_name = serializers.CharField(required=False, allow_blank=True)
    last_name = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=False)
    phone = serializers.CharField(required=False, allow_blank=True)
    firm = serializers.IntegerField(required=False, allow_null=True)

    def validate_permission_codes(self, value):
        valid = {p["code"] for p in PERMISSION_CATALOG}
        unknown = set(value) - valid
        if unknown:
            raise serializers.ValidationError(f"Unknown permissions: {', '.join(sorted(unknown))}")
        return list(dict.fromkeys(value))
