from django.contrib import admin

from .models import Expense, FeeAgreement, Invoice, Payment


@admin.register(FeeAgreement)
class FeeAgreementAdmin(admin.ModelAdmin):
    list_display = ("title", "firm", "client_account", "fee_type", "total_amount", "status")
    list_filter = ("status", "fee_type", "firm")
    search_fields = ("title",)


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ("number", "firm", "client_account", "amount", "status", "issue_date")
    list_filter = ("status", "firm")
    search_fields = ("number",)


admin.site.register(Payment)
admin.site.register(Expense)
