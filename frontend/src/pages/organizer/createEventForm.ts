import type {
  CreateEventPayload,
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
