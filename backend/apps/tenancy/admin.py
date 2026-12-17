from django.contrib import admin

from .models import Firm


@admin.register(Firm)
class FirmAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "status", "plan", "subscription_status", "created_at")
    list_filter = ("status", "subscription_status", "plan")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}
