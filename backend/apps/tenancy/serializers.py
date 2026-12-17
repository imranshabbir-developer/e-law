from rest_framework import serializers

from apps.accounts.models import User, UserRole

from .models import Firm


class FirmSerializer(serializers.ModelSerializer):
    user_count = serializers.IntegerField(read_only=True, required=False)
    case_count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = Firm
        fields = (
            "id",
            "name",
            "slug",
            "status",
            "province_default",
            "subscription_status",
            "plan",
            "trial_ends_at",
            "phone",
            "address",
            "user_count",
            "case_count",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("slug", "created_at", "updated_at")


class FirmAdminCreateSerializer(serializers.Serializer):
    firm_id = serializers.IntegerField()
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=32, required=False, allow_blank=True)

    def create(self, validated_data):
        firm = Firm.objects.get(pk=validated_data["firm_id"])
        user = User(
            username=validated_data["username"],
            email=validated_data["email"].lower(),
            first_name=validated_data["first_name"],
            last_name=validated_data.get("last_name", ""),
            phone=validated_data.get("phone", ""),
            role=UserRole.FIRM_ADMIN,
            firm=firm,
            must_change_password=True,
        )
        user.set_password(validated_data["password"])
        user.permission_codes = []
        user.save()
        from apps.accounts.permissions_catalog import apply_default_permissions

        apply_default_permissions(user, force=True)
        return user
