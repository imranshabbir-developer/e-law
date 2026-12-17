from datetime import date, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User, UserRole
from apps.accounts.permissions_catalog import apply_default_permissions
from apps.cases.models import Case, CasePriority, Hearing, Party, PartySide
from apps.clients.models import AccessScope, ClientAccount, ClientAccountType, ClientUser
from apps.masterdata.models import (
    CaseCategory,
    CaseStage,
    Court,
    CourtLevel,
    District,
    HearingOutcome,
    Province,
)
from apps.tenancy.models import Firm, FirmStatus, SubscriptionStatus


DEMO_PASSWORD = "Demo@12345"
HEARING_TARGET = date(2026, 12, 18)


class Command(BaseCommand):
    help = "Seed demo firm, all role users, clients and sample cases for end-to-end testing"

    @transaction.atomic
    def handle(self, *args, **options):
        from django.core.management import call_command

        call_command("seed_master_data")

        superadmin, _ = User.objects.get_or_create(
            username="superadmin",
            defaults={
                "email": "platform.admin@e-wakeel.demo",
                "role": UserRole.SUPER_ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "first_name": "Platform",
                "last_name": "Admin",
            },
        )
        superadmin.email = "platform.admin@e-wakeel.demo"
        superadmin.set_password("Admin@12345")
        superadmin.role = UserRole.SUPER_ADMIN
        superadmin.is_staff = True
        superadmin.is_superuser = True
        superadmin.save()
        apply_default_permissions(superadmin, force=True)

        firm, _ = Firm.objects.get_or_create(
            slug="malik-associates",
            defaults={
                "name": "Malik & Associates",
                "status": FirmStatus.ACTIVE,
                "subscription_status": SubscriptionStatus.TRIAL,
                "plan": "free",
                "phone": "042-35789000",
                "address": "Gulberg III, Lahore",
                "province_default": "Punjab",
                "trial_ends_at": timezone.now() + timedelta(days=365),
            },
        )

        def upsert_user(username, email, role, first, last, phone=""):
            user, _created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": email,
                    "role": role,
                    "firm": firm,
                    "first_name": first,
                    "last_name": last,
                    "phone": phone,
                },
            )
            # Keep email unique if another user already holds it
            clash = User.objects.filter(email__iexact=email).exclude(pk=user.pk).first()
            if clash:
                clash.email = f"legacy.{clash.username}@e-wakeel.demo"
                clash.save(update_fields=["email", "updated_at"])
            user.email = email
            user.role = role
            user.firm = firm
            user.first_name = first
            user.last_name = last
            user.phone = phone
            user.is_active = True
            user.set_password(DEMO_PASSWORD)
            user.save()
            apply_default_permissions(user, force=True)
            return user

        admin = upsert_user(
            "firm_admin",
            "mimranshabbir.developer@gmail.com",
            UserRole.FIRM_ADMIN,
            "Imran",
            "Shabbir",
            "0300-1111111",
        )
        junior = upsert_user(
            "junior1",
            "sara.khan.advocate@example.com",
            UserRole.JUNIOR,
            "Sara",
            "Khan",
            "0300-2222222",
        )
        junior2 = upsert_user(
            "junior2",
            "hamza.raza.advocate@example.com",
            UserRole.JUNIOR,
            "Hamza",
            "Raza",
            "0300-3333333",
        )
        munshi = upsert_user(
            "munshi1",
            "imtiaz.ali.clerk@example.com",
            UserRole.MUNSHI,
            "Imtiaz",
            "Ali",
            "0300-4444444",
        )

        individual = ClientAccount.objects.filter(firm=firm, name="Bilal Hussain").first()
        if not individual:
            individual = ClientAccount.objects.create(
                firm=firm,
                account_type=ClientAccountType.INDIVIDUAL,
                name="Bilal Hussain",
                phone="0321-5556677",
                cnic_or_ntn="35202-1234567-1",
                address="Model Town, Lahore",
            )
        company = ClientAccount.objects.filter(firm=firm, name="Punjab Traders (Pvt) Ltd").first()
        if not company:
            company = ClientAccount.objects.create(
                firm=firm,
                account_type=ClientAccountType.COMPANY,
                name="Punjab Traders (Pvt) Ltd",
                phone="042-1112233",
                cnic_or_ntn="1234567-8",
                address="Ferozepur Road, Lahore",
            )

        client_user = upsert_user(
            "client1",
            "bilal.hussain.client@example.com",
            UserRole.CLIENT,
            "Bilal",
            "Hussain",
            "0321-5556677",
        )
        ClientUser.objects.update_or_create(
            user=client_user,
            defaults={
                "client_account": individual,
                "access_scope": AccessScope.ALL,
                "is_active": True,
            },
        )
        company_user = upsert_user(
            "client_co",
            "legal.punjabtraders@example.com",
            UserRole.CLIENT,
            "Nadia",
            "Iqbal",
            "0300-7778888",
        )
        ClientUser.objects.update_or_create(
            user=company_user,
            defaults={
                "client_account": company,
                "access_scope": AccessScope.ALL,
                "is_active": True,
            },
        )

        province = Province.objects.get(code="PB")
        district = District.objects.get(province=province, name="Lahore")
        civil_cat = CaseCategory.objects.get(code="civil")
        criminal_cat = CaseCategory.objects.get(code="criminal")
        family_cat = CaseCategory.objects.get(code="family")
        writ_cat = CaseCategory.objects.get(code="writ")
        civil_stage = CaseStage.objects.filter(category=civil_cat).order_by("sort_order").first()
        criminal_stage = CaseStage.objects.filter(category=criminal_cat, code="criminal_2").first()
        family_stage = CaseStage.objects.filter(category=family_cat).order_by("sort_order").first()
        writ_stage = CaseStage.objects.filter(category=writ_cat).order_by("sort_order").first()
        civil_court = Court.objects.filter(name="Civil Courts Lahore").first()
        sessions = Court.objects.filter(name="District & Sessions Court Lahore").first()
        family_court = Court.objects.filter(name="Family Courts Lahore").first()
        lhc = Court.objects.filter(name__startswith="Lahore High Court — Principal").first()
        adjourned = HearingOutcome.objects.filter(code="adjourned").first()
        heard = HearingOutcome.objects.filter(code="heard").first()

        today = timezone.localdate()

        samples = [
            {
                "title": "Bilal Hussain vs City Housing Authority",
                "number": "CS-124",
                "year": 2026,
                "category": civil_cat,
                "stage": civil_stage,
                "court": civil_court,
                "level": civil_court.court_level if civil_court else CourtLevel.objects.first(),
                "advocate": junior,
                "client": individual,
                "next": HEARING_TARGET,
                "side": "Plaintiff",
                "parties": [
                    ("our", "Bilal Hussain", "Plaintiff"),
                    ("opposite", "City Housing Authority", "Defendant"),
                ],
                "purpose": "For plaintiff evidence",
                "report_due": HEARING_TARGET,
                "report_note": "Submit evidence report & witness list",
            },
            {
                "title": "State vs Imran Qureshi",
                "number": "FIR-89",
                "year": 2026,
                "category": criminal_cat,
                "stage": criminal_stage or CaseStage.objects.filter(category=criminal_cat).first(),
                "court": sessions,
                "level": sessions.court_level if sessions else CourtLevel.objects.first(),
                "advocate": junior,
                "client": individual,
                "next": HEARING_TARGET,
                "side": "Accused",
                "fir": "89/2026",
                "parties": [
                    ("our", "Imran Qureshi", "Accused"),
                    ("opposite", "The State", "Prosecution"),
                ],
                "purpose": "Bail arguments",
                "criminal": True,
                "reply_due": HEARING_TARGET,
                "reply_note": "File reply to prosecution objections",
            },
            {
                "title": "Ayesha Bibi vs Khalid Mehmood",
                "number": "FAM-45",
                "year": 2026,
                "category": family_cat,
                "stage": family_stage,
                "court": family_court,
                "level": family_court.court_level if family_court else CourtLevel.objects.first(),
                "advocate": junior2,
                "client": None,
                "next": HEARING_TARGET,
                "side": "Petitioner",
                "parties": [
                    ("our", "Ayesha Bibi", "Petitioner"),
                    ("opposite", "Khalid Mehmood", "Respondent"),
                ],
                "purpose": "Pre-trial reconciliation",
                "report_due": HEARING_TARGET,
                "report_note": "Counsel report on reconciliation efforts",
            },
            {
                "title": "Punjab Traders vs Collector Customs",
                "number": "WP-210",
                "year": 2026,
                "category": writ_cat,
                "stage": writ_stage,
                "court": lhc,
                "level": lhc.court_level if lhc else CourtLevel.objects.first(),
                "advocate": admin,
                "client": company,
                "next": HEARING_TARGET,
                "side": "Petitioner",
                "parties": [
                    ("our", "Punjab Traders (Pvt) Ltd", "Petitioner"),
                    ("opposite", "Collector of Customs", "Respondent"),
                ],
                "purpose": "Motion hearing",
                "reply_due": HEARING_TARGET,
                "reply_note": "Submit para-wise comments on CMA",
            },
            {
                "title": "Malik Traders vs Habib Bank Ltd",
                "number": "CS-88",
                "year": 2025,
                "category": civil_cat,
                "stage": civil_stage,
                "court": civil_court,
                "level": civil_court.court_level if civil_court else CourtLevel.objects.first(),
                "advocate": junior2,
                "client": company,
                "next": today - timedelta(days=3),
                "side": "Plaintiff",
                "parties": [
                    ("our", "Malik Traders", "Plaintiff"),
                    ("opposite", "Habib Bank Ltd", "Defendant"),
                ],
                "purpose": "Written statement",
                "pending": True,
            },
        ]

        for s in samples:
            if not s["court"] or not s["stage"]:
                continue
            case = Case.objects.filter(
                firm=firm, title=s["title"], case_number=s["number"]
            ).first()
            if not case:
                case = Case(
                    firm=firm,
                    title=s["title"],
                    case_number=s["number"],
                    year=s["year"],
                    category=s["category"],
                    province=province,
                    district=district,
                    court_level=s["level"],
                    court=s["court"],
                    side_represented=s["side"],
                    client=s.get("client"),
                    assigned_advocate=s["advocate"],
                    assigned_munshi=munshi,
                    current_stage=s["stage"],
                    next_hearing_date=s["next"],
                    institution_date=today - timedelta(days=40),
                    office_file_number=f"OF-{s['number']}",
                    priority=CasePriority.NORMAL,
                    created_by=admin,
                    subject="Demo seeded matter for e-Wakeel testing.",
                )
                if s.get("criminal"):
                    case.fir_number = s.get("fir", "")
                    case.police_station = "Model Town"
                    case.sections_of_law = "337-A / 34 PPC"
                    case.custody_or_bail = "On bail"
                case.report_due_date = s.get("report_due")
                case.report_note = s.get("report_note", "")
                case.reply_due_date = s.get("reply_due")
                case.reply_note = s.get("reply_note", "")
                case.save()
                for side, name, role in s["parties"]:
                    Party.objects.create(
                        case=case,
                        side=PartySide.OUR if side == "our" else PartySide.OPPOSITE,
                        name=name,
                        role=role,
                    )
                Hearing.objects.create(
                    case=case,
                    hearing_date=today - timedelta(days=14),
                    stage=s["stage"],
                    proceedings="Previous date: matter called; adjourned for further proceedings.",
                    outcome=adjourned or heard,
                    next_date=s["next"],
                    next_purpose=s.get("purpose", ""),
                    client_note="Next date communicated to client.",
                    internal_note="Prepare file and witnesses.",
                    recorded_by=munshi,
                )
            else:
                case.next_hearing_date = s["next"]
                case.assigned_advocate = s["advocate"]
                case.assigned_munshi = munshi
                case.report_due_date = s.get("report_due")
                case.report_note = s.get("report_note", "")
                case.reply_due_date = s.get("reply_due")
                case.reply_note = s.get("reply_note", "")
                case.save(
                    update_fields=[
                        "next_hearing_date",
                        "assigned_advocate",
                        "assigned_munshi",
                        "report_due_date",
                        "report_note",
                        "reply_due_date",
                        "reply_note",
                        "updated_at",
                    ]
                )

        # Phase 2+ sample: intake, billing, tasks, notice attempts
        from apps.billing.models import Expense, FeeAgreement, FeeType, Invoice, Payment
        from apps.cases.models import Notice, NoticeAttempt, ServiceMode, ServedStatus
        from apps.intake.models import IntakeStatus, MatterIntake
        from apps.tasks.models import FirmTask, TaskPriority, TaskStatus

        sample_case = Case.objects.filter(firm=firm).order_by("id").first()
        client_acc = ClientAccount.objects.filter(firm=firm).first()
        MatterIntake.objects.get_or_create(
            firm=firm,
            prospective_name="Asif Mehmood (enquiry)",
            defaults={
                "phone": "0300-1112233",
                "opposing_party": "City Development Authority",
                "matter_summary": "Land acquisition compensation dispute — first consultation.",
                "status": IntakeStatus.CONSULTING,
                "assigned_advocate": junior,
                "created_by": admin,
                "expected_fee": 150000,
            },
        )
        if client_acc:
            agreement, _ = FeeAgreement.objects.get_or_create(
                firm=firm,
                title="Professional fee — demo retainer",
                client_account=client_acc,
                defaults={
                    "case": sample_case,
                    "fee_type": FeeType.RETAINER,
                    "total_amount": 200000,
                    "installment_count": 4,
                    "created_by": admin,
                    "notes": "Admin-only fee agreement (not shown on client portal).",
                },
            )
            invoice, _ = Invoice.objects.get_or_create(
                firm=firm,
                number=f"INV-{timezone.localdate().year}-0001",
                defaults={
                    "fee_agreement": agreement,
                    "case": sample_case,
                    "client_account": client_acc,
                    "issue_date": today,
                    "due_date": today + timedelta(days=15),
                    "amount": 50000,
                    "description": "First installment",
                    "created_by": admin,
                },
            )
            if not invoice.payments.exists():
                Payment.objects.create(
                    firm=firm,
                    invoice=invoice,
                    amount=25000,
                    paid_on=today,
                    method="bank",
                    reference="DEMO-TRX-1",
                    received_by=admin,
                )
                from apps.billing.serializers import refresh_invoice_status

                refresh_invoice_status(invoice)
            Expense.objects.get_or_create(
                firm=firm,
                case=sample_case,
                spent_on=today,
                description="Demo court fee",
                defaults={"amount": 2500, "category": "court_fee", "created_by": munshi},
            )
        if sample_case:
            notice, _ = Notice.objects.get_or_create(
                case=sample_case,
                issued_to="Opposite party",
                issue_date=today - timedelta(days=7),
                defaults={
                    "served_status": ServedStatus.PENDING,
                    "service_mode": ServiceMode.REGISTERED_POST,
                    "process_server": "Court process server",
                    "notes": "Summons issued for appearance.",
                },
            )
            NoticeAttempt.objects.get_or_create(
                notice=notice,
                attempt_date=today - timedelta(days=3),
                defaults={
                    "mode": ServiceMode.REGISTERED_POST,
                    "result": "Awaiting acknowledgment",
                    "recorded_by": munshi,
                },
            )
            FirmTask.objects.get_or_create(
                firm=firm,
                title="Prepare written statement draft",
                defaults={
                    "case": sample_case,
                    "description": "Draft WS and share with senior for review.",
                    "status": TaskStatus.TODO,
                    "priority": TaskPriority.HIGH,
                    "due_date": HEARING_TARGET,
                    "assignee": junior,
                    "created_by": admin,
                },
            )

        self.stdout.write(self.style.SUCCESS("Demo data ready."))
        self.stdout.write(f"Hearing / report / reply target date: {HEARING_TARGET.isoformat()}")
        self.stdout.write("")
        self.stdout.write("Login credentials (password for firm users: Demo@12345)")
        self.stdout.write("  superadmin / Admin@12345")
        self.stdout.write("  firm_admin / Demo@12345  → mimranshabbir.developer@gmail.com")
        self.stdout.write("  junior1 / Demo@12345     → sara.khan.advocate@example.com")
        self.stdout.write("  junior2 / Demo@12345     → hamza.raza.advocate@example.com")
        self.stdout.write("  munshi1 / Demo@12345     → imtiaz.ali.clerk@example.com")
        self.stdout.write("  client1 / Demo@12345     → bilal.hussain.client@example.com")
        self.stdout.write("  client_co / Demo@12345   → legal.punjabtraders@example.com")
