from rest_framework import serializers
from .models import Upload


class UploadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Upload
        fields = [
            'id',
            'name',
            'file',
            'caption',
            'upload_type',
            'file_size',
            'status',
            'is_deleted',
            'created_at',
        ]

        read_only_fields = [
            'id',
            'name',
            'file_size',
            'status',
            'is_deleted',
            'created_at',
        ]

class UploadStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Upload
        fields = ['status']

class GuestUploadCaptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Upload
        fields = ['caption']