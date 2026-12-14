import { describe, expect, it } from 'vitest'

import { parseEnv } from './env.ts'

describe('parseEnv', () => {
  it("tiene l'indirizzo dell'API quando è un URL", () => {
    expect(parseEnv({ VITE_API_URL: 'https://api.example.test' })).toEqual({
      VITE_API_URL: 'https://api.example.test',
    })
  })

  it('rifiuta un indirizzo che non è un URL', () => {
    expect(() => parseEnv({ VITE_API_URL: 'api.example.test' })).toThrow()
  })

  it("rifiuta l'assenza dell'indirizzo invece di partire con un default", () => {
    expect(() => parseEnv({})).toThrow()
  })
})
