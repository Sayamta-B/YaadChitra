import { apiFetch, UnexpectedResponseError } from './client'
import type {
  LoginPayload,
  RegisterPayload,
  TokenPair,
  UserProfile,
} from '../types/auth'

function isRecord(data: unknown): data is Record<string, unknown> {
  return typeof data === 'object' && data !== null && !Array.isArray(data)
}

/**
 * Validate a login response before any token is stored. A 2xx with a
 * missing/empty token is a failure, not a session.
 */
export function assertTokenPair(data: unknown): TokenPair {
  if (
    !isRecord(data) ||
    typeof data.access !== 'string' ||
    data.access.length === 0 ||
    typeof data.refresh !== 'string' ||
    data.refresh.length === 0
  ) {
    throw new UnexpectedResponseError(
      'Unexpected login response: missing access/refresh tokens',
    )
  }
  return { access: data.access, refresh: data.refresh }
}

/** Validate a registration response is the created user profile. */
export function assertUserProfile(data: unknown): UserProfile {
  if (
    !isRecord(data) ||
    typeof data.id !== 'number' ||
    typeof data.username !== 'string' ||
    data.username.length === 0
  ) {
    throw new UnexpectedResponseError(
      'Unexpected registration response: missing user profile',
    )
  }
  return data as unknown as UserProfile
}

export async function register(
  payload: RegisterPayload,
): Promise<UserProfile> {
  const data = await apiFetch<unknown>('/api/auth/register/', {
    method: 'POST',
    body: payload,
  })
  return assertUserProfile(data)
}

export async function login(payload: LoginPayload): Promise<TokenPair> {
  const data = await apiFetch<unknown>('/api/auth/login/', {
    method: 'POST',
    body: payload,
  })
  return assertTokenPair(data)
}

/** Exchange a refresh token for a new access token (refresh is not rotated). */
export async function refreshTokens(refresh: string): Promise<{ access: string }> {
  const data = await apiFetch<unknown>('/api/auth/token/refresh/', {
    method: 'POST',
    body: { refresh },
  })
  if (!isRecord(data) || typeof data.access !== 'string' || !data.access) {
    throw new UnexpectedResponseError(
      'Unexpected refresh response: missing access token',
    )
  }
  return { access: data.access }
}

/** Blacklist the refresh token server-side. */
export function logout(refresh: string, access: string): Promise<void> {
  return apiFetch<void>('/api/auth/logout/', {
    method: 'POST',
    body: { refresh },
    token: access,
  })
}

export function getProfile(token: string): Promise<UserProfile> {
  return apiFetch<UserProfile>('/api/auth/account/profile/', { token })
}
