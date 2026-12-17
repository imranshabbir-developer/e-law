from django.http import JsonResponse

from apps.tenancy.models import FirmStatus


class FirmStatusMiddleware:
    """Block authenticated firm users when their firm is suspended."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        user = getattr(request, "user", None)
        if user and user.is_authenticated and user.firm_id:
            firm = user.firm
            if firm and firm.status == FirmStatus.SUSPENDED:
                return JsonResponse(
                    {"detail": "Firm account is suspended.", "code": "firm_suspended"},
                    status=403,
                )
        return self.get_response(request)
