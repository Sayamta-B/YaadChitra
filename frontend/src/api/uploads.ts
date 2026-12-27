import { apiFetch } from './client'
import type { Upload, UploadStatus } from '../types/upload'

const eventUploadsPath = (publicId: string) =>
  `/api/uploads/events/${encodeURIComponent(publicId)}`

/**
 * All non-deleted uploads for one of the signed-in organizer's events,
 * including pending/rejected ones awaiting moderation.
 */
export function getEventUploads(
  token: string,
  publicId: string,
): Promise<Upload[]> {
  return apiFetch<Upload[]>(`${eventUploadsPath(publicId)}/gallery/`, { token })
}

/** Approve or reject an upload (organizer only). */
export function updateUploadStatus(
  token: string,
  publicId: string,
  uploadId: number,
  status: UploadStatus,
): Promise<Upload> {
  return apiFetch<Upload>(
    `${eventUploadsPath(publicId)}/gallery/${uploadId}/status/`,
    { method: 'PATCH', token, body: { status } },
  )
}

/** The public gallery: approved uploads only, no auth required. */
export function getGuestGallery(publicId: string): Promise<Upload[]> {
  return apiFetch<Upload[]>(`${eventUploadsPath(publicId)}/gallery/public/`)
}

/** Upload one file as a guest (multipart; caption may be empty). */
export function createGuestUpload(
  guestToken: string,
  publicId: string,
  file: File,
  caption: string,
): Promise<Upload> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('caption', caption)
  return apiFetch<Upload>(`${eventUploadsPath(publicId)}/`, {
    method: 'POST',
    guestToken,
    body: formData,
  })
}

/** The signed-in guest's own uploads for this event, in any status. */
export function getMyGuestUploads(
  guestToken: string,
  publicId: string,
): Promise<Upload[]> {
  return apiFetch<Upload[]>(`${eventUploadsPath(publicId)}/my-uploads/`, {
    guestToken,
  })
}

/** Edit the caption of one of the guest's own uploads. */
export function updateGuestUploadCaption(
  guestToken: string,
  publicId: string,
  uploadId: number,
  caption: string,
): Promise<Upload> {
  return apiFetch<Upload>(
    `${eventUploadsPath(publicId)}/gallery/${uploadId}/caption/`,
    { method: 'PATCH', guestToken, body: { caption } },
  )
}

/** Soft-delete an upload (organizer only); it disappears from all galleries. */
export function deleteUpload(
  token: string,
  publicId: string,
  uploadId: number,
): Promise<void> {
  return apiFetch<void>(
    `${eventUploadsPath(publicId)}/gallery/${uploadId}/delete/`,
    { method: 'DELETE', token },
  )
}
