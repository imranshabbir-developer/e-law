"""Cross-role sync + module coverage smoke for e-Wakeel Phase 2+."""
import os
import sys

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.local")
django.setup()

from django.test import override_settings
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.billing.models import FeeAgreement, Invoice
from apps.cases.models import Case, Notice
from apps.intake.models import MatterIntake
from apps.tasks.models import FirmTask

PASS = 0
FAIL = 0


def check(label: str, ok: bool, detail: str = ""):
    global PASS, FAIL
    if ok:
        PASS += 1
        print(f"  OK  {label}" + (f" — {detail}" if detail else ""))
    else:
        FAIL += 1
        print(f" FAIL {label}" + (f" — {detail}" if detail else ""))


def main():
    firm_admin = User.objects.get(username="firm_admin")
    check(
        "firm_admin display name",
        firm_admin.get_full_name() == "Imran Shabbir",
        firm_admin.get_full_name(),
    )
    check("firm_admin email", "imranshabbir" in firm_admin.email.lower())

    with override_settings(ALLOWED_HOSTS=["*"]):
        api = APIClient()

        # --- Firm admin: full OS surface ---
        api.force_authenticate(user=firm_admin)
        admin_paths = [
            ("/api/cases/dashboard/", 200),
            ("/api/diary/today/", 200),
            ("/api/cases/?page_size=5", 200),
            ("/api/intake/", 200),
            ("/api/billing/dashboard/", 200),
            ("/api/billing/agreements/", 200),
            ("/api/billing/invoices/", 200),
            ("/api/billing/expenses/", 200),
            ("/api/documents/", 200),
            ("/api/tasks/", 200),
            ("/api/tasks/kpis/juniors/", 200),
            ("/api/clients/accounts/", 200),
            ("/api/auth/staff/", 200),
            ("/api/auth/me/", 200),
        ]
        print("\n[firm_admin]")
        for path, code in admin_paths:
            r = api.get(path)
            check(path, r.status_code == code, str(r.status_code))

        me = api.get("/api/auth/me/").data
        check("me name is Imran Shabbir", f"{me.get('first_name')} {me.get('last_name')}" == "Imran Shabbir")
        dash = api.get("/api/cases/dashboard/").data
        check("dashboard has live charts", isinstance(dash.get("charts"), dict) and "by_status" in dash["charts"])
        check("dashboard active_cases is int from DB", isinstance(dash.get("active_cases"), int))

        cases = api.get("/api/cases/?page_size=50").data.get("results") or []
        check("cases list non-empty (seeded)", len(cases) > 0, str(len(cases)))
        case_ids_admin = {c["id"] for c in cases}

        intakes = api.get("/api/intake/").data.get("results") or []
        check("intake pipeline from DB", len(intakes) >= 1)

        billing = api.get("/api/billing/dashboard/").data
        check("billing dashboard dynamic totals", "outstanding" in billing and "payments_total" in billing)

        # --- Junior: same firm cases, no billing ---
        junior = User.objects.get(username="junior1")
        api.force_authenticate(user=junior)
        print("\n[junior1]")
        r = api.get("/api/cases/?page_size=50")
        check("junior cases 200", r.status_code == 200)
        case_ids_junior = {c["id"] for c in (r.data.get("results") or [])}
        # Juniors may be scoped to assigned cases — should overlap firm cases
        check(
            "junior sees firm-scoped cases (subset or equal)",
            case_ids_junior.issubset(case_ids_admin) and len(case_ids_junior) >= 0,
            f"junior={len(case_ids_junior)} admin={len(case_ids_admin)}",
        )
        check("junior blocked from billing", api.get("/api/billing/dashboard/").status_code == 403)
        check("junior can list tasks", api.get("/api/tasks/").status_code == 200)
        check("junior can list intake", api.get("/api/intake/").status_code == 200)
        check("junior can list documents", api.get("/api/documents/").status_code == 200)
        check("junior diary today", api.get("/api/diary/today/").status_code == 200)
        jd = api.get("/api/cases/dashboard/").data
        check("junior dashboard dynamic", isinstance(jd.get("active_cases"), int))

        # --- Munshi ---
        munshi = User.objects.get(username="munshi1")
        api.force_authenticate(user=munshi)
        print("\n[munshi1]")
        check("munshi cases", api.get("/api/cases/").status_code == 200)
        check("munshi diary", api.get("/api/diary/today/").status_code == 200)
        check("munshi blocked billing", api.get("/api/billing/dashboard/").status_code == 403)
        check("munshi tasks", api.get("/api/tasks/").status_code == 200)

        # --- Client: portal only, no fees ---
        client = User.objects.get(username="client1")
        api.force_authenticate(user=client)
        print("\n[client1]")
        check("client blocked firm cases list", api.get("/api/cases/").status_code in (403, 401))
        check("client blocked billing", api.get("/api/billing/dashboard/").status_code == 403)
        check("client blocked intake", api.get("/api/intake/").status_code in (403, 401))
        portal = api.get("/api/clients/portal/cases/")
        check("client portal cases", portal.status_code == 200)
        portal_cases = portal.data.get("results") or []
        check("client portal has cases", len(portal_cases) >= 1, str(len(portal_cases)))
        # Portal case IDs must be subset of firm cases
        portal_ids = {c["id"] for c in portal_cases}
        check(
            "client portal cases are firm cases (shared data)",
            portal_ids.issubset(case_ids_admin),
            f"portal={portal_ids}",
        )
        if portal_cases:
            detail = api.get(f"/api/clients/portal/cases/{portal_cases[0]['id']}/")
            check("portal detail has timeline", detail.status_code == 200 and "timeline" in detail.data)
            # No fee fields on portal detail
            blob = str(detail.data).lower()
            check(
                "portal detail has no fee/invoice leakage",
                "invoice" not in blob and "fee_agreement" not in blob and "payment" not in blob,
            )
        check("client portal documents", api.get("/api/documents/portal/").status_code == 200)
        pd = api.get("/api/clients/portal/dashboard/").data
        check("client dashboard dynamic totals", isinstance(pd.get("total"), int) or isinstance(pd.get("active"), int))

        # --- Cross-module write visibility (admin creates task → junior sees if assigned) ---
        print("\n[cross-module write sync]")
        api.force_authenticate(user=firm_admin)
        sample = Case.objects.filter(firm=firm_admin.firm).first()
        create = api.post(
            "/api/tasks/",
            {
                "title": "E2E sync task",
                "description": "Created by firm_admin for sync check",
                "priority": "normal",
                "status": "todo",
                "assignee": junior.id,
                "case": sample.id if sample else None,
            },
            format="json",
        )
        check("admin creates task", create.status_code in (200, 201), str(create.status_code))
        task_id = create.data.get("id") if create.status_code in (200, 201) else None
        api.force_authenticate(user=junior)
        tasks = api.get("/api/tasks/").data.get("results") or []
        check(
            "junior sees admin-created assigned task",
            task_id is not None and any(t["id"] == task_id for t in tasks),
            str(task_id),
        )
        if task_id:
            api.force_authenticate(user=firm_admin)
            api.delete(f"/api/tasks/{task_id}/")

        # DB consistency across modules for same firm
        print("\n[DB firm consistency]")
        firm_id = firm_admin.firm_id
        check("cases belong to firm", Case.objects.filter(firm_id=firm_id).exists())
        check("intakes belong to firm", MatterIntake.objects.filter(firm_id=firm_id).exists())
        check("fee agreements belong to firm", FeeAgreement.objects.filter(firm_id=firm_id).exists())
        check("invoices belong to firm", Invoice.objects.filter(firm_id=firm_id).exists())
        check("tasks belong to firm", FirmTask.objects.filter(firm_id=firm_id).exists())
        check("notices exist on firm cases", Notice.objects.filter(case__firm_id=firm_id).exists())

    print(f"\n=== RESULT: {PASS} passed, {FAIL} failed ===")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
