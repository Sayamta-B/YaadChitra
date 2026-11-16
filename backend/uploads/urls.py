from django.urls import path
from .views import (
    EventUploadView, 

    EventUploadListView,
    UploadDetailView,

    GuestGalleryView,
    GuestDetailUploadView,

    MyUploadView,

    UploadStatusUpdateView,
    UploadDeleteView,
    UploadCaptionUpdateView,


    UploadAnalysisListView,
    )

urlpatterns = [
    path('events/<str:public_id>/', EventUploadView.as_view(), name='guest-upload'),

    path('events/<str:public_id>/gallery/', EventUploadListView.as_view(), name='event-gallery'),
    path('events/<str:public_id>/gallery/<int:pk>/', UploadDetailView.as_view(), name='upload-detail'),

    path('events/<str:public_id>/gallery/public/', GuestGalleryView.as_view(), name='guest-event-gallery'),
    path('events/<str:public_id>/gallery/public/<int:pk>/', GuestDetailUploadView.as_view(), name='guest-event-detail'),

    path('events/<str:public_id>/my-uploads/', MyUploadView.as_view(), name='my-uploads'),

    path('events/<str:public_id>/gallery/<int:pk>/status/', UploadStatusUpdateView.as_view(), name='upload-status-update'),
    path('events/<str:public_id>/gallery/<int:pk>/delete/', UploadDeleteView.as_view(), name='upload-delete'),

    path('events/<str:public_id>/gallery/<int:pk>/caption/', UploadCaptionUpdateView.as_view(), name='guest-upload-caption-update'),


    path('events/<str:public_id>/gallery/<int:pk>/analysis/', UploadAnalysisListView.as_view(), name='upload-analysis-list'),
]