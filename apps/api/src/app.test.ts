import { HTTPException } from 'hono/http-exception'
import { describe, expect, it, vi } from 'vitest'

import { memoryArticleRepository } from '#modules/articles'
import {
  ConflictError,
  type DomainError,
  ForbiddenError,
  NotFoundError,
  UnauthenticatedError,
  ValidationError,
} from '#modules/shared'

import { appDiProva, BACK_OFFICE } from './app.fixtures.ts'

const cheLancia = (errore: Error) => {
  const { repository } = memoryArticleRepository()
  return appDiProva(null, { articles: { ...repository, listPublished: () => Promise.reject(errore) } }).app
}

describe("l'app", () => {
  it('risponde a /health', async () => {
    expect(await (await appDiProva().app.request('/health')).json()).toEqual({ status: 'ok' })
  })

  it('passa a Better Auth le richieste di /api/auth', async () => {
    const risposta = await appDiProva().app.request('/api/auth/sign-in/email', { method: 'POST' })

    expect(await risposta.text()).toBe('auth /api/auth/sign-in/email')
  })

  it("risponde alla preflight del back office con le credenziali, e non a un'altra origine", async () => {
    const preflight = (origin: string) =>
      appDiProva().app.request('/me/articles', {
        method: 'OPTIONS',
        headers: { origin, 'access-control-request-method': 'POST' },
      })

    const ammessa = await preflight(BACK_OFFICE)
    expect(ammessa.headers.get('access-control-allow-origin')).toBe(BACK_OFFICE)
    expect(ammessa.headers.get('access-control-allow-credentials')).toBe('true')
    expect((await preflight('https://altro.example')).headers.get('access-control-allow-origin')).toBeNull()
  })
})

describe('la traduzione degli errori di dominio', () => {
  it.each<[DomainError, number]>([
    [new NotFoundError('articolo', 'a1'), 404],
    [new ConflictError('già pubblicato'), 409],
    [new ValidationError('richiesta non valida'), 422],
    [new UnauthenticatedError(), 401],
    [new ForbiddenError(), 403],
  ])('%s risponde %i', async (errore, stato) => {
    const risposta = await cheLancia(errore).request('/articles')

    expect(risposta.status).toBe(stato)
    expect(await risposta.json()).toMatchObject({ error: errore.code, message: errore.message })
  })

  it('porta i campi sbagliati di una richiesta non valida', async () => {
    const risposta = await appDiProva().app.request('/articles?page=0')

    expect(risposta.status).toBe(422)
    expect(await risposta.json()).toMatchObject({ error: 'validation', issues: [{ field: 'page' }] })
  })

  it('lascia a una HTTPException la sua risposta', async () => {
    expect((await cheLancia(new HTTPException(418, { message: 'teiera' })).request('/articles')).status).toBe(418)
  })

  it('risponde 500 senza dettagli a un errore inatteso, e lo stampa', async () => {
    const stampa = vi.spyOn(console, 'error').mockImplementation(() => {})

    const risposta = await cheLancia(new Error('segreto interno')).request('/articles')

    expect(stampa).toHaveBeenCalledOnce()
    stampa.mockRestore()
    expect(risposta.status).toBe(500)
    expect(await risposta.json()).toEqual({ error: 'internal_error' })
  })
})
