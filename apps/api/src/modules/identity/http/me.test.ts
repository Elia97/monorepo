import { Hono } from 'hono'
import { describe, expect, it } from 'vitest'

import { DomainError } from '#modules/shared'

import { meRoutes } from './me.ts'
import { readSession, type SessionEnv, type SessionReader } from './session.ts'

const UTENTE = { id: 'u1', name: 'Ada', email: 'ada@example.test' }

const lettore = (session: { user: typeof UTENTE } | null): SessionReader => ({
  api: { getSession: async () => session },
})

const appCon = (reader: SessionReader) =>
  new Hono<SessionEnv>()
    .onError((error, c) => (error instanceof DomainError ? c.json({ error: error.code }, 401) : c.json({}, 500)))
    .use('/*', readSession(reader))
    .route('/', meRoutes())

describe('GET /me', () => {
  it("risponde con chi ha aperto la sessione, senza altri campi dell'utente", async () => {
    const risposta = await appCon(lettore({ user: { ...UTENTE } })).request('/me')

    expect(risposta.status).toBe(200)
    expect(await risposta.json()).toEqual(UTENTE)
  })

  it('senza sessione risponde 401', async () => {
    const risposta = await appCon(lettore(null)).request('/me')

    expect(risposta.status).toBe(401)
    expect(await risposta.json()).toEqual({ error: 'unauthenticated' })
  })

  it('legge la sessione senza rinnovarla, dagli header della richiesta', async () => {
    const chiamate: unknown[] = []
    const reader: SessionReader = {
      api: {
        getSession: async (context) => {
          chiamate.push({ cookie: context.headers.get('cookie'), query: context.query })
          return null
        },
      },
    }

    await appCon(reader).request('/me', { headers: { cookie: 'sessione=1' } })

    expect(chiamate).toEqual([{ cookie: 'sessione=1', query: { disableRefresh: true } }])
  })
})
