import { describe, expect, it, vi } from 'vitest'
import { registerAndLogin } from './registerAndLogin'
import type { RegisterLoginDeps } from './registerAndLogin'
import { ApiError, UnexpectedResponseError } from '../api/client'
import type { RegisterPayload } from '../types/auth'

const payload: RegisterPayload = {
  username: 'jane',
  email: 'jane@example.com',
  password: 'password123',
  first_name: 'Jane',
  last_name: 'Doe',
  phone_number: '1234567890',
}

const profile = { id: 1, username: 'jane' }
const tokens = { access: 'access-token', refresh: 'refresh-token' }

function deps(overrides: Partial<RegisterLoginDeps> = {}): RegisterLoginDeps {
  return {
    register: vi.fn().mockResolvedValue(profile),
    login: vi.fn().mockResolvedValue(tokens),
    ...overrides,
  }
}

describe('registerAndLogin', () => {
  it('returns authenticated with validated tokens when both stages succeed', async () => {
    const result = await registerAndLogin(payload, deps())
    expect(result).toEqual({ outcome: 'authenticated', tokens })
  })

  it('throws registration validation errors (e.g. duplicate username) without calling login', async () => {
    const duplicate = new ApiError(400, 'Bad Request', {
      username: ['A user with that username already exists.'],
    })
    const login = vi.fn().mockResolvedValue(tokens)
    const run = registerAndLogin(
      payload,
      deps({ register: vi.fn().mockRejectedValue(duplicate), login }),
    )
    await expect(run).rejects.toBe(duplicate)
    expect(login).not.toHaveBeenCalled()
  })

  it('throws network errors from registration without calling login', async () => {
    const networkError = new TypeError('Failed to fetch')
    const login = vi.fn().mockResolvedValue(tokens)
    const run = registerAndLogin(
      payload,
      deps({ register: vi.fn().mockRejectedValue(networkError), login }),
    )
    await expect(run).rejects.toBe(networkError)
    expect(login).not.toHaveBeenCalled()
  })

  it('throws server errors from registration without calling login', async () => {
    const serverError = new ApiError(500, 'Internal Server Error', null)
    const login = vi.fn().mockResolvedValue(tokens)
    const run = registerAndLogin(
      payload,
      deps({ register: vi.fn().mockRejectedValue(serverError), login }),
    )
    await expect(run).rejects.toBe(serverError)
    expect(login).not.toHaveBeenCalled()
  })

  it('throws on a malformed registration success body without calling login', async () => {
    const login = vi.fn().mockResolvedValue(tokens)
    const run = registerAndLogin(
      payload,
      deps({ register: vi.fn().mockResolvedValue({}), login }),
    )
    await expect(run).rejects.toBeInstanceOf(UnexpectedResponseError)
    expect(login).not.toHaveBeenCalled()
  })

  it.each([
    [
      'login 401 after successful registration',
      new ApiError(401, 'Unauthorized', {
        detail: 'No active account found with the given credentials',
      }),
    ],
    ['login network error after successful registration', new TypeError('Failed to fetch')],
    [
      'login 500 after successful registration',
      new ApiError(500, 'Internal Server Error', null),
    ],
  ])('returns registered-login-failed on %s', async (_label, loginError) => {
    const result = await registerAndLogin(
      payload,
      deps({ login: vi.fn().mockRejectedValue(loginError) }),
    )
    expect(result.outcome).toBe('registered-login-failed')
    if (result.outcome === 'registered-login-failed') {
      expect(result.cause).toBe(loginError)
    }
  })

  it('returns registered-login-failed on malformed login tokens', async () => {
    const result = await registerAndLogin(
      payload,
      deps({ login: vi.fn().mockResolvedValue({ access: '', refresh: 'x' }) }),
    )
    expect(result.outcome).toBe('registered-login-failed')
  })

  it('returns registered-login-failed when login resolves a non-object body', async () => {
    const result = await registerAndLogin(
      payload,
      deps({ login: vi.fn().mockResolvedValue(null) }),
    )
    expect(result.outcome).toBe('registered-login-failed')
  })
})
