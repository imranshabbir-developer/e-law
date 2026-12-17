"""
One-command local setup after cloning on a new machine.

Use this instead of dumping/restoring a database:
  - Migrations create the schema (tables/columns)
  - Seeders create reference + demo data (Punjab courts, users, sample cases)

  python manage.py bootstrap_local
"""

from django.core.management import call_command
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = (
        "Migrate schema + seed master/demo data + reminder schedule. "
        "Safe to re-run (seeders upsert)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--skip-demo",
            action="store_true",
            help="Only migrate + master data (no demo firm/users/cases)",
        )
        parser.add_argument(
            "--skip-migrate",
            action="store_true",
            help="Skip migrate (only reseed)",
        )

    def handle(self, *args, **options):
        if not options["skip_migrate"]:
            self.stdout.write(self.style.NOTICE("1/4 Applying migrations…"))
            call_command("migrate", interactive=False, verbosity=1)
        else:
            self.stdout.write("Skipping migrations.")

        self.stdout.write(self.style.NOTICE("2/4 Seeding master data (Punjab courts, stages…)…"))
        call_command("seed_master_data")

        if options["skip_demo"]:
            self.stdout.write("Skipping demo data.")
        else:
            self.stdout.write(self.style.NOTICE("3/4 Seeding demo firm, users, and sample cases…"))
            call_command("seed_demo_data")

        self.stdout.write(self.style.NOTICE("4/4 Setting reminder schedule…"))
        call_command("setup_reminder_schedule")

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS("Local database is ready."))
        self.stdout.write("Logins (after demo seed):")
        self.stdout.write("  superadmin / Admin@12345")
        self.stdout.write("  firm_admin / Demo@12345   (mimranshabbir.developer@gmail.com)")
        self.stdout.write("  junior1, junior2, munshi1, client1, client_co / Demo@12345")
        self.stdout.write("")
        self.stdout.write("Start API:  python manage.py runserver 8000")
