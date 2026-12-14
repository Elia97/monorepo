import { describe, expect, it } from 'vitest'

import { newId } from './id.ts'

describe('newId', () => {
  it('genera UUID di versione 7', () => {
    expect(newId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it('produce id ordinabili come stringhe anche nello stesso millisecondo', () => {
    const ids = Array.from({ length: 200 }, newId)
    expect(ids).toEqual([...ids].sort())
    expect(new Set(ids).size).toBe(ids.length)
  })
})
