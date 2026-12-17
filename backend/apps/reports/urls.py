from django.urls import path

from .views import ClientCaseExportView, FirmReportsView

urlpatterns = [
    path("firm/", FirmReportsView.as_view(), name="firm-reports"),
    path("export/", ClientCaseExportView.as_view(), name="case-export"),
]
