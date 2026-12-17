from django.db import transaction
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cases.models import Case, Party, PartySide
from apps.clients.models import ClientAccount, ClientAccountType
from apps.common.permissions import IsFirmStaff
from apps.common.tenancy import firm_queryset

from .models import ConflictResult, IntakeStatus, MatterIntake
from .serializers import ConvertIntakeSerializer, MatterIntakeSerializer


class IntakeListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = MatterIntakeSerializer
    search_fields = ["prospective_name", "phone", "opposing_party", "matter_summary"]
    filterset_fields = ["status", "conflict_result", "assigned_advocate", "category"]

    def get_queryset(self):
        return firm_queryset(
            MatterIntake.objects.select_related(
                "category", "assigned_advocate", "client_account", "converted_case"
            ),
            self.request.user,
        )

    def perform_create(self, serializer):
        user = self.request.user
        obj = serializer.save(firm=user.firm, created_by=user)
        # Auto conflict hint
        hits = MatterIntakeSerializer(obj, context={"request": self.request}).data.get(
            "conflict_hits", []
        )
        if hits and obj.conflict_result == ConflictResult.CLEAR:
            obj.conflict_result = ConflictResult.POSSIBLE
            obj.conflict_notes = (obj.conflict_notes or "") + (
                f"\nAuto: {len(hits)} possible related matter(s) found."
            )
            obj.save(update_fields=["conflict_result", "conflict_notes", "updated_at"])


class IntakeDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = MatterIntakeSerializer

    def get_queryset(self):
        return firm_queryset(
            MatterIntake.objects.select_related(
                "category", "assigned_advocate", "client_account", "converted_case"
            ),
            self.request.user,
        )


class IntakeConvertView(APIView):
    permission_classes = [IsFirmStaff]

    @transaction.atomic
    def post(self, request, pk):
        intake = firm_queryset(MatterIntake.objects.all(), request.user).filter(pk=pk).first()
        if not intake:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        if intake.converted_case_id:
            return Response(
                {"detail": "Already converted.", "case_id": intake.converted_case_id},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if intake.conflict_result == ConflictResult.BLOCKED:
            return Response(
                {"detail": "Conflict is blocked — cannot convert."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        ser = ConvertIntakeSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data
        client = intake.client_account
        if not client and data.get("create_client", True):
            client = ClientAccount.objects.create(
                firm=request.user.firm,
                account_type=ClientAccountType.INDIVIDUAL,
                name=intake.prospective_name,
                phone=intake.phone,
                cnic_or_ntn=intake.cnic_or_ntn,
                notes=intake.matter_summary[:500],
            )
            intake.client_account = client
        case = Case.objects.create(
            firm=request.user.firm,
            title=data["title"],
            category_id=data["category"],
            province_id=data["province"],
            district_id=data["district"],
            court_level_id=data["court_level"],
            court_id=data["court"],
            current_stage_id=data["current_stage"],
            side_represented=data["side_represented"],
            assigned_advocate_id=data["assigned_advocate"],
            client=client,
            subject=intake.matter_summary,
            created_by=request.user,
        )
        Party.objects.create(
            case=case, side=PartySide.OUR, name=intake.prospective_name, role=data["side_represented"]
        )
        if intake.opposing_party:
            Party.objects.create(
                case=case, side=PartySide.OPPOSITE, name=intake.opposing_party, role="Opposite"
            )
        intake.converted_case = case
        intake.status = IntakeStatus.CONVERTED
        intake.engagement_date = intake.engagement_date or timezone.localdate()
        intake.save()
        return Response(
            {"case_id": case.id, "intake": MatterIntakeSerializer(intake, context={"request": request}).data},
            status=status.HTTP_201_CREATED,
        )


class IntakeConflictCheckView(APIView):
    permission_classes = [IsFirmStaff]

    def post(self, request, pk):
        intake = firm_queryset(MatterIntake.objects.all(), request.user).filter(pk=pk).first()
        if not intake:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        data = MatterIntakeSerializer(intake, context={"request": request}).data
        hits = data.get("conflict_hits") or []
        if hits:
            intake.conflict_result = ConflictResult.POSSIBLE
            intake.status = IntakeStatus.CONFLICT_CHECK
        else:
            intake.conflict_result = ConflictResult.CLEAR
        intake.save(update_fields=["conflict_result", "status", "updated_at"])
        return Response(MatterIntakeSerializer(intake, context={"request": request}).data)
