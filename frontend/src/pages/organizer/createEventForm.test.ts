import { describe, expect, it } from 'vitest'
import {
  eventToFormValues,
  initialCreateEventFormValues,
  toCreateEventPayload,
  toDateTimeLocalValue,
  validateCreateEventForm,
} from './createEventForm'
import type { OrganizerEvent } from '../../types/event'
import type { CreateEventFormValues } from './createEventForm'

function makeValues(
  overrides: Partial<CreateEventFormValues> = {},
): CreateEventFormValues {
  return {
    ...initialCreateEventFormValues(),
    title: '  Birthday party  ',
    description: '  Bring photos  ',
    start_datetime: '2026-12-20T18:30',
    ...overrides,
  }
}

describe('validateCreateEventForm', () => {
  it('accepts a minimal valid form', () => {
    expect(validateCreateEventForm(makeValues())).toEqual({})
  })

  it('requires a non-blank title', () => {
    expect(validateCreateEventForm(makeValues({ title: '   ' })).title).toBe(
      'Give your event a title.',
    )
  })

  it('requires a start datetime', () => {
    expect(
      validateCreateEventForm(makeValues({ start_datetime: '' })).start_datetime,
    ).toBe('Choose when the event starts.')
  })

  it('rejects an upload expiry at or before the start', () => {
    const errors = validateCreateEventForm(
      makeValues({ upload_expiry: '2026-12-20T18:30' }),
    )
    expect(errors.upload_expiry).toBe(
      'The upload deadline must be after the event start.',
    )
    expect(
      validateCreateEventForm(makeValues({ upload_expiry: '2026-12-20T18:29' }))
        .upload_expiry,
    ).toBe('The upload deadline must be after the event start.')
  })

  it('accepts an upload expiry after the start', () => {
    expect(
      validateCreateEventForm(makeValues({ upload_expiry: '2026-12-27T18:30' })),
    ).toEqual({})
  })
})

describe('toCreateEventPayload', () => {
  it('trims text and converts datetimes to ISO strings', () => {
    const payload = toCreateEventPayload(
      makeValues({ upload_expiry: '2026-12-27T18:30' }),
    )
    expect(payload.title).toBe('Birthday party')
    expect(payload.description).toBe('Bring photos')
    expect(payload.start_datetime).toBe(new Date('2026-12-20T18:30').toISOString())
    expect(payload.upload_expiry).toBe(new Date('2026-12-27T18:30').toISOString())
  })

  it('maps an unset upload expiry to null', () => {
    expect(toCreateEventPayload(makeValues()).upload_expiry).toBeNull()
  })

  it('passes through permissions, approval flag, and cover file', () => {
    const cover = new File(['x'], 'cover.jpg', { type: 'image/jpeg' })
    const payload = toCreateEventPayload(
      makeValues({
        cover_image: cover,
        view_permission: 'public',
        upload_permission: 'disabled',
        require_approval: true,
      }),
    )
    expect(payload.cover_image).toBe(cover)
    expect(payload.view_permission).toBe('public')
    expect(payload.upload_permission).toBe('disabled')
    expect(payload.require_approval).toBe(true)
  })
})

describe('toDateTimeLocalValue', () => {
  it('converts an ISO string to a local datetime-local value', () => {
    const local = new Date(2026, 11, 20, 18, 30)
    expect(toDateTimeLocalValue(local.toISOString())).toBe('2026-12-20T18:30')
  })

  it('returns empty for null or unparseable input', () => {
    expect(toDateTimeLocalValue(null)).toBe('')
    expect(toDateTimeLocalValue('not-a-date')).toBe('')
  })
})

describe('eventToFormValues', () => {
  it('maps an event to editable form values with no cover selected', () => {
    const start = new Date(2026, 11, 20, 18, 30).toISOString()
    const event: OrganizerEvent = {
      id: 1,
      public_id: '00000000-0000-0000-0000-000000000001',
      title: 'Birthday party',
      description: 'Bring photos',
      cover_image: '/media/event_covers/party.jpg',
      start_datetime: start,
      upload_expiry: null,
      view_permission: 'public',
      upload_permission: 'link',
      require_approval: true,
      created_at: '2026-12-01T12:00:00Z',
      updated_at: '2026-12-01T12:00:00Z',
      uploads_count: 0,
      guests_count: 0,
      pending_uploads_count: 0,
    }

    expect(eventToFormValues(event)).toEqual({
      title: 'Birthday party',
      description: 'Bring photos',
      cover_image: null,
      start_datetime: '2026-12-20T18:30',
      upload_expiry: '',
      view_permission: 'public',
      upload_permission: 'link',
      require_approval: true,
    })
  })
})
