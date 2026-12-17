from django.contrib import admin

from .models import Case, Hearing, MiscApplication, Notice, Party


class PartyInline(admin.TabularInline):
    model = Party
    extra = 0


@admin.register(Case)
class CaseAdmin(admin.ModelAdmin):
    list_display = ("title", "firm", "case_number", "year", "status", "next_hearing_date")
    list_filter = ("status", "firm", "category")
    search_fields = ("title", "case_number", "office_file_number", "fir_number")
    inlines = [PartyInline]


admin.site.register(Hearing)
admin.site.register(Notice)
admin.site.register(MiscApplication)
