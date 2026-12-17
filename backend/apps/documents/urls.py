from django.urls import path

from .views import ClientPortalDocumentsView, DocumentDetailView, DocumentListCreateView

urlpatterns = [
    path("", DocumentListCreateView.as_view(), name="documents"),
    path("portal/", ClientPortalDocumentsView.as_view(), name="portal-documents"),
    path("<int:pk>/", DocumentDetailView.as_view(), name="document-detail"),
]
