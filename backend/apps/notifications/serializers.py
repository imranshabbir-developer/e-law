from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ("id", "title", "body", "link", "kind", "read_at", "meta", "created_at")
        read_only_fields = fields
