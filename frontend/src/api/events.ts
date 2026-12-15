import { apiFetch } from './client'
import type { OrganizerEvent, PublicEvent } from '../types/event'

/** The signed-in organizer's own events, with per-event upload/guest counts. */
export function getOrganizerEvents(token: string): Promise<OrganizerEvent[]> {
  return apiFetch<OrganizerEvent[]>('/api/events/', { token })
}

export function getPublicEvents(): Promise<PublicEvent[]> {
  return apiFetch<PublicEvent[]>('/api/events/public/')
}

export function getPublicEvent(publicId: string): Promise<PublicEvent> {
  return apiFetch<PublicEvent>(
    `/api/events/public/${encodeURIComponent(publicId)}/`,
  )
}
