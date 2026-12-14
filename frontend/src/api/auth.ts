import { apiFetch } from './client'
import type {
  LoginPayload,
  RegisterPayload,
  TokenPair,
  UserProfile,
} from '../types/auth'

export function register(payload: RegisterPayload): Promise<UserProfile> {
  return apiFetch<UserProfile>('/api/auth/register/', {
    method: 'POST',
    body: payload,
  })
}

export function login(payload: LoginPayload): Promise<TokenPair> {
  return apiFetch<TokenPair>('/api/auth/login/', {
    method: 'POST',
    body: payload,
  })
}

/** Exchange a refresh token for a new access token (refresh is not rotated). */
export function refreshTokens(
  refresh: string,
): Promise<{ access: string }> {
  return apiFetch<{ access: string }>('/api/auth/token/refresh/', {
    method: 'POST',
    body: { refresh },
  })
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
