import { assertTokenPair, assertUserProfile } from '../api/auth'
import { login as apiLogin, register as apiRegister } from '../api/auth'
import type { LoginPayload, RegisterPayload, TokenPair } from '../types/auth'

/**
 * Outcome is explicit so callers never have to infer which stage failed:
 * - `authenticated`: registration succeeded AND login succeeded (tokens validated).
 * - `registered-login-failed`: registration succeeded, login did not.
 * Registration failures are thrown (validation, duplicate, network, …),
 * never returned as `registered-login-failed`.
 */
export type RegisterAndLoginResult =
  | { outcome: 'authenticated'; tokens: TokenPair }
  | { outcome: 'registered-login-failed'; cause: unknown }

export interface RegisterLoginDeps {
  register: (payload: RegisterPayload) => Promise<unknown>
  login: (payload: LoginPayload) => Promise<unknown>
}

const defaultDeps: RegisterLoginDeps = {
  register: apiRegister,
  login: apiLogin,
}

export async function registerAndLogin(
  payload: RegisterPayload,
  deps: RegisterLoginDeps = defaultDeps,
): Promise<RegisterAndLoginResult> {
  // Stage 1 — registration. Any failure (including a malformed success
  // body) propagates to the caller as a registration failure.
  const registered = await deps.register(payload)
  assertUserProfile(registered)

  // Stage 2 — automatic login. Any failure here means the account exists
  // but there is no session yet; report it distinctly, store nothing.
  try {
    const rawTokens = await deps.login({
      username: payload.username,
      password: payload.password,
    })
    const tokens = assertTokenPair(rawTokens)
    return { outcome: 'authenticated', tokens }
  } catch (cause) {
    return { outcome: 'registered-login-failed', cause }
  }
}
