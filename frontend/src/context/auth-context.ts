import { createContext } from 'react'
import type { LoginPayload, RegisterPayload } from '../types/auth'
import type { RegisterAndLoginResult } from './registerAndLogin'

export interface AuthContextValue {
  isAuthenticated: boolean
  /** True until the stored session has been checked/refreshed on load. */
  isLoading: boolean
  login: (payload: LoginPayload) => Promise<void>
  /**
   * Register, then immediately log in with the same credentials.
   * Registration failures throw; a successful registration whose automatic
   * login failed resolves as `{ outcome: 'registered-login-failed' }`.
   */
  registerAndLogin: (
    payload: RegisterPayload,
  ) => Promise<RegisterAndLoginResult>
  logout: () => Promise<void>
  getAccessToken: () => string | null
}

export const AuthContext = createContext<AuthContextValue | null>(null)
