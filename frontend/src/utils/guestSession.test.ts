import { describe, expect, it } from 'vitest'
import type { GuestSession } from '../types/guest'
import { parseGuestSession } from './guestSession'

const session: GuestSession = {
  id: 3,
  name: 'Asha',
  access_token: 'secret-token',
  created_at: '2026-12-20T12:00:00Z',
}

describe('parseGuestSession', () => {
  it('round-trips a serialized session', () => {
    expect(parseGuestSession(JSON.stringify(session))).toEqual(session)
  })

  it('returns null for missing or malformed data', () => {
    expect(parseGuestSession(null)).toBeNull()
    expect(parseGuestSession('')).toBeNull()
    expect(parseGuestSession('not json')).toBeNull()
    expect(parseGuestSession('{"id":3}')).toBeNull()
    expect(parseGuestSession(JSON.stringify({ ...session, access_token: '' }))).toBeNull()
    expect(parseGuestSession(JSON.stringify({ ...session, id: '3' }))).toBeNull()
  })
})
