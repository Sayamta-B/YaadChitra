from django.urls import path
from .views import GuestUploadView, EventUploadListView, UploadDetailView, UploadStatusUpdateView, UploadDeleteView, GuestEventGalleryView, GuestUploadCaptionUpdateView

urlpatterns = [
    path('events/<str:public_id>/', GuestUploadView.as_view(), name='guest-upload'),
    path('events/<str:public_id>/gallery/', EventUploadListView.as_view(), name='event-gallery'),
    path('events/<str:public_id>/gallery/<int:pk>/', UploadDetailView.as_view(), name='upload-detail'),
    path('events/<str:public_id>/gallery/<int:pk>/status/', UploadStatusUpdateView.as_view(), name='upload-status-update'),
    path('events/<str:public_id>/gallery/<int:pk>/delete/', UploadDeleteView.as_view(), name='upload-delete'),

    path('events/<str:public_id>/gallery/public/', GuestEventGalleryView.as_view(), name='guest-event-gallery'),
    path('events/<str:public_id>/gallery/<int:pk>/caption/', GuestUploadCaptionUpdateView.as_view(), name='guest-upload-caption-update'),
]