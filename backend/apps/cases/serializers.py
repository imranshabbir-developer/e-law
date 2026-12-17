from rest_framework import serializers

from apps.accounts.models import UserRole
from apps.cases.models import Case, Hearing, MiscApplication, Notice, NoticeAttempt, Party
from apps.cases.services import (
    apply_hearing_update,
    check_city_conflict,
    dispose_case,
    find_duplicate_cases,
    reopen_case,
)


class PartySerializer(serializers.ModelSerializer):
    class Meta:
        model = Party
        fields = (
            "id",
            "side",
            "name",
            "role",
            "cnic_or_company",
            "phone",
            "address",
            "opposing_counsel",
        )


class HearingSerializer(serializers.ModelSerializer):
    outcome_name = serializers.CharField(source="outcome.name", read_only=True, allow_null=True)
    stage_name = serializers.CharField(source="stage.name", read_only=True, allow_null=True)
    recorded_by_name = serializers.CharField(
        source="recorded_by.get_full_name", read_only=True, allow_null=True
    )

    class Meta:
        model = Hearing
        fields = (
            "id",
            "hearing_date",
            "stage",
            "stage_name",
            "proceedings",
            "outcome",
            "outcome_name",
            "adjourned_by",
            "filings_done",
            "cost_imposed",
            "next_date",
            "next_purpose",
            "task_before_next",
            "internal_note",
            "client_note",
            "date_change_reason",
            "recorded_by",
            "recorded_by_name",
            "created_at",
        )
        read_only_fields = ("id", "recorded_by", "created_at")


class ClientHearingSerializer(HearingSerializer):
    class Meta(HearingSerializer.Meta):
        fields = tuple(f for f in HearingSerializer.Meta.fields if f != "internal_note")


class NoticeAttemptSerializer(serializers.ModelSerializer):
    recorded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = NoticeAttempt
        fields = (
            "id",
            "attempt_date",
            "mode",
            "result",
            "notes",
            "recorded_by",
            "recorded_by_name",
            "created_at",
        )
        read_only_fields = ("id", "recorded_by", "created_at")

    def get_recorded_by_name(self, obj):
        if not obj.recorded_by_id:
            return None
        return obj.recorded_by.get_full_name() or obj.recorded_by.username


class NoticeSerializer(serializers.ModelSerializer):
    attempts = NoticeAttemptSerializer(many=True, read_only=True)

    class Meta:
        model = Notice
        fields = (
            "id",
            "issued_to",
            "issue_date",
            "served_status",
            "service_mode",
            "return_date",
            "acknowledgment_ref",
            "process_server",
            "notes",
            "attempts",
            "created_at",
        )
        read_only_fields = ("id", "created_at")


class MiscApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = MiscApplication
        fields = ("id", "application_type", "status", "notes", "created_at", "updated_at")
        read_only_fields = ("id", "created_at", "updated_at")


class CaseListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    court_name = serializers.CharField(source="court.name", read_only=True)
    district_name = serializers.CharField(source="district.name", read_only=True)
    stage_name = serializers.CharField(source="current_stage.name", read_only=True)
    advocate_name = serializers.SerializerMethodField()
    client_name = serializers.CharField(source="client.name", read_only=True, allow_null=True)

    class Meta:
        model = Case
        fields = (
            "id",
            "title",
            "case_number",
            "year",
            "category",
            "category_name",
            "court",
            "court_name",
            "district_name",
            "current_stage",
            "stage_name",
            "next_hearing_date",
            "date_awaited",
            "status",
            "priority",
            "assigned_advocate",
            "advocate_name",
            "client",
            "client_name",
            "office_file_number",
            "updated_at",
        )

    def get_advocate_name(self, obj):
        u = obj.assigned_advocate
        return u.get_full_name() or u.username


