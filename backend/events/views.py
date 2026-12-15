from django.db.models import Count, Q
from django.shortcuts import render
from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.permissions import IsAuthenticated, AllowAny

from .models import Event, EventGuest
from .serializers import EventSerializer, EventGuestSerializer, GuestRegistrationSerializer


def with_event_counts(queryset):
    """Annotate upload/guest counts for EventSerializer.

    `distinct=True` is required on every Count: joining both reverse
    relations (uploads and guests) in one query would otherwise multiply
    each count by the size of the other relation.
    """
    return queryset.annotate(
        uploads_count=Count(
            'uploads',
            filter=Q(uploads__is_deleted=False),
            distinct=True,
        ),
        guests_count=Count('guests', distinct=True),
        pending_uploads_count=Count(
            'uploads',
            filter=Q(uploads__is_deleted=False, uploads__status='pending'),
            distinct=True,
        ),
    )


class EventListCreateView(ListCreateAPIView):
    serializer_class = EventSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return with_event_counts(
            Event.objects.filter(organizer=self.request.user)
        )

    def perform_create(self, serializer):
        serializer.save(organizer=self.request.user)

class EventDetailView(RetrieveUpdateDestroyAPIView):
    serializer_class = EventSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'public_id'

    def get_queryset(self):
        return with_event_counts(
            Event.objects.filter(organizer=self.request.user)
        )

class PublicEventDetailView(generics.RetrieveAPIView):
    serializer_class = EventSerializer
    permission_classes = [AllowAny]
    lookup_field = 'public_id'

    def get_queryset(self):
        return with_event_counts(Event.objects.filter(
            view_permission__in=['public', 'link']
        ))

class PublicEventListView(generics.ListAPIView):
    serializer_class = EventSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        print("PUBLIC EVENT VIEW CALLED")
        print(Event.objects.filter(view_permission='public').count())
        return with_event_counts(
            Event.objects.filter(view_permission='public')
        )

class GuestRegistrationView(generics.CreateAPIView):
    serializer_class = GuestRegistrationSerializer
    permission_classes = [AllowAny]

    def perform_create(self, serializer):
        event = get_object_or_404(
            Event,
            public_id=self.kwargs['public_id'],
            view_permission__in=['public', 'link']
        )

        serializer.save(event=event)

class EventGuestListView(generics.ListAPIView):
    serializer_class = EventGuestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return EventGuest.objects.filter(
            event__public_id=self.kwargs['public_id'],
            event__organizer=self.request.user
        )