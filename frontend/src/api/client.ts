const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')

export class ApiError extends Error {
  status: number
  data: unknown

  constructor(status: number, statusText: string, data: unknown) {
    super(`Request failed: ${status} ${statusText}`)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

/**
 * A 2xx response whose body does not match the shape the caller requires.
 * Thrown at API boundaries (see `src/api/auth.ts`) instead of casting
 * unchecked data and trusting it.
 */
export class UnexpectedResponseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UnexpectedResponseError'
  }
}

interface ApiFetchOptions {
  method?: string
  /**
   * JSON-serializable body, or `FormData` for file uploads (sent as-is so
   * the browser sets the multipart boundary; no Content-Type is forced).
   */
  body?: unknown
  /** Bearer access token; when set, sent as `Authorization: Bearer <token>`. */
  token?: string | null
  /**
   * Guest access token; when set, sent as `Authorization: Guest <token>`.
   * Mutually exclusive with `token` (guest scheme wins if both are set).
   */
  guestToken?: string | null
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {}
  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }
  if (options.guestToken) {
    headers.Authorization = `Guest ${options.guestToken}`
  } else if (options.token) {
    headers.Authorization = `Bearer ${options.token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body:
      options.body === undefined
        ? undefined
        : options.body instanceof FormData
          ? options.body
          : JSON.stringify(options.body),
  })

  const text = await response.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text) as unknown
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, response.statusText, data)
  }

  return data as T
}

/**
 * Cover images are returned by the API as paths relative to the media
 * root (e.g. "/media/event_covers/photo.jpg"). Prefix those with the
 * API origin; pass absolute URLs and null through unchanged.
 */
export function resolveMediaUrl(path: string | null): string | null {
  if (path === null) {
    return null
  }

  if (/^https?:\/\//i.test(path)) {
    return path
  }

  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`
}
