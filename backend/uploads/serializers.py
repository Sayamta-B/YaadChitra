from rest_framework import serializers
from .models import Upload, UploadAnalysis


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

class UploadAnalysisSerializer(serializers.ModelSerializer):
    class Meta:
        model = UploadAnalysis
        fields = [
            'id',
            'analysis_type',
            'status',
            'result',
            'created_at'
        ]

        read_only_fields = fields