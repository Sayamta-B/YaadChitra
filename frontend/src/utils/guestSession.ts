import type { GuestSession } from '../types/guest'

const storageKeyFor = (publicId: string) => `yaadchitra.guest.${publicId}`

/** Parse a stored guest session, returning `null` for anything malformed. */
export function parseGuestSession(raw: string | null): GuestSession | null {
  if (!raw) {
    return null
  }
  try {
    const data = JSON.parse(raw) as Partial<GuestSession>
    if (
      typeof data.id !== 'number' ||
      typeof data.name !== 'string' ||
      typeof data.access_token !== 'string' ||
      !data.access_token ||
      typeof data.created_at !== 'string'
    ) {
      return null
    }
    return {
      id: data.id,
      name: data.name,
      access_token: data.access_token,
      created_at: data.created_at,
    }
  } catch {
    return null
  }
}

/** The saved guest session for an event, or `null` if not joined (yet). */
export function loadGuestSession(publicId: string): GuestSession | null {
  try {
    return parseGuestSession(window.localStorage.getItem(storageKeyFor(publicId)))
  } catch {
    return null
  }
}

export function saveGuestSession(publicId: string, session: GuestSession): void {
  try {
    window.localStorage.setItem(storageKeyFor(publicId), JSON.stringify(session))
  } catch {
    // Storage unavailable (private mode, quota): the join still works for
    // this page load, it just won't survive a refresh.
  }
}

export function clearGuestSession(publicId: string): void {
  try {
    window.localStorage.removeItem(storageKeyFor(publicId))
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}
