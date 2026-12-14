import { apiFetch } from './client'
import type { PublicEvent } from '../types/event'

export function getPublicEvents(): Promise<PublicEvent[]> {
  return apiFetch<PublicEvent[]>('/api/events/public/')
}

export function getPublicEvent(publicId: string): Promise<PublicEvent> {
  return apiFetch<PublicEvent>(
    `/api/events/public/${encodeURIComponent(publicId)}/`,
  )
}
