from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    list_display = ("username", "email", "role", "firm", "is_active", "must_change_password")
    list_filter = ("role", "is_active", "firm")
    search_fields = ("username", "email", "first_name", "last_name")
    fieldsets = DjangoUserAdmin.fieldsets + (
        ("e-Wakeel", {"fields": ("role", "firm", "phone", "must_change_password", "email_verified")}),
    )
    add_fieldsets = DjangoUserAdmin.add_fieldsets + (
        ("e-Wakeel", {"fields": ("role", "firm", "email", "phone")}),
    )
