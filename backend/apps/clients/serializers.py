from django.db import transaction
from rest_framework import serializers

from apps.accounts.models import User, UserRole

from .models import AccessScope, ClientAccount, ClientCaseAccess, ClientUser


class ClientAccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClientAccount
        fields = (
            "id",
            "account_type",
            "name",
            "phone",
            "address",
            "cnic_or_ntn",
            "notes",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")


class ClientUserSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    first_name = serializers.CharField(source="user.first_name", read_only=True)
    last_name = serializers.CharField(source="user.last_name", read_only=True)
    user_is_active = serializers.BooleanField(source="user.is_active", read_only=True)
    case_ids = serializers.SerializerMethodField()

    class Meta:
        model = ClientUser
        fields = (
            "id",
            "client_account",
            "username",
            "email",
            "first_name",
            "last_name",
            "access_scope",
            "is_active",
            "user_is_active",
            "case_ids",
            "created_at",
        )

    def get_case_ids(self, obj):
        if obj.access_scope == AccessScope.SELECTED:
            return list(obj.case_access.values_list("case_id", flat=True))
        return []


class ClientUserCreateSerializer(serializers.Serializer):
    client_account = serializers.IntegerField()
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=32, required=False, allow_blank=True)
    access_scope = serializers.ChoiceField(choices=AccessScope.choices, default=AccessScope.ALL)
    case_ids = serializers.ListField(child=serializers.IntegerField(), required=False)

    @transaction.atomic
    def create(self, validated_data):
        firm = self.context["firm"]
        account = ClientAccount.objects.get(pk=validated_data["client_account"], firm=firm)
        user = User(
            username=validated_data["username"],
            email=validated_data["email"].lower(),
            first_name=validated_data["first_name"],
            last_name=validated_data.get("last_name", ""),
            phone=validated_data.get("phone", ""),
            role=UserRole.CLIENT,
            firm=firm,
            must_change_password=True,
        )
        user.set_password(validated_data["password"])
        user.save()
        client_user = ClientUser.objects.create(
            client_account=account,
            user=user,
            access_scope=validated_data.get("access_scope", AccessScope.ALL),
        )
        if client_user.access_scope == AccessScope.SELECTED:
            for case_id in validated_data.get("case_ids", []):
                ClientCaseAccess.objects.create(client_user=client_user, case_id=case_id)
        return client_user
