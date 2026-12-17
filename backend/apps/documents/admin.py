from django.contrib import admin

from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ("title", "firm", "case", "visibility", "category", "uploaded_by", "created_at")
    list_filter = ("visibility", "firm")
    search_fields = ("title", "category", "notes")
