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

export type AuthErrorKind =
  | 'validation'
  | 'credentials'
  | 'network'
  | 'server'
  | 'unexpected'

export interface ClassifiedAuthError {
  kind: AuthErrorKind
  /** Per-field messages (only for `validation`). */
  fields: Record<string, string>
  /** User-facing root message, or `null` when field errors say it all. */
  message: string | null
}

/**
 * Classify an auth failure by what actually happened — never by the
 * absence of messages. In particular a network error or a bodiless 5xx
 * must not be mistaken for success or bad credentials.
 */
export function classifyAuthError(error: unknown): ClassifiedAuthError {
  // fetch() itself rejects with TypeError when the server is unreachable.
  if (error instanceof TypeError) {
    return {
      kind: 'network',
      fields: {},
      message: 'Could not reach the server. Check your connection and try again.',
    }
  }

  if (error instanceof ApiError) {
    const fields = fieldErrorsFrom(error)
    const fieldKeys = Object.keys(fields).filter(
      (key) => key !== 'detail' && key !== 'non_field_errors',
    )

    if (error.status === 400 && fieldKeys.length > 0) {
      return {
        kind: 'validation',
        fields,
        message: rootErrorFrom(error),
      }
    }

    if (error.status === 401 || error.status === 400) {
      return {
        kind: 'credentials',
        fields: {},
        message: 'Incorrect username or password. Please try again.',
      }
    }

    if (error.status >= 500) {
      return {
        kind: 'server',
        fields: {},
        message: 'Something went wrong on the server. Please try again later.',
      }
    }

    return {
      kind: 'unexpected',
      fields: {},
      message: 'Unexpected response from the server. Please try again.',
    }
  }

  return {
    kind: 'unexpected',
    fields: {},
    message: 'Unexpected response from the server. Please try again.',
  }
}
