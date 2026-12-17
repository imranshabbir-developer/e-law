from rest_framework import generics

from apps.accounts.models import UserRole
from apps.cases.models import Case
from apps.cases.services import scope_cases_for_user
from apps.common.permissions import IsClientUser, IsFirmStaff
from apps.common.tenancy import firm_queryset
from apps.documents.models import Document, DocumentVisibility

from .serializers import DocumentSerializer


def scope_documents_for_user(qs, user):
    qs = firm_queryset(qs, user)
    if user.role == UserRole.MUNSHI:
        return qs.exclude(visibility=DocumentVisibility.INTERNAL)
    return qs


class DocumentListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = DocumentSerializer
    filterset_fields = ["case", "client_account", "visibility", "category"]
    search_fields = ["title", "notes", "category"]

    def get_queryset(self):
        return scope_documents_for_user(
            Document.objects.select_related("case", "client_account", "uploaded_by"),
            self.request.user,
        )

    def perform_create(self, serializer):
        visibility = serializer.validated_data.get("visibility", DocumentVisibility.FIRM)
        if self.request.user.role == UserRole.MUNSHI and visibility == DocumentVisibility.INTERNAL:
            visibility = DocumentVisibility.FIRM
        serializer.save(
            firm=self.request.user.firm,
            uploaded_by=self.request.user,
            visibility=visibility,
        )


class DocumentDetailView(generics.RetrieveDestroyAPIView):
    permission_classes = [IsFirmStaff]
    serializer_class = DocumentSerializer

    def get_queryset(self):
        return scope_documents_for_user(Document.objects.all(), self.request.user)


class ClientPortalDocumentsView(generics.ListAPIView):
    permission_classes = [IsClientUser]
    serializer_class = DocumentSerializer
    filterset_fields = ["case"]

    def get_queryset(self):
        case_ids = scope_cases_for_user(Case.objects.all(), self.request.user).values_list(
            "id", flat=True
        )
        return Document.objects.filter(
            case_id__in=case_ids, visibility=DocumentVisibility.CLIENT
        ).select_related("case", "uploaded_by")
