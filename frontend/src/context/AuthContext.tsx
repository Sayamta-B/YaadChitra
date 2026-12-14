import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { login as apiLogin, logout as apiLogout, refreshTokens } from '../api/auth'
import { registerAndLogin as runRegisterAndLogin } from './registerAndLogin'
import { AuthContext } from './auth-context'
import type { AuthContextValue } from './auth-context'
import type { LoginPayload, RegisterPayload } from '../types/auth'

const ACCESS_KEY = 'yaadchitra.accessToken'
const REFRESH_KEY = 'yaadchitra.refreshToken'

/** True if the JWT's `exp` claim is missing, unparseable, or in the past. */
function isTokenExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1]
    if (!payload) {
      return true
    }
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const claims = JSON.parse(atob(base64)) as { exp?: unknown }
    return typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    localStorage.getItem(ACCESS_KEY),
  )
  const [isLoading, setIsLoading] = useState(true)

  const storeTokens = useCallback((access: string, refresh: string) => {
    localStorage.setItem(ACCESS_KEY, access)
    localStorage.setItem(REFRESH_KEY, refresh)
    setAccessToken(access)
  }, [])

  const clearTokens = useCallback(() => {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
    setAccessToken(null)
  }, [])

  // On load: keep a valid session, refresh an expired access token once,
  // otherwise leave the user anonymous.
  useEffect(() => {
    let cancelled = false

    async function restoreSession() {
      const storedAccess = localStorage.getItem(ACCESS_KEY)
      const storedRefresh = localStorage.getItem(REFRESH_KEY)

      if (!storedAccess || isTokenExpired(storedAccess)) {
        if (storedRefresh && !isTokenExpired(storedRefresh)) {
          try {
            const { access } = await refreshTokens(storedRefresh)
            if (!cancelled) {
              localStorage.setItem(ACCESS_KEY, access)
              setAccessToken(access)
            }
          } catch {
            if (!cancelled) {
              clearTokens()
            }
          }
        } else if (storedAccess || storedRefresh) {
          clearTokens()
        }
      }
      if (!cancelled) {
        setIsLoading(false)
      }
    }

    void restoreSession()
    return () => {
      cancelled = true
    }
  }, [clearTokens])

  const getAccessToken = useCallback(() => accessToken, [accessToken])

  const login = useCallback(
    async (payload: LoginPayload) => {
      const tokens = await apiLogin(payload)
      storeTokens(tokens.access, tokens.refresh)
    },
    [storeTokens],
  )

  const registerAndLogin = useCallback(
    async (payload: RegisterPayload) => {
      const result = await runRegisterAndLogin(payload)
      // Only a validated, authenticated outcome establishes a session.
      // Registration failures throw; `registered-login-failed` stores nothing.
      if (result.outcome === 'authenticated') {
        storeTokens(result.tokens.access, result.tokens.refresh)
      }
      return result
    },
    [storeTokens],
  )

  const logout = useCallback(async () => {
    const access = localStorage.getItem(ACCESS_KEY)
    const refresh = localStorage.getItem(REFRESH_KEY)
    // Best effort: always clear the local session, even if the blacklist
    // call fails (e.g. the access token already expired).
    if (access && refresh) {
      try {
        await apiLogout(refresh, access)
      } catch {
        // Local logout still proceeds.
      }
    }
    clearTokens()
  }, [clearTokens])

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: accessToken !== null && !isTokenExpired(accessToken),
      isLoading,
      login,
      registerAndLogin,
      logout,
      getAccessToken,
    }),
    [accessToken, isLoading, login, registerAndLogin, logout, getAccessToken],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
