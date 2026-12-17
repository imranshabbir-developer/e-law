from django.core.management.base import BaseCommand
from django_celery_beat.models import CrontabSchedule, PeriodicTask


class Command(BaseCommand):
    help = "Schedule hearing reminder Celery beat task (Asia/Karachi mornings)"

    def handle(self, *args, **options):
        schedule, _ = CrontabSchedule.objects.get_or_create(
            minute="0",
            hour="7",
            day_of_week="*",
            day_of_month="*",
            month_of_year="*",
            timezone="Asia/Karachi",
        )
        PeriodicTask.objects.update_or_create(
            name="hearing-reminders-morning",
            defaults={
                "crontab": schedule,
                "task": "apps.notifications.tasks.send_hearing_reminders",
                "enabled": True,
            },
        )
        self.stdout.write(self.style.SUCCESS("Reminder schedule ready (07:00 Asia/Karachi)."))
