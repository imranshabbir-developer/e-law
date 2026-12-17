from rest_framework import serializers

from apps.cases.models import Case
from apps.cases.services import scope_cases_for_user

from .models import MatterIntake


class MatterIntakeSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True, allow_null=True)
    advocate_name = serializers.SerializerMethodField()
    client_name = serializers.CharField(source="client_account.name", read_only=True, allow_null=True)
    conflict_hits = serializers.SerializerMethodField()

    class Meta:
        model = MatterIntake
        fields = (
            "id",
            "firm",
            "client_account",
            "client_name",
            "prospective_name",
            "phone",
            "email",
            "cnic_or_ntn",
            "opposing_party",
            "matter_summary",
            "consultation_notes",
            "category",
            "category_name",
            "status",
            "conflict_result",
            "conflict_notes",
            "conflict_hits",
            "assigned_advocate",
            "advocate_name",
            "engagement_date",
            "expected_fee",
            "converted_case",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "firm", "created_by", "created_at", "updated_at", "converted_case")

    def get_advocate_name(self, obj):
        if not obj.assigned_advocate_id:
            return None
        u = obj.assigned_advocate
        return u.get_full_name() or u.username

    def get_conflict_hits(self, obj):
        request = self.context.get("request")
        if not request:
            return []
        qs = scope_cases_for_user(Case.objects.all(), request.user)
        hits = []
        name = (obj.prospective_name or "").strip()
        opp = (obj.opposing_party or "").strip()
        if name:
            for c in qs.filter(parties__name__icontains=name).distinct()[:5]:
                hits.append({"case_id": c.id, "title": c.title, "match": "party/client"})
        if opp:
            for c in qs.filter(parties__name__icontains=opp).distinct()[:5]:
                hits.append({"case_id": c.id, "title": c.title, "match": "opposing"})
        # de-dupe
        seen = set()
        out = []
        for h in hits:
            if h["case_id"] in seen:
                continue
            seen.add(h["case_id"])
            out.append(h)
        return out


class ConvertIntakeSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=512)
    category = serializers.IntegerField()
    province = serializers.IntegerField()
    district = serializers.IntegerField()
    court_level = serializers.IntegerField()
    court = serializers.IntegerField()
    current_stage = serializers.IntegerField()
    side_represented = serializers.CharField(max_length=64)
    assigned_advocate = serializers.IntegerField()
    create_client = serializers.BooleanField(default=True)