class CaseDetailSerializer(serializers.ModelSerializer):
    parties = PartySerializer(many=True, required=False)
    hearings = serializers.SerializerMethodField()
    notices = serializers.SerializerMethodField()
    misc_applications = MiscApplicationSerializer(many=True, read_only=True)
    timeline = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True)
    court_name = serializers.CharField(source="court.name", read_only=True)
    district_name = serializers.CharField(source="district.name", read_only=True)
    stage_name = serializers.CharField(source="current_stage.name", read_only=True)
    province_name = serializers.CharField(source="province.name", read_only=True)
    advocate_name = serializers.SerializerMethodField()
    client_name = serializers.CharField(source="client.name", read_only=True, allow_null=True)
    disposal_result_name = serializers.CharField(
        source="disposal_result.name", read_only=True, allow_null=True
    )
    duplicate_warnings = serializers.SerializerMethodField()
    city_conflict_warnings = serializers.SerializerMethodField()
    is_criminal = serializers.BooleanField(source="category.is_criminal", read_only=True)

    class Meta:
        model = Case
        fields = (
            "id",
            "title",
            "case_number",
            "year",
            "category",
            "category_name",
            "is_criminal",
            "case_type",
            "province",
            "province_name",
            "district",
            "district_name",
            "court_level",
            "court",
            "court_name",
            "judge_bench",
            "court_room",
            "side_represented",
            "client",
            "client_name",
            "assigned_advocate",
            "advocate_name",
            "assigned_munshi",
            "institution_date",
            "current_stage",
            "stage_name",
            "next_hearing_date",
            "date_awaited",
            "office_file_number",
            "parent_case",
            "subject",
            "relief_claimed",
            "priority",
            "status",
            "disposal_result",
            "disposal_result_name",
            "disposal_date",
            "fir_number",
            "fir_date",
            "police_station",
            "sections_of_law",
            "custody_or_bail",
            "parties",
            "hearings",
            "notices",
            "misc_applications",
            "timeline",
            "duplicate_warnings",
            "city_conflict_warnings",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "status", "created_at", "updated_at")

    def get_advocate_name(self, obj):
        u = obj.assigned_advocate
        return u.get_full_name() or u.username

    def get_hearings(self, obj):
        request = self.context.get("request")
        qs = obj.hearings.select_related("stage", "outcome", "recorded_by").all()
        if request and request.user.role == UserRole.CLIENT:
            return ClientHearingSerializer(qs, many=True).data
        return HearingSerializer(qs, many=True).data

    def get_notices(self, obj):
        qs = obj.notices.prefetch_related("attempts").all()
        return NoticeSerializer(qs, many=True).data

    def get_timeline(self, obj):
        """Chronological client-safe case activity (no fees / internal notes)."""
        request = self.context.get("request")
        events = []
        hearings = obj.hearings.select_related("outcome", "stage").all()
        for h in hearings:
            note = h.client_note if request and request.user.role == UserRole.CLIENT else (
                h.client_note or h.internal_note
            )
            events.append(
                {
                    "type": "hearing",
                    "date": h.hearing_date.isoformat() if h.hearing_date else None,
                    "title": h.outcome.name if h.outcome_id else "Hearing",
                    "summary": (h.proceedings or note or "")[:400],
                    "meta": {
                        "next_date": h.next_date.isoformat() if h.next_date else None,
                        "stage": h.stage.name if h.stage_id else None,
                    },
                }
            )
        for n in obj.notices.all():
            events.append(
                {
                    "type": "notice",
                    "date": n.issue_date.isoformat() if n.issue_date else None,
                    "title": f"Notice to {n.issued_to}",
                    "summary": f"Status: {n.served_status}",
                    "meta": {"served_status": n.served_status, "service_mode": n.service_mode},
                }
            )
        for m in obj.misc_applications.all():
            events.append(
                {
                    "type": "misc",
                    "date": m.created_at.date().isoformat() if m.created_at else None,
                    "title": m.application_type,
                    "summary": m.notes[:400] if m.notes else m.status,
                    "meta": {"status": m.status},
                }
            )
        # Client-shared documents when documents app is available
        try:
            from apps.documents.models import Document, DocumentVisibility

            docs = Document.objects.filter(case=obj, visibility=DocumentVisibility.CLIENT)
            if request and request.user.role != UserRole.CLIENT:
                docs = Document.objects.filter(case=obj)
            for d in docs[:30]:
                events.append(
                    {
                        "type": "document",
                        "date": d.created_at.date().isoformat() if d.created_at else None,
                        "title": d.title,
                        "summary": d.category or "Document",
                        "meta": {"id": d.id, "visibility": d.visibility},
                    }
                )
        except Exception:
            pass
        events.sort(key=lambda e: e.get("date") or "", reverse=True)
        return events

    def get_duplicate_warnings(self, obj):
        dups = find_duplicate_cases(
            obj.firm_id, obj.case_number, obj.year, obj.court_id, exclude_id=obj.id
        )
        return [{"id": c.id, "title": c.title} for c in dups[:5]]

    def get_city_conflict_warnings(self, obj):
        return check_city_conflict(
            obj.assigned_advocate_id, obj.next_hearing_date, obj.court_id, exclude_case_id=obj.id
        )


