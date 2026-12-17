from datetime import date, datetime

from django.core.management.base import BaseCommand

from apps.notifications.tasks import send_hearing_reminders


class Command(BaseCommand):
    help = "Send branded day-before hearing / report / reply reminder emails now"

    def add_arguments(self, parser):
        parser.add_argument(
            "--date",
            type=str,
            default="",
            help="Target hearing/due date YYYY-MM-DD (default: tomorrow Asia/Karachi)",
        )
        parser.add_argument(
            "--no-email",
            action="store_true",
            help="Only create in-app notifications",
        )

    def handle(self, *args, **options):
        target = None
        raw = (options.get("date") or "").strip()
        if raw:
            target = date.fromisoformat(raw)
        result = send_hearing_reminders(
            target_date=target.isoformat() if target else None,
            send_email=not options["no_email"],
        )
        self.stdout.write(self.style.SUCCESS(f"Reminders processed at {datetime.now().isoformat()}"))
        self.stdout.write(str(result))
