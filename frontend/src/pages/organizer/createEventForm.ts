import type {
  CreateEventPayload,
  OrganizerEvent,
  UploadPermission,
  ViewPermission,
} from '../../types/event'

/**
 * Raw create-event form state. Datetimes are `datetime-local` input values
 * (`''` when unset, otherwise `YYYY-MM-DDTHH:mm` in local time); they are
 * converted to ISO strings only when building the payload.
 */
export interface CreateEventFormValues {
  title: string
  description: string
  cover_image: File | null
  start_datetime: string
  upload_expiry: string
  view_permission: ViewPermission
  upload_permission: UploadPermission
  require_approval: boolean
}

export function initialCreateEventFormValues(): CreateEventFormValues {
  return {
    title: '',
    description: '',
    cover_image: null,
    start_datetime: '',
    upload_expiry: '',
    view_permission: 'link',
    upload_permission: 'link',
    require_approval: false,
  }
}

/**
 * Inverse of the payload conversion: an ISO datetime string becomes the
 * `YYYY-MM-DDTHH:mm` local value a `datetime-local` input expects.
 * `null`/unparseable inputs become `''` (unset).
 */
export function toDateTimeLocalValue(isoString: string | null): string {
  if (!isoString) {
    return ''
  }
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  const pad = (part: number) => String(part).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

/** Initial form values for editing an existing event (no cover selected). */
export function eventToFormValues(event: OrganizerEvent): CreateEventFormValues {
  return {
    title: event.title,
    description: event.description,
    cover_image: null,
    start_datetime: toDateTimeLocalValue(event.start_datetime),
    upload_expiry: toDateTimeLocalValue(event.upload_expiry),
    view_permission: event.view_permission,
    upload_permission: event.upload_permission,
    require_approval: event.require_approval,
  }
}

function parseLocalDateTime(value: string): Date | null {
  if (!value) {
    return null
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * Client-side checks the backend does not do (it only requires `title` and
 * `start_datetime`): the upload deadline must fall after the event start.
 * Returns per-field messages keyed by form field name; empty means valid.
 */
export function validateCreateEventForm(
  values: CreateEventFormValues,
): Record<string, string> {
  const errors: Record<string, string> = {}

  if (!values.title.trim()) {
    errors.title = 'Give your event a title.'
  }

  const start = values.start_datetime ? parseLocalDateTime(values.start_datetime) : null
  if (!values.start_datetime) {
    errors.start_datetime = 'Choose when the event starts.'
  } else if (!start) {
    errors.start_datetime = 'Enter a valid start date and time.'
  }

  if (values.upload_expiry) {
    const expiry = parseLocalDateTime(values.upload_expiry)
    if (!expiry) {
      errors.upload_expiry = 'Enter a valid upload deadline.'
    } else if (start && expiry.getTime() <= start.getTime()) {
      errors.upload_expiry = 'The upload deadline must be after the event start.'
    }
  }

  return errors
}

/**
 * Convert validated form state to the API payload: datetimes become ISO
 * strings and an unset upload deadline becomes `null`.
 * Assumes `validateCreateEventForm` found no errors.
 */
export function toCreateEventPayload(
  values: CreateEventFormValues,
): CreateEventPayload {
  const start = parseLocalDateTime(values.start_datetime)
  const expiry = values.upload_expiry
    ? parseLocalDateTime(values.upload_expiry)
    : null

  return {
    title: values.title.trim(),
    description: values.description.trim(),
    cover_image: values.cover_image,
    start_datetime: start ? start.toISOString() : values.start_datetime,
    upload_expiry: expiry ? expiry.toISOString() : null,
    view_permission: values.view_permission,
    upload_permission: values.upload_permission,
    require_approval: values.require_approval,
  }
}
