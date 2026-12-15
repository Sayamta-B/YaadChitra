from rest_framework import serializers
from .models import Event, EventGuest


class EventSerializer(serializers.ModelSerializer):
    uploads_count = serializers.SerializerMethodField()
    guests_count = serializers.SerializerMethodField()
    pending_uploads_count = serializers.SerializerMethodField()

    def get_uploads_count(self, obj):
        annotated = getattr(obj, 'uploads_count', None)
        if annotated is not None:
            return annotated
        return obj.uploads.filter(is_deleted=False).count()

    def get_guests_count(self, obj):
        annotated = getattr(obj, 'guests_count', None)
        if annotated is not None:
            return annotated
        return obj.guests.count()

    def get_pending_uploads_count(self, obj):
        annotated = getattr(obj, 'pending_uploads_count', None)
        if annotated is not None:
            return annotated
        return obj.uploads.filter(
            is_deleted=False, status='pending',
        ).count()

    class Meta:
        model = Event
        fields = [
            'id',
            'public_id',
            'title',
            'description',
            'cover_image',
            'start_datetime',
            'upload_expiry',
            'view_permission',
            'upload_permission',
            'require_approval',
            'created_at',
            'updated_at',
            'uploads_count',
            'guests_count',
            'pending_uploads_count',
        ]

        read_only_fields = [
            'id',
            'public_id',
            'created_at',
            'updated_at',
        ]

        extra_kwargs = {
            'title':{'required':True},
        }

class EventGuestSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventGuest
        fields = ['id', 'name', 'created_at']
        read_only_fields = ['id', 'created_at']

class GuestRegistrationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventGuest
        fields = ['id', 'name', 'access_token', 'created_at']
        read_only_fields = ['id', 'access_token', 'created_at']