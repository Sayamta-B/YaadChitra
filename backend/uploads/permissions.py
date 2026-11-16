from rest_framework.permissions import BasePermission
from events.models import EventGuest


class IsGuestOrOrganizer(BasePermission):
    def has_permission(self, request, view):
        user = request.user

        return (
            isinstance(user, EventGuest)
            or user.is_authenticated
        )