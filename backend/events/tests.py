from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from uploads.models import Upload

from .models import Event, EventGuest
from .serializers import EventSerializer
from .views import with_event_counts

User = get_user_model()


def make_upload(event, status=Upload.UploadStatus.APPROVED, is_deleted=False, name='photo.jpg'):
    return Upload.objects.create(
        event=event,
        name=name,
        file=SimpleUploadedFile(name, b'fake-image', content_type='image/jpeg'),
        upload_type=Upload.UploadType.IMAGE,
        file_size=10,
        status=status,
        is_deleted=is_deleted,
    )


class EventCountsAnnotationTests(TestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username='organizer', password='test-password-123',
        )
        self.event = Event.objects.create(
            organizer=self.organizer,
            title='Launch party',
            start_datetime=timezone.now(),
        )
        # 2 live uploads (1 pending) + 1 soft-deleted pending upload
        make_upload(self.event, status=Upload.UploadStatus.PENDING, name='pending.jpg')
        make_upload(self.event, status=Upload.UploadStatus.APPROVED, name='approved.jpg')
        make_upload(
            self.event,
            status=Upload.UploadStatus.PENDING,
            is_deleted=True,
            name='deleted.jpg',
        )
        for i in range(3):
            EventGuest.objects.create(event=self.event, name=f'Guest {i}')

    def test_counts_are_not_multiplied_by_cross_join(self):
        # Without distinct=True, 2 uploads x 3 guests would report 6 / 6.
        event = with_event_counts(Event.objects.all()).get(pk=self.event.pk)
        self.assertEqual(event.uploads_count, 2)
        self.assertEqual(event.guests_count, 3)
        self.assertEqual(event.pending_uploads_count, 1)

    def test_serializer_exposes_counts(self):
        data = EventSerializer(self.event).data
        self.assertEqual(data['uploads_count'], 2)
        self.assertEqual(data['guests_count'], 3)
        self.assertEqual(data['pending_uploads_count'], 1)

    def test_serializer_falls_back_without_annotation(self):
        # e.g. the create response, where the instance was never annotated.
        fresh = Event.objects.get(pk=self.event.pk)
        data = EventSerializer(fresh).data
        self.assertEqual(data['uploads_count'], 2)
        self.assertEqual(data['pending_uploads_count'], 1)

    def test_empty_event_counts_are_zero(self):
        empty = Event.objects.create(
            organizer=self.organizer,
            title='Empty',
            start_datetime=timezone.now(),
        )
        data = EventSerializer(empty).data
        self.assertEqual(data['uploads_count'], 0)
        self.assertEqual(data['guests_count'], 0)
        self.assertEqual(data['pending_uploads_count'], 0)


class OrganizerEventListCountsTests(TestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username='organizer', password='test-password-123',
        )
        self.other = User.objects.create_user(
            username='other', password='test-password-123',
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.organizer)

    def test_list_only_returns_own_events_with_counts(self):
        mine = Event.objects.create(
            organizer=self.organizer,
            title='Mine',
            start_datetime=timezone.now(),
        )
        Event.objects.create(
            organizer=self.other,
            title='Not mine',
            start_datetime=timezone.now(),
        )
        make_upload(mine, status=Upload.UploadStatus.PENDING)
        EventGuest.objects.create(event=mine, name='Guest')

        response = self.client.get('/api/events/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['uploads_count'], 1)
        self.assertEqual(response.data[0]['guests_count'], 1)
        self.assertEqual(response.data[0]['pending_uploads_count'], 1)

    def test_create_response_includes_zero_counts(self):
        response = self.client.post(
            '/api/events/',
            {
                'title': 'Brand new',
                'start_datetime': timezone.now().isoformat(),
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['uploads_count'], 0)
        self.assertEqual(response.data['guests_count'], 0)
        self.assertEqual(response.data['pending_uploads_count'], 0)

    def test_counts_fields_are_read_only(self):
        response = self.client.post(
            '/api/events/',
            {
                'title': 'Sneaky',
                'start_datetime': timezone.now().isoformat(),
                'uploads_count': 999,
                'pending_uploads_count': 999,
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['uploads_count'], 0)
        self.assertEqual(response.data['pending_uploads_count'], 0)
