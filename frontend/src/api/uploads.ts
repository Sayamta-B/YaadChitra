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
