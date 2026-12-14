import { ApiError } from '../api/client'

/** DRF error bodies look like `{ field: ["message", ...], ... }`. */
export function fieldErrorsFrom(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) {
    return {}
  }
  const data = error.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {}
  }
  const fields: Record<string, string> = {}
  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value) && typeof value[0] === 'string') {
      fields[key] = value[0]
    } else if (typeof value === 'string') {
      fields[key] = value
    }
  }
  return fields
}

/** Top-level (non-field) error message from a DRF error body, if any. */
export function rootErrorFrom(error: unknown): string | null {
  const fields = fieldErrorsFrom(error)
  return fields.non_field_errors ?? fields.detail ?? null
}
