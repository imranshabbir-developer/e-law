from rest_framework import serializers

from .models import (
    CaseCategory,
    CaseStage,
    CaseType,
    Court,
    CourtLevel,
    DisposalResult,
    District,
    HearingOutcome,
    Province,
)


class ProvinceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Province
        fields = "__all__"


class DistrictSerializer(serializers.ModelSerializer):
    province_name = serializers.CharField(source="province.name", read_only=True)

    class Meta:
        model = District
        fields = "__all__"


class CourtLevelSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourtLevel
        fields = "__all__"


class CourtSerializer(serializers.ModelSerializer):
    court_level_name = serializers.CharField(source="court_level.name", read_only=True)
    province_name = serializers.CharField(source="province.name", read_only=True)
    district_name = serializers.CharField(source="district.name", read_only=True, allow_null=True)

    class Meta:
        model = Court
        fields = "__all__"


class CaseCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = CaseCategory
        fields = "__all__"


class CaseTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = CaseType
        fields = "__all__"


class CaseStageSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = CaseStage
        fields = "__all__"


class HearingOutcomeSerializer(serializers.ModelSerializer):
    class Meta:
        model = HearingOutcome
        fields = "__all__"


class DisposalResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = DisposalResult
        fields = "__all__"
