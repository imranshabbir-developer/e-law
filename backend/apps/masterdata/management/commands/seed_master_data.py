from django.core.management.base import BaseCommand

from apps.masterdata.models import (
    CaseCategory,
    CaseStage,
    CaseType,
    Court,
    CourtLevel,
    DisposalResult,
    District,
    HearingOutcome,
    Province,
)

PUNJAB_DISTRICTS = [
    "Lahore",
    "Rawalpindi",
    "Multan",
    "Faisalabad",
    "Gujranwala",
    "Sialkot",
    "Bahawalpur",
    "Sargodha",
    "Sahiwal",
    "Sheikhupura",
    "Gujrat",
    "Jhelum",
    "Kasur",
    "Okara",
    "Vehari",
    "Khanewal",
    "Dera Ghazi Khan",
    "Muzaffargarh",
    "Rahim Yar Khan",
    "Attock",
    "Chakwal",
    "Mianwali",
    "Bhakkar",
    "Jhang",
    "Toba Tek Singh",
    "Nankana Sahib",
    "Hafizabad",
    "Mandi Bahauddin",
    "Narowal",
    "Pakpattan",
    "Lodhran",
    "Rajanpur",
    "Chiniot",
    "Layyah",
]

STAGES = {
    "civil": [
        "Institution",
        "Summons/Service",
        "Written Statement",
        "Replication",
        "Issues",
        "Plaintiff Evidence",
        "Defendant Evidence",
        "Final Arguments",
        "Judgment",
        "Decree",
        "Execution",
    ],
    "criminal": [
        "FIR",
        "Bail",
        "Investigation",
        "Challan",
        "Copies to Accused",
        "Charge",
        "Prosecution Evidence",
        "Statement u/s 342 CrPC",
        "Defence Evidence",
        "Final Arguments",
        "Judgment",
    ],
    "family": [
        "Institution",
        "Notice",
        "Written Statement",
        "Pre-trial Reconciliation",
        "Issues",
        "Evidence",
        "Post-trial Reconciliation",
        "Arguments",
        "Judgment",
        "Execution",
    ],
    "writ": [
        "Filing",
        "Office Objections",
        "Motion Hearing",
        "Notice",
        "Report & Parawise Comments",
        "Rejoinder",
        "Arguments",
        "Judgment",
    ],
    "appeal": [
        "Filing",
        "Admission/Leave",
        "Notice",
        "Record Called",
        "Arguments",
        "Judgment",
    ],
}

HEARING_OUTCOMES = [
    ("Heard", "heard"),
    ("Adjourned", "adjourned"),
    ("Part Heard", "part_heard"),
    ("Order Passed", "order_passed"),
    ("Judge on Leave", "judge_on_leave"),
    ("Lawyers' Strike", "lawyers_strike"),
    ("Not Reached", "not_reached"),
    ("Disposed", "disposed"),
]

DISPOSAL_RESULTS = [
    ("Decreed", "decreed"),
    ("Dismissed", "dismissed"),
    ("Dismissed for Non-prosecution", "dismissed_np"),
    ("Ex parte", "ex_parte"),
    ("Compromised", "compromised"),
    ("Withdrawn", "withdrawn"),
    ("Convicted", "convicted"),
    ("Acquitted", "acquitted"),
    ("Allowed", "allowed"),
    ("Remanded", "remanded"),
    ("Transferred", "transferred"),
]


