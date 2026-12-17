from rest_framework import serializers

from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()
    case_title = serializers.CharField(source="case.title", read_only=True, allow_null=True)
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = Document
        fields = (
            "id",
            "firm",
            "case",
            "case_title",
            "client_account",
            "title",
            "category",
            "file",
            "file_url",
            "visibility",
            "notes",
            "uploaded_by",
            "uploaded_by_name",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "firm", "uploaded_by", "created_at", "updated_at")

    def get_uploaded_by_name(self, obj):
        if not obj.uploaded_by_id:
            return None
        return obj.uploaded_by.get_full_name() or obj.uploaded_by.username

    def get_file_url(self, obj):
        request = self.context.get("request")
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return obj.file.url if obj.file else None
