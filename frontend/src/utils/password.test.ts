import { describe, expect, it } from 'vitest'
import { validatePasswordPair } from './password'

describe('validatePasswordPair', () => {
  it('accepts matching passwords of at least 8 characters', () => {
    expect(validatePasswordPair('password123', 'password123')).toEqual({})
  })

  it('reports mismatch under confirm', () => {
    expect(validatePasswordPair('password123', 'password124')).toEqual({
      confirm: 'Passwords do not match.',
    })
  })

  it('reports too-short password under password even when both match', () => {
    expect(validatePasswordPair('short', 'short')).toEqual({
      password: 'Password must be at least 8 characters.',
    })
  })

  it('reports length before mismatch', () => {
    expect(validatePasswordPair('short', 'different')).toEqual({
      password: 'Password must be at least 8 characters.',
    })
  })

  it('reports mismatch when confirm is empty', () => {
    expect(validatePasswordPair('password123', '')).toEqual({
      confirm: 'Passwords do not match.',
    })
  })

  it('reports length when both are empty', () => {
    expect(validatePasswordPair('', '')).toEqual({
      password: 'Password must be at least 8 characters.',
    })
  })
})
