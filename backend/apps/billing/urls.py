from django.urls import path

from .views import (
    BillingDashboardView,
    ExpenseListCreateView,
    FeeAgreementDetailView,
    FeeAgreementListCreateView,
    InvoiceDetailView,
    InvoiceListCreateView,
    PaymentCreateView,
)

urlpatterns = [
    path("dashboard/", BillingDashboardView.as_view(), name="billing-dashboard"),
    path("agreements/", FeeAgreementListCreateView.as_view(), name="fee-agreements"),
    path("agreements/<int:pk>/", FeeAgreementDetailView.as_view(), name="fee-agreement-detail"),
    path("invoices/", InvoiceListCreateView.as_view(), name="invoices"),
    path("invoices/<int:pk>/", InvoiceDetailView.as_view(), name="invoice-detail"),
    path("invoices/<int:invoice_id>/payments/", PaymentCreateView.as_view(), name="invoice-payments"),
    path("expenses/", ExpenseListCreateView.as_view(), name="expenses"),
]