class Command(BaseCommand):
    help = "Seed Punjab master data, stages, outcomes and disposal results"

    def handle(self, *args, **options):
        punjab, _ = Province.objects.get_or_create(code="PB", defaults={"name": "Punjab"})
        for name in PUNJAB_DISTRICTS:
            District.objects.get_or_create(province=punjab, name=name)

        levels = [
            ("Lahore High Court", "lhc", 1),
            ("District & Sessions Courts", "sessions", 2),
            ("Civil Courts", "civil", 3),
            ("Magistrate Courts", "magistrate", 4),
            ("Family Courts", "family", 5),
            ("Special Courts & Tribunals", "special", 6),
        ]
        level_map = {}
        for name, code, order in levels:
            obj, _ = CourtLevel.objects.get_or_create(
                code=code, defaults={"name": name, "sort_order": order}
            )
            level_map[code] = obj

        courts = [
            ("Lahore High Court — Principal Seat Lahore", "lhc", "Lahore", "Lahore"),
            ("Lahore High Court — Bench Multan", "lhc", "Multan", "Multan"),
            ("Lahore High Court — Bench Rawalpindi", "lhc", "Rawalpindi", "Rawalpindi"),
            ("Lahore High Court — Bench Bahawalpur", "lhc", "Bahawalpur", "Bahawalpur"),
            ("District & Sessions Court Lahore", "sessions", "Lahore", "Lahore"),
            ("District & Sessions Court Rawalpindi", "sessions", "Rawalpindi", "Rawalpindi"),
            ("District & Sessions Court Multan", "sessions", "Multan", "Multan"),
            ("District & Sessions Court Faisalabad", "sessions", "Faisalabad", "Faisalabad"),
            ("District & Sessions Court Gujranwala", "sessions", "Gujranwala", "Gujranwala"),
            ("District & Sessions Court Sialkot", "sessions", "Sialkot", "Sialkot"),
            ("District & Sessions Court Bahawalpur", "sessions", "Bahawalpur", "Bahawalpur"),
            ("Civil Courts Lahore", "civil", "Lahore", "Lahore"),
            ("Civil Courts Rawalpindi", "civil", "Rawalpindi", "Rawalpindi"),
            ("Civil Courts Multan", "civil", "Multan", "Multan"),
            ("Civil Courts Faisalabad", "civil", "Faisalabad", "Faisalabad"),
            ("Magistrate Courts Lahore", "magistrate", "Lahore", "Lahore"),
            ("Magistrate Courts Rawalpindi", "magistrate", "Rawalpindi", "Rawalpindi"),
            ("Magistrate Courts Multan", "magistrate", "Multan", "Multan"),
            ("Family Courts Lahore", "family", "Lahore", "Lahore"),
            ("Family Courts Rawalpindi", "family", "Rawalpindi", "Rawalpindi"),
            ("Family Courts Multan", "family", "Multan", "Multan"),
            ("Banking Court Lahore", "special", "Lahore", "Lahore"),
            ("Labour Court Lahore", "special", "Lahore", "Lahore"),
            ("Consumer Court Lahore", "special", "Lahore", "Lahore"),
            ("Anti-Terrorism Court Lahore", "special", "Lahore", "Lahore"),
            ("Accountability Court Lahore", "special", "Lahore", "Lahore"),
            ("Special Court (CNS) Lahore", "special", "Lahore", "Lahore"),
            ("Service Tribunal Punjab", "special", "Lahore", "Lahore"),
        ]

        for name, level_code, district_name, city in courts:
            district = District.objects.filter(province=punjab, name=district_name).first()
            Court.objects.get_or_create(
                name=name,
                court_level=level_map[level_code],
                province=punjab,
                defaults={"district": district, "city": city},
            )

        categories = [
            ("Civil", "civil", False),
            ("Criminal", "criminal", True),
            ("Family", "family", False),
            ("Writ", "writ", False),
            ("Appeal/Revision", "appeal", False),
            ("Rent", "rent", False),
            ("Labour", "labour", False),
            ("Banking", "banking", False),
            ("Consumer", "consumer", False),
            ("Service", "service", False),
        ]
        # Extra configurable stage sets for tribunals / special forums
        STAGES.update(
            {
                "rent": [
                    "Institution",
                    "Notice",
                    "Written Statement",
                    "Evidence",
                    "Arguments",
                    "Judgment",
                    "Execution",
                ],
                "labour": [
                    "Filing",
                    "Notice",
                    "Reply",
                    "Issues / Framing",
                    "Evidence",
                    "Arguments",
                    "Award / Judgment",
                ],
                "banking": [
                    "Institution",
                    "Summon / Notice",
                    "Leave to Defend",
                    "Evidence",
                    "Arguments",
                    "Judgment",
                    "Execution",
                ],
                "consumer": [
                    "Filing",
                    "Admission",
                    "Notice",
                    "Written Statement",
                    "Evidence",
                    "Arguments",
                    "Order",
                    "Execution",
                ],
                "service": [
                    "Filing",
                    "Office Scrutiny",
                    "Notice",
                    "Reply",
                    "Arguments",
                    "Judgment",
                ],
            }
        )

        cat_map = {}
        for name, code, is_criminal in categories:
            obj, _ = CaseCategory.objects.get_or_create(
                code=code, defaults={"name": name, "is_criminal": is_criminal}
            )
            cat_map[code] = obj

        for code, names in STAGES.items():
            cat = cat_map[code]
            for i, stage_name in enumerate(names, start=1):
                CaseStage.objects.get_or_create(
                    category=cat,
                    code=f"{code}_{i}",
                    defaults={"name": stage_name, "sort_order": i},
                )

        for name, code in [
            ("Suit", "suit"),
            ("Appeal", "appeal_type"),
            ("Revision", "revision"),
            ("Writ", "writ_type"),
            ("Bail", "bail"),
        ]:
            CaseType.objects.get_or_create(code=code, defaults={"name": name})

        for name, code in HEARING_OUTCOMES:
            HearingOutcome.objects.get_or_create(code=code, defaults={"name": name})
        for name, code in DISPOSAL_RESULTS:
            DisposalResult.objects.get_or_create(code=code, defaults={"name": name})

        self.stdout.write(self.style.SUCCESS("Master data seeded."))
