from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/tenancy/", include("apps.tenancy.urls")),
    path("api/masterdata/", include("apps.masterdata.urls")),
    path("api/clients/", include("apps.clients.urls")),
    path("api/cases/", include("apps.cases.urls")),
    path("api/diary/", include("apps.diary.urls")),
    path("api/notifications/", include("apps.notifications.urls")),
    path("api/audit/", include("apps.audit.urls")),
    path("api/reports/", include("apps.reports.urls")),
    path("api/intake/", include("apps.intake.urls")),
    path("api/billing/", include("apps.billing.urls")),
    path("api/documents/", include("apps.documents.urls")),
    path("api/tasks/", include("apps.tasks.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
