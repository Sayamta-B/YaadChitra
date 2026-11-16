from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from .models import EventGuest


class GuestTokenAuthentication(BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get('Authorization')

        if not auth_header or not auth_header.startswith('Guest '):
            return None

        token = auth_header.split(' ', 1)[1]

        try:
            guest = EventGuest.objects.get(access_token=token)
        except EventGuest.DoesNotExist:
            raise AuthenticationFailed("Invalid guest access token.")

        return (guest, guest)

    def authenticate_header(self, request):
        return 'Guest'