class CaseCreateSerializer(serializers.ModelSerializer):
    parties = PartySerializer(many=True, required=False)

    class Meta:
        model = Case
        fields = (
            "title",
            "case_number",
            "year",
            "category",
            "case_type",
            "province",
            "district",
            "court_level",
            "court",
            "judge_bench",
            "court_room",
            "side_represented",
            "client",
            "assigned_advocate",
            "assigned_munshi",
            "institution_date",
            "current_stage",
            "next_hearing_date",
            "date_awaited",
            "office_file_number",
            "parent_case",
            "subject",
            "relief_claimed",
            "priority",
            "fir_number",
            "fir_date",
            "police_station",
            "sections_of_law",
            "custody_or_bail",
            "parties",
        )

    def validate(self, attrs):
        if not attrs.get("next_hearing_date") and not attrs.get("date_awaited"):
            raise serializers.ValidationError(
                {"next_hearing_date": "Provide next hearing date or set date_awaited."}
            )
        return attrs

    def create(self, validated_data):
        parties_data = validated_data.pop("parties", [])
        request = self.context["request"]
        user = request.user
        firm = user.firm
        if user.role in {UserRole.JUNIOR, UserRole.MUNSHI}:
            validated_data["assigned_advocate"] = user
        case = Case.objects.create(firm=firm, created_by=user, **validated_data)
        for p in parties_data:
            Party.objects.create(case=case, **p)
        return case


class HearingCreateSerializer(serializers.Serializer):
    hearing_date = serializers.DateField()
    stage = serializers.IntegerField(required=False, allow_null=True)
    proceedings = serializers.CharField(required=False, allow_blank=True)
    outcome = serializers.IntegerField(required=False, allow_null=True)
    adjourned_by = serializers.CharField(required=False, allow_blank=True)
    filings_done = serializers.CharField(required=False, allow_blank=True)
    cost_imposed = serializers.CharField(required=False, allow_blank=True)
    next_date = serializers.DateField(required=False, allow_null=True)
    next_purpose = serializers.CharField(required=False, allow_blank=True)
    task_before_next = serializers.CharField(required=False, allow_blank=True)
    internal_note = serializers.CharField(required=False, allow_blank=True)
    client_note = serializers.CharField(required=False, allow_blank=True)
    date_change_reason = serializers.CharField(required=False, allow_blank=True)
    date_awaited = serializers.BooleanField(required=False, default=False)
    notices = NoticeSerializer(many=True, required=False)

    def validate(self, attrs):
        from apps.cases.models import CaseStatus
        from apps.masterdata.models import HearingOutcome
        from rest_framework.exceptions import ValidationError

        case = self.context["case"]
        date_awaited = attrs.get("date_awaited", False)
        next_date = attrs.get("next_date")
        outcome_id = attrs.get("outcome")
        disposed = False
        if outcome_id:
            outcome = HearingOutcome.objects.filter(pk=outcome_id).first()
            disposed = bool(outcome and outcome.code == "disposed")
        if case.status in {CaseStatus.ACTIVE, CaseStatus.REOPENED} and not disposed:
            if not next_date and not date_awaited:
                raise ValidationError(
                    {"next_date": "Active cases require a next date or explicit date_awaited flag."}
                )
        return attrs

    def create(self, validated_data):
        case = self.context["case"]
        user = self.context["request"].user
        notices_data = validated_data.pop("notices", [])
        date_awaited = validated_data.pop("date_awaited", False)
        hearing = Hearing(
            case=case,
            recorded_by=user,
            hearing_date=validated_data["hearing_date"],
            stage_id=validated_data.get("stage"),
            proceedings=validated_data.get("proceedings", ""),
            outcome_id=validated_data.get("outcome"),
            adjourned_by=validated_data.get("adjourned_by", ""),
            filings_done=validated_data.get("filings_done", ""),
            cost_imposed=validated_data.get("cost_imposed", ""),
            next_date=validated_data.get("next_date"),
            next_purpose=validated_data.get("next_purpose", ""),
            task_before_next=validated_data.get("task_before_next", ""),
            internal_note=validated_data.get("internal_note", ""),
            client_note=validated_data.get("client_note", ""),
            date_change_reason=validated_data.get("date_change_reason", ""),
        )
        hearing.save()
        apply_hearing_update(case, hearing, date_awaited=date_awaited)
        for n in notices_data:
            Notice.objects.create(case=case, **n)
        return hearing


class DisposeSerializer(serializers.Serializer):
    disposal_result = serializers.IntegerField()
    disposal_date = serializers.DateField()

    def save(self, **kwargs):
        from apps.masterdata.models import DisposalResult

        case = self.context["case"]
        result = DisposalResult.objects.get(pk=self.validated_data["disposal_result"])
        return dispose_case(case, result, self.validated_data["disposal_date"])


class ReopenSerializer(serializers.Serializer):
    stage = serializers.IntegerField(required=False, allow_null=True)
    next_hearing_date = serializers.DateField(required=False, allow_null=True)
    date_awaited = serializers.BooleanField(default=False)

    def save(self, **kwargs):
        from apps.masterdata.models import CaseStage

        case = self.context["case"]
        stage = None
        if self.validated_data.get("stage"):
            stage = CaseStage.objects.get(pk=self.validated_data["stage"])
        return reopen_case(
            case,
            stage=stage,
            next_hearing_date=self.validated_data.get("next_hearing_date"),
            date_awaited=self.validated_data.get("date_awaited", False),
        )
