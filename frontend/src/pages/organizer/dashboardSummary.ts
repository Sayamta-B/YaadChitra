import type { OrganizerEvent } from '../../types/event'

export interface DashboardSummary {
  totalEvents: number
  upcomingEvents: number
  totalUploads: number
  totalGuests: number
  pendingUploads: number
}

/**
 * Roll the per-event counts from `GET /api/events/` up into dashboard
 * totals. `now` is injectable so the upcoming boundary is testable.
 */
export function summarizeOrganizerEvents(
  events: readonly OrganizerEvent[],
  now: Date = new Date(),
): DashboardSummary {
  const nowMs = now.getTime()

  let upcomingEvents = 0
  let totalUploads = 0
  let totalGuests = 0
  let pendingUploads = 0

  for (const event of events) {
    totalUploads += event.uploads_count
    totalGuests += event.guests_count
    pendingUploads += event.pending_uploads_count

    const startMs = new Date(event.start_datetime).getTime()
    if (!Number.isNaN(startMs) && startMs >= nowMs) {
      upcomingEvents += 1
    }
  }

  return {
    totalEvents: events.length,
    upcomingEvents,
    totalUploads,
    totalGuests,
    pendingUploads,
  }
}
