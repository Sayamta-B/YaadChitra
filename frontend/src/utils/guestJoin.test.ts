import { describe, expect, it } from 'vitest'
import { parseEventJoinInput } from './guestJoin'

const ID = '123e4567-e89b-12d3-a456-426614174000'

describe('parseEventJoinInput', () => {
  it('accepts a bare event id', () => {
    expect(parseEventJoinInput(ID)).toBe(ID)
    expect(parseEventJoinInput(`  ${ID}  `)).toBe(ID)
  })

  it('accepts an /e/<id> path', () => {
    expect(parseEventJoinInput(`/e/${ID}`)).toBe(ID)
  })

  it('accepts a full event URL from any origin', () => {
    expect(parseEventJoinInput(`http://localhost:5173/e/${ID}`)).toBe(ID)
    expect(parseEventJoinInput(`https://yaadchitra.example/e/${ID}?ref=qr`)).toBe(
      ID,
    )
  })

  it('normalizes uppercase ids to lowercase', () => {
    expect(parseEventJoinInput(ID.toUpperCase())).toBe(ID)
  })

  it('returns null when there is no event id', () => {
    expect(parseEventJoinInput('')).toBeNull()
    expect(parseEventJoinInput('not a link')).toBeNull()
    expect(parseEventJoinInput('http://localhost:5173/e/not-an-id')).toBeNull()
  })
})
