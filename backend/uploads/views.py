from django.shortcuts import render
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError, PermissionDenied
from django.shortcuts import get_object_or_404
from django.utils import timezone

from events.models import Event, EventGuest
from .models import Upload, UploadAnalysis
from .serializers import UploadSerializer, UploadStatusUpdateSerializer, GuestUploadCaptionSerializer, UploadAnalysisSerializer
from rest_framework_simplejwt.authentication import JWTAuthentication
from events.authentication import GuestTokenAuthentication
from rest_framework_simplejwt.authentication import JWTAuthentication

from .permissions import IsGuestOrOrganizer

from pathlib import Path
from PIL import Image, UnidentifiedImageError


def validate_upload_file(uploaded_file):
    if uploaded_file.size == 0:
        raise ValidationError("The uploaded file is empty.")

    extension = Path(uploaded_file.name).suffix.lower()

    image_extensions = ['.jpg', '.jpeg', '.png', '.webp']
    video_extensions = ['.mp4', '.mov', '.webm']

    MAX_IMAGE_SIZE = 10 * 1024 * 1024    # 10 MB
    MAX_VIDEO_SIZE = 100 * 1024 * 1024   # 100 MB

    # Image validation
    if extension in image_extensions:
        if uploaded_file.size > MAX_IMAGE_SIZE:
            raise ValidationError("Image size cannot exceed 10 MB.")

        try:
            image = Image.open(uploaded_file)
            image.verify()

        except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
            raise ValidationError("Invalid or corrupted image file.")

        finally:
            uploaded_file.seek(0)

        return Upload.UploadType.IMAGE

    #Video validation
    elif extension in video_extensions:

        if uploaded_file.size > MAX_VIDEO_SIZE:
            raise ValidationError("Video size cannot exceed 100 MB.")

        return Upload.UploadType.VIDEO

    else:
        raise ValidationError(
            "Unsupported file format. Upload JPG, PNG, WEBP, MP4, MOV or WEBM."
        )


# Find the event using its UUID.
# Check whether uploads are enabled.
# Check whether the upload deadline has passed.
# Verify that the guest belongs to this event.
# Save the uploaded file and associate it with the event and guest.

class EventUploadView(generics.CreateAPIView):
    serializer_class = UploadSerializer

    authentication_classes = [
        GuestTokenAuthentication,
        JWTAuthentication,
    ]

    permission_classes = [IsGuestOrOrganizer]

    def perform_create(self, serializer):
        event = get_object_or_404(
            Event,
            public_id=self.kwargs['public_id']
        )

        uploader = self.request.user

        uploaded_file = self.request.FILES.get('file')

        if not uploaded_file:
            raise ValidationError("Please provide a file.")

        # Validate file and determine its type
        upload_type = validate_upload_file(uploaded_file)

        # Organizer upload
        if not isinstance(uploader, EventGuest):

            if event.organizer_id != uploader.id:
                raise PermissionDenied(
                    "You are not the organizer of this event."
                )

            uploaded_by = None
            upload_status = Upload.UploadStatus.APPROVED

        # Guest upload
        else:
            if uploader.event_id != event.id:
                raise PermissionDenied(
                    "You are not registered for this event."
                )

            if event.view_permission not in ['public', 'link']:
                raise PermissionDenied(
                    "You cannot access this event."
                )

            if event.upload_permission == 'disabled':
                raise ValidationError(
                    "Uploads are disabled for this event."
                )

            if event.upload_expiry and timezone.now() > event.upload_expiry:
                raise ValidationError(
                    "The upload period has expired."
                )

            uploaded_by = uploader

            upload_status = (
                Upload.UploadStatus.PENDING
                if event.require_approval
                else Upload.UploadStatus.APPROVED
            )

            serializer.save(
                event=event,
                uploaded_by=uploaded_by,
                name=uploaded_file.name,
                file_size=uploaded_file.size,
                upload_type=upload_type,
                status=upload_status
            )

class EventUploadListView(generics.ListAPIView):
    serializer_class = UploadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Upload.objects.filter(
            event__public_id=self.kwargs['public_id'],
            event__organizer=self.request.user,
            is_deleted=False
        )

class UploadDetailView(generics.RetrieveAPIView):
    serializer_class = UploadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Upload.objects.filter(
            event__public_id=self.kwargs['public_id'],
            event__organizer=self.request.user,
            is_deleted=False
        )

class GuestGalleryView(generics.ListAPIView):
    serializer_class = UploadSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return Upload.objects.filter(
            event__public_id=self.kwargs['public_id'],
            event__view_permission__in=['public', 'link'],
            status=Upload.UploadStatus.APPROVED,
            is_deleted=False
        )

class GuestDetailUploadView(generics.RetrieveAPIView):
    serializer_class = UploadSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return Upload.objects.filter(
            event__public_id=self.kwargs['public_id'],
            event__view_permission__in=['public', 'link'],
            status=Upload.UploadStatus.APPROVED,
            is_deleted=False
        )

class MyUploadView(generics.ListAPIView):
    serializer_class = UploadSerializer
    authentication_classes = [
        GuestTokenAuthentication,
        JWTAuthentication
    ]
    permission_classes = [IsGuestOrOrganizer]

    def get_queryset(self):
        uploader=self.request.user

        queryset = Upload.objects.filter(
            event__public_id=self.kwargs['public_id'],
            is_deleted=False
        )

        if isinstance(uploader, EventGuest):
            return queryset.filter(
                uploaded_by=uploader,
                event_id=uploader.event_id
            )

        return queryset.filter(
            event__organizer=uploader,
            uploaded_by__isnull=True
        )

class UploadStatusUpdateView(generics.UpdateAPIView):
    serializer_class = UploadStatusUpdateSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Upload.objects.filter(
            event__public_id=self.kwargs['public_id'],
            event__organizer=self.request.user,
            is_deleted=False
        )

class UploadDeleteView(generics.DestroyAPIView):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Upload.objects.filter(
            event__public_id=self.kwargs['public_id'],
            event__organizer=self.request.user,
            is_deleted=False
        )

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=['is_deleted', 'updated_at'])

class UploadCaptionUpdateView(generics.UpdateAPIView):
    serializer_class = GuestUploadCaptionSerializer
    authentication_classes = [
        GuestTokenAuthentication,
        JWTAuthentication,
    ]
    permission_classes = [IsGuestOrOrganizer]

    def get_queryset(self):
        uploader = self.request.user

        queryset = Upload.objects.filter(
            event__public_id=self.kwargs['public_id'],
            is_deleted=False
        )

        if isinstance(uploader, EventGuest):
            return queryset.filter(
                uploaded_by=uploader,
                event_id=uploader.event_id
            )

        return queryset.filter(
            event__organizer=uploader,
            uploaded_by__isnull=True
        )


# Upload Analysis
class UploadAnalysisListView(generics.ListAPIView):
    serializer_class = UploadAnalysisSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return UploadAnalysis.objects.filter(
            upload__id=self.kwargs['pk'],
            upload__event__public_id=self.kwargs['public_id'],
            upload__event__organizer=self.request.user,
            upload__is_deleted=False
        )

