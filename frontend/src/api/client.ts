const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')

export async function apiFetch<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`)

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status} ${response.statusText}`)
  }

  return (await response.json()) as T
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
