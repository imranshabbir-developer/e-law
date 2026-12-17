from django.contrib import admin

from .models import MatterIntake


@admin.register(MatterIntake)
class MatterIntakeAdmin(admin.ModelAdmin):
    list_display = (
        "prospective_name",
        "firm",
        "status",
        "conflict_result",
        "assigned_advocate",
        "converted_case",
        "created_at",
    )
    list_filter = ("status", "conflict_result", "firm")
    search_fields = ("prospective_name", "phone", "opposing_party")
