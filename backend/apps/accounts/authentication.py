from django.conf import settings
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication

from apps.tenancy.models import FirmStatus


class CookieJWTAuthentication(JWTAuthentication):
    def authenticate(self, request):
        header = self.get_header(request)
        if header is not None:
            result = super().authenticate(request)
        else:
            raw_token = request.COOKIES.get(settings.JWT_ACCESS_COOKIE_NAME)
            if not raw_token:
                return None
            validated_token = self.get_validated_token(raw_token)
            result = self.get_user(validated_token), validated_token

        if result is None:
            return None
        user, token = result
        if user.firm_id and user.firm.status == FirmStatus.SUSPENDED:
            raise AuthenticationFailed("Firm account is suspended.", code="firm_suspended")
        return user, token
