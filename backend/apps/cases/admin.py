from django.contrib import admin

from .models import Case, Hearing, MiscApplication, Notice, NoticeAttempt, Party


class PartyInline(admin.TabularInline):
    model = Party
    extra = 0


class NoticeAttemptInline(admin.TabularInline):
    model = NoticeAttempt
    extra = 0


@admin.register(Case)
class CaseAdmin(admin.ModelAdmin):
    list_display = ("title", "firm", "case_number", "year", "status", "next_hearing_date")
    list_filter = ("status", "firm", "category")
    search_fields = ("title", "case_number", "office_file_number", "fir_number")
    inlines = [PartyInline]


@admin.register(Notice)
class NoticeAdmin(admin.ModelAdmin):
    list_display = ("issued_to", "case", "issue_date", "served_status", "service_mode")
    list_filter = ("served_status", "service_mode")
    inlines = [NoticeAttemptInline]


admin.site.register(Hearing)
admin.site.register(MiscApplication)
admin.site.register(NoticeAttempt)
