from io import BytesIO

from django.http import HttpResponse
from django.utils import timezone
from openpyxl import Workbook
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cases.models import Case
from apps.cases.services import scope_cases_for_user, workload_by_advocate
from rest_framework.permissions import BasePermission

from apps.accounts.models import UserRole
from apps.common.permissions import IsFirmAdmin


class CanExportCases(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.role in {
            UserRole.CLIENT,
            UserRole.FIRM_ADMIN,
            UserRole.JUNIOR,
            UserRole.MUNSHI,
            UserRole.SUPER_ADMIN,
        }


class FirmReportsView(APIView):
    permission_classes = [IsFirmAdmin]

    def get(self, request):
        firm_id = request.user.firm_id
        qs = Case.objects.filter(firm_id=firm_id)
        return Response(
            {
                "active": qs.filter(status__in=["active", "reopened"]).count(),
                "disposed": qs.filter(status="disposed").count(),
                "date_awaited": qs.filter(date_awaited=True, status__in=["active", "reopened"]).count(),
                "workload": list(workload_by_advocate(firm_id)),
                "by_category": list(
                    qs.values("category__name").order_by("category__name").distinct()
                ),
            }
        )


class ClientCaseExportView(APIView):
    permission_classes = [CanExportCases]

    def get(self, request):
        fmt = request.query_params.get("format", "pdf")
        case_id = request.query_params.get("case_id")
        qs = scope_cases_for_user(Case.objects.select_related("court", "current_stage", "client"), request.user)
        if case_id:
            qs = qs.filter(pk=case_id)
        cases = list(qs[:500])
        if fmt == "xlsx":
            return self._excel(cases)
        return self._pdf(cases)

    def _excel(self, cases):
        wb = Workbook()
        ws = wb.active
        ws.title = "Cases"
        ws.append(
            [
                "Title",
                "Number",
                "Year",
                "Court",
                "Stage",
                "Next Date",
                "Status",
                "Client",
            ]
        )
        for c in cases:
            ws.append(
                [
                    c.title,
                    c.case_number,
                    c.year,
                    c.court.name if c.court_id else "",
                    c.current_stage.name if c.current_stage_id else "",
                    c.next_hearing_date.isoformat() if c.next_hearing_date else "",
                    c.status,
                    c.client.name if c.client_id else "",
                ]
            )
        buf = BytesIO()
        wb.save(buf)
        resp = HttpResponse(
            buf.getvalue(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        resp["Content-Disposition"] = 'attachment; filename="e-wakeel-cases.xlsx"'
        return resp

    def _pdf(self, cases):
        buf = BytesIO()
        pdf = canvas.Canvas(buf, pagesize=A4)
        width, height = A4
        y = height - 40
        pdf.setFont("Helvetica-Bold", 14)
        pdf.drawString(40, y, "e-Wakeel Case Status Report")
        y -= 20
        pdf.setFont("Helvetica", 9)
        pdf.drawString(40, y, f"Generated {timezone.localtime().strftime('%d %b %Y %H:%M')} Asia/Karachi")
        y -= 24
        for c in cases:
            if y < 60:
                pdf.showPage()
                y = height - 40
                pdf.setFont("Helvetica", 9)
            line = f"{c.title} | {c.case_number}/{c.year or ''} | {c.status} | Next: {c.next_hearing_date or '—'}"
            pdf.drawString(40, y, line[:110])
            y -= 14
            if c.court_id:
                pdf.drawString(50, y, f"Court: {c.court.name} | Stage: {c.current_stage.name if c.current_stage_id else '—'}")
                y -= 16
        pdf.save()
        resp = HttpResponse(buf.getvalue(), content_type="application/pdf")
        resp["Content-Disposition"] = 'attachment; filename="e-wakeel-cases.pdf"'
        return resp
