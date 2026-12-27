export type ViewPermission = 'public' | 'link'

export type UploadPermission = 'disabled' | 'public' | 'link'

/** Payload for creating an event (`POST /api/events/`). Datetimes are ISO strings. */
export interface CreateEventPayload {
  title: string
  description: string
  cover_image: File | null
  /** ISO 8601 datetime string. */
  start_datetime: string
  /** ISO 8601 datetime string, or `null` for no upload deadline. */
  upload_expiry: string | null
  view_permission: ViewPermission
  upload_permission: UploadPermission
  require_approval: boolean
}

export interface OrganizerEvent extends PublicEvent {
  /** Non-deleted uploads on this event (annotated by the backend). */
  uploads_count: number
  guests_count: number
  /** Non-deleted uploads still awaiting approval on this event. */
  pending_uploads_count: number
}

export interface PublicEvent {
  id: number
  public_id: string
  title: string
  description: string
  cover_image: string | null
  start_datetime: string
  upload_expiry: string | null
  view_permission: ViewPermission
  upload_permission: UploadPermission
  require_approval: boolean
  created_at: string
  updated_at: string
}
