from django.db.models import Count, Prefetch, Sum
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import UserRole
from apps.common.permissions import IsFirmAdmin
from apps.common.tenancy import firm_queryset

from .models import Expense, FeeAgreement, Invoice, Payment
from .serializers import (
    ExpenseSerializer,
    FeeAgreementSerializer,
    InvoiceSerializer,
    PaymentSerializer,
    refresh_invoice_status,
)


class BillingPermission(IsFirmAdmin):
    """Fees visible to firm admin and super admin only (not junior/munshi/client)."""

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        user = request.user
        if user.role == UserRole.SUPER_ADMIN:
            return True
        return user.role == UserRole.FIRM_ADMIN and bool(
            not user.permission_codes or "billing" in user.permission_codes
        )


class FeeAgreementListCreateView(generics.ListCreateAPIView):
    permission_classes = [BillingPermission]
    serializer_class = FeeAgreementSerializer
    filterset_fields = ["status", "fee_type", "client_account", "case"]
    search_fields = ["title", "notes"]

    def get_queryset(self):
        return firm_queryset(
            FeeAgreement.objects.select_related("client_account", "case").prefetch_related(
                "invoices__payments"
            ),
            self.request.user,
        )

    def perform_create(self, serializer):
        serializer.save(firm=self.request.user.firm, created_by=self.request.user)


class FeeAgreementDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [BillingPermission]
    serializer_class = FeeAgreementSerializer

    def get_queryset(self):
        return firm_queryset(
            FeeAgreement.objects.select_related("client_account", "case").prefetch_related(
                "invoices__payments"
            ),
            self.request.user,
        )


class InvoiceListCreateView(generics.ListCreateAPIView):
    permission_classes = [BillingPermission]
    serializer_class = InvoiceSerializer
    filterset_fields = ["status", "client_account", "case"]
    search_fields = ["number", "description"]

    def get_queryset(self):
        return firm_queryset(
            Invoice.objects.select_related("client_account", "case", "fee_agreement").prefetch_related(
                "payments"
            ),
            self.request.user,
        )

    def perform_create(self, serializer):
        user = self.request.user
        number = serializer.validated_data.get("number")
        if not number:
            n = Invoice.objects.filter(firm=user.firm).count() + 1
            number = f"INV-{timezone.localdate().year}-{n:04d}"
        serializer.save(firm=user.firm, created_by=user, number=number)


class InvoiceDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [BillingPermission]
    serializer_class = InvoiceSerializer

    def get_queryset(self):
        return firm_queryset(
            Invoice.objects.select_related("client_account", "case").prefetch_related("payments"),
            self.request.user,
        )


class PaymentCreateView(generics.CreateAPIView):
    permission_classes = [BillingPermission]
    serializer_class = PaymentSerializer

    def perform_create(self, serializer):
        invoice = firm_queryset(Invoice.objects.all(), self.request.user).get(
            pk=self.kwargs["invoice_id"]
        )
        payment = serializer.save(
            firm=self.request.user.firm, invoice=invoice, received_by=self.request.user
        )
        refresh_invoice_status(invoice)
        return payment


class ExpenseListCreateView(generics.ListCreateAPIView):
    permission_classes = [BillingPermission]
    serializer_class = ExpenseSerializer
    filterset_fields = ["category", "case", "reimbursable"]

    def get_queryset(self):
        return firm_queryset(
            Expense.objects.select_related("case"), self.request.user
        )

    def perform_create(self, serializer):
        serializer.save(firm=self.request.user.firm, created_by=self.request.user)


class BillingDashboardView(APIView):
    permission_classes = [BillingPermission]

    def get(self, request):
        firm = request.user.firm
        if request.user.role == UserRole.SUPER_ADMIN and not firm:
            invoices = Invoice.objects.all()
            payments = Payment.objects.all()
            expenses = Expense.objects.all()
            agreements = FeeAgreement.objects.all()
        else:
            invoices = Invoice.objects.filter(firm=firm)
            payments = Payment.objects.filter(firm=firm)
            expenses = Expense.objects.filter(firm=firm)
            agreements = FeeAgreement.objects.filter(firm=firm)
        issued = invoices.exclude(status="void")
        paid_sum = payments.aggregate(s=Sum("amount"))["s"] or 0
        inv_sum = sum((i.total for i in issued), 0)
        return Response(
            {
                "agreements": agreements.count(),
                "invoices": issued.count(),
                "invoice_total": str(inv_sum),
                "payments_total": str(paid_sum),
                "outstanding": str(inv_sum - paid_sum),
                "expenses_total": str(expenses.aggregate(s=Sum("amount"))["s"] or 0),
                "by_status": list(
                    invoices.values("status").annotate(count=Count("id")).order_by("status")
                ),
            }
        )
