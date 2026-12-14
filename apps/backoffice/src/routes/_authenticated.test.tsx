import { requests, stubFetch } from '@test/fetch'
import { session } from '@test/fixtures'
import { renderRoute } from '@test/router'
import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

describe('le pagine riservate', () => {
  it("senza sessione aprono l'accesso e ricordano da dove si veniva", async () => {
    const router = renderRoute('/articles/new', null)

    expect(await screen.findByRole('heading', { name: 'Accedi' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/sign-in')
    expect(router.state.location.search).toEqual({ redirect: '/articles/new' })
  })

  it('con la sessione mostrano la navigazione e chi ha fatto accesso', async () => {
    stubFetch({ 'GET /api/auth/get-session': { body: session } })
    renderRoute('/articles/new')

    expect(await screen.findByRole('link', { name: 'Articoli' })).toBeTruthy()
    expect(screen.getByText('autrice@example.test')).toBeTruthy()
  })

  it("se la sessione non si può leggere lo dicono, senza chiedere di nuovo l'accesso", async () => {
    stubFetch({ 'GET /api/auth/get-session': { status: 500, body: null } })
    renderRoute('/articles/new')

    expect(await screen.findByRole('heading', { name: 'Il servizio non risponde' })).toBeTruthy()
  })
})

describe("l'uscita", () => {
  it("chiude la sessione e torna all'accesso", async () => {
    stubFetch({
      'POST /api/auth/sign-out': { body: { success: true } },
      'GET /api/auth/get-session': { body: null },
    })
    const router = renderRoute('/articles/new', session)

    fireEvent.click(await screen.findByRole('button', { name: 'Esci' }))

    expect(await screen.findByRole('heading', { name: 'Accedi' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/sign-in')
    expect(requests('POST /api/auth/sign-out')).toHaveLength(1)
  })

  it("se non riesce lo dice e resta dov'è", async () => {
    stubFetch({ 'POST /api/auth/sign-out': { status: 500, body: null } })
    const router = renderRoute('/articles/new', session)

    fireEvent.click(await screen.findByRole('button', { name: 'Esci' }))

    expect((await screen.findByRole('alert')).textContent).toBe('Uscita non riuscita')
    expect(router.state.location.pathname).toBe('/articles/new')
  })
})
