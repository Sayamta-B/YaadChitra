import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/client'
import { classifyAuthError, fieldErrorsFrom } from './errors'

describe('classifyAuthError', () => {
  it('classifies fetch TypeError as network, never as empty validation', () => {
    const result = classifyAuthError(new TypeError('Failed to fetch'))
    expect(result.kind).toBe('network')
    expect(result.fields).toEqual({})
    expect(result.message).toMatch(/reach the server/i)
  })

  it('classifies 400 field errors as validation with the fields preserved', () => {
    const error = new ApiError(400, 'Bad Request', {
      username: ['A user with that username already exists.'],
      password: ['Ensure this field has at least 8 characters.'],
    })
    const result = classifyAuthError(error)
    expect(result.kind).toBe('validation')
    expect(result.fields.username).toBe(
      'A user with that username already exists.',
    )
    expect(fieldErrorsFrom(error)).toEqual(result.fields)
  })

  it('classifies 401 detail as credentials', () => {
    const error = new ApiError(401, 'Unauthorized', {
      detail: 'No active account found with the given credentials',
    })
    const result = classifyAuthError(error)
    expect(result.kind).toBe('credentials')
    expect(result.message).toMatch(/username or password/i)
  })

  it('classifies bodiless 500 as server, with no fields and a real message', () => {
    const result = classifyAuthError(
      new ApiError(500, 'Internal Server Error', null),
    )
    expect(result.kind).toBe('server')
    expect(result.fields).toEqual({})
    expect(result.message).toMatch(/server/i)
  })

  it('classifies non-object error bodies as unexpected, not validation', () => {
    const result = classifyAuthError(new ApiError(400, 'Bad Request', 'oops'))
    expect(result.kind).not.toBe('validation')
    expect(result.message).not.toBeNull()
  })

  it('classifies unknown thrown values as unexpected', () => {
    const result = classifyAuthError('boom')
    expect(result.kind).toBe('unexpected')
    expect(result.message).toMatch(/unexpected/i)
  })
})
