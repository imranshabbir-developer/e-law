from rest_framework import serializers

from .models import FirmTask


class FirmTaskSerializer(serializers.ModelSerializer):
    assignee_name = serializers.SerializerMethodField()
    case_title = serializers.CharField(source="case.title", read_only=True, allow_null=True)

    class Meta:
        model = FirmTask
        fields = (
            "id",
            "firm",
            "case",
            "case_title",
            "title",
            "description",
            "status",
            "priority",
            "due_date",
            "assignee",
            "assignee_name",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "firm", "created_by", "created_at", "updated_at")

    def get_assignee_name(self, obj):
        if not obj.assignee_id:
            return None
        return obj.assignee.get_full_name() or obj.assignee.username
