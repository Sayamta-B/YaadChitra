import { apiFetch } from './client'
import type {
  CreateEventPayload,
  OrganizerEvent,
  PublicEvent,
} from '../types/event'
import type { GuestSession } from '../types/guest'

/** The signed-in organizer's own events, with per-event upload/guest counts. */
export function getOrganizerEvents(token: string): Promise<OrganizerEvent[]> {
  return apiFetch<OrganizerEvent[]>('/api/events/', { token })
}

/**
 * Create an event for the signed-in organizer. Always sent as multipart
 * form data so an optional cover image can ride along in the same request;
 * empty optional fields are omitted rather than sent blank.
 */
export function createOrganizerEvent(
  token: string,
  payload: CreateEventPayload,
): Promise<OrganizerEvent> {
  const formData = new FormData()
  formData.append('title', payload.title)
  formData.append('description', payload.description)
  if (payload.cover_image) {
    formData.append('cover_image', payload.cover_image)
  }
  formData.append('start_datetime', payload.start_datetime)
  if (payload.upload_expiry !== null) {
    formData.append('upload_expiry', payload.upload_expiry)
  }
  formData.append('view_permission', payload.view_permission)
  formData.append('upload_permission', payload.upload_permission)
  formData.append('require_approval', String(payload.require_approval))

  return apiFetch<OrganizerEvent>('/api/events/', {
    method: 'POST',
    token,
    body: formData,
  })
}

/** One of the signed-in organizer's own events (404 if it isn't theirs). */
export function getOrganizerEvent(
  token: string,
  publicId: string,
): Promise<OrganizerEvent> {
  return apiFetch<OrganizerEvent>(
    `/api/events/${encodeURIComponent(publicId)}/`,
    { token },
  )
}

/**
 * Update an organizer's event. Scalar fields go as JSON so a cleared
 * `upload_expiry` can be sent as explicit `null` (DRF rejects the empty
 * string multipart forms would produce, and omitting the field would keep
 * the old deadline). A replacement cover is sent afterwards as its own
 * multipart PATCH, since file data cannot ride along with a JSON body.
 */
export async function updateOrganizerEvent(
  token: string,
  publicId: string,
  payload: CreateEventPayload,
): Promise<OrganizerEvent> {
  const path = `/api/events/${encodeURIComponent(publicId)}/`
  const updated = await apiFetch<OrganizerEvent>(path, {
    method: 'PATCH',
    token,
    body: {
      title: payload.title,
      description: payload.description,
      start_datetime: payload.start_datetime,
      upload_expiry: payload.upload_expiry,
      view_permission: payload.view_permission,
      upload_permission: payload.upload_permission,
      require_approval: payload.require_approval,
    },
  })

  if (!payload.cover_image) {
    return updated
  }
  const formData = new FormData()
  formData.append('cover_image', payload.cover_image)
  return apiFetch<OrganizerEvent>(path, {
    method: 'PATCH',
    token,
    body: formData,
  })
}

export function getPublicEvents(): Promise<PublicEvent[]> {
  return apiFetch<PublicEvent[]>('/api/events/public/')
}

export function getPublicEvent(publicId: string): Promise<PublicEvent> {
  return apiFetch<PublicEvent>(
    `/api/events/public/${encodeURIComponent(publicId)}/`,
  )
}

/**
 * Register a guest name for an event and get back their session, including
 * the access token used for guest uploads. Each call creates a new guest,
 * so callers should persist the result (see `utils/guestSession`).
 */
export function registerGuest(
  publicId: string,
  name: string,
): Promise<GuestSession> {
  return apiFetch<GuestSession>(
    `/api/events/${encodeURIComponent(publicId)}/guests/`,
    { method: 'POST', body: { name } },
  )
}
