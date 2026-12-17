from django.contrib import admin

from .models import FirmTask


@admin.register(FirmTask)
class FirmTaskAdmin(admin.ModelAdmin):
    list_display = ("title", "firm", "status", "priority", "assignee", "due_date", "case")
    list_filter = ("status", "priority", "firm")
    search_fields = ("title", "description")
