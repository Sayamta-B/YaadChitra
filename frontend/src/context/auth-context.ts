import { createContext } from 'react'
import type { LoginPayload, RegisterPayload } from '../types/auth'

export interface AuthContextValue {
  isAuthenticated: boolean
  /** True until the stored session has been checked/refreshed on load. */
  isLoading: boolean
  login: (payload: LoginPayload) => Promise<void>
  /** Register, then immediately log in with the same credentials. */
  registerAndLogin: (payload: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
  getAccessToken: () => string | null
}

export const AuthContext = createContext<AuthContextValue | null>(null)
