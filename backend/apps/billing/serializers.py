from decimal import Decimal

from rest_framework import serializers

from .models import Expense, FeeAgreement, Invoice, InvoiceStatus, Payment


class FeeAgreementSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client_account.name", read_only=True)
    case_title = serializers.CharField(source="case.title", read_only=True, allow_null=True)
    paid_total = serializers.SerializerMethodField()

    class Meta:
        model = FeeAgreement
        fields = (
            "id",
            "firm",
            "case",
            "case_title",
            "client_account",
            "client_name",
            "fee_type",
            "title",
            "total_amount",
            "currency",
            "installment_count",
            "status",
            "notes",
            "paid_total",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "firm", "created_by", "created_at", "updated_at")

    def get_paid_total(self, obj):
        total = Decimal("0")
        for inv in obj.invoices.all():
            for p in inv.payments.all():
                total += p.amount
        return str(total)


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = (
            "id",
            "firm",
            "invoice",
            "amount",
            "paid_on",
            "method",
            "reference",
            "notes",
            "received_by",
            "created_at",
        )
        read_only_fields = ("id", "firm", "invoice", "received_by", "created_at")


class InvoiceSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client_account.name", read_only=True)
    case_title = serializers.CharField(source="case.title", read_only=True, allow_null=True)
    payments = PaymentSerializer(many=True, read_only=True)
    total = serializers.SerializerMethodField()
    paid_amount = serializers.SerializerMethodField()
    number = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = Invoice
        fields = (
            "id",
            "firm",
            "fee_agreement",
            "case",
            "case_title",
            "client_account",
            "client_name",
            "number",
            "issue_date",
            "due_date",
            "amount",
            "tax_amount",
            "total",
            "paid_amount",
            "status",
            "description",
            "payments",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "firm", "created_by", "created_at", "updated_at")

    def get_total(self, obj):
        return str(obj.total)

    def get_paid_amount(self, obj):
        return str(sum((p.amount for p in obj.payments.all()), Decimal("0")))


class ExpenseSerializer(serializers.ModelSerializer):
    case_title = serializers.CharField(source="case.title", read_only=True, allow_null=True)

    class Meta:
        model = Expense
        fields = (
            "id",
            "firm",
            "case",
            "case_title",
            "category",
            "amount",
            "spent_on",
            "description",
            "reimbursable",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "firm", "created_by", "created_at", "updated_at")


def refresh_invoice_status(invoice: Invoice):
    paid = sum((p.amount for p in invoice.payments.all()), Decimal("0"))
    total = invoice.total
    if invoice.status == InvoiceStatus.VOID:
        return
    if paid <= 0:
        invoice.status = InvoiceStatus.ISSUED
    elif paid >= total:
        invoice.status = InvoiceStatus.PAID
    else:
        invoice.status = InvoiceStatus.PARTIAL
    invoice.save(update_fields=["status", "updated_at"])
