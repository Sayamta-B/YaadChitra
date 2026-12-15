import { describe, expect, it } from 'vitest'
import type { OrganizerEvent } from '../../types/event'
import { summarizeOrganizerEvents } from './dashboardSummary'

const NOW = new Date('2026-12-15T12:00:00Z')

function makeEvent(overrides: Partial<OrganizerEvent> = {}): OrganizerEvent {
  return {
    id: 1,
    public_id: '00000000-0000-0000-0000-000000000001',
    title: 'Event',
    description: '',
    cover_image: null,
    start_datetime: '2026-12-20T12:00:00Z',
    upload_expiry: null,
    view_permission: 'link',
    upload_permission: 'link',
    require_approval: false,
    created_at: '2026-12-01T12:00:00Z',
    updated_at: '2026-12-01T12:00:00Z',
    uploads_count: 0,
    guests_count: 0,
    pending_uploads_count: 0,
    ...overrides,
  }
}

describe('summarizeOrganizerEvents', () => {
  it('returns all zeros for an empty list', () => {
    expect(summarizeOrganizerEvents([], NOW)).toEqual({
      totalEvents: 0,
      upcomingEvents: 0,
      totalUploads: 0,
      totalGuests: 0,
      pendingUploads: 0,
    })
  })

  it('sums per-event counts across events', () => {
    const summary = summarizeOrganizerEvents(
      [
        makeEvent({ uploads_count: 3, guests_count: 2, pending_uploads_count: 1 }),
        makeEvent({
          id: 2,
          start_datetime: '2026-12-01T12:00:00Z',
          uploads_count: 4,
          guests_count: 5,
          pending_uploads_count: 2,
        }),
      ],
      NOW,
    )
    expect(summary).toEqual({
      totalEvents: 2,
      upcomingEvents: 1,
      totalUploads: 7,
      totalGuests: 7,
      pendingUploads: 3,
    })
  })

  it('counts an event starting exactly at `now` as upcoming', () => {
    const summary = summarizeOrganizerEvents(
      [makeEvent({ start_datetime: NOW.toISOString() })],
      NOW,
    )
    expect(summary.upcomingEvents).toBe(1)
  })

  it('does not count events with an unparseable start_datetime as upcoming', () => {
    const summary = summarizeOrganizerEvents(
      [makeEvent({ start_datetime: 'not-a-date' })],
      NOW,
    )
    expect(summary.totalEvents).toBe(1)
    expect(summary.upcomingEvents).toBe(0)
  })
})
