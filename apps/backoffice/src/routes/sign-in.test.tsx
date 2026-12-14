import { requests, stubFetch } from '@test/fetch'
import { draft, session } from '@test/fixtures'
import { renderRoute } from '@test/router'
import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { signInSearch } from './sign-in.tsx'

async function signIn() {
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'autrice@example.test' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'una-password-lunga' } })
  fireEvent.click(screen.getByRole('button', { name: 'Accedi' }))
}

describe("l'accesso", () => {
  it('manda email e password a Better Auth e torna alla pagina di partenza', async () => {
    stubFetch({
      'POST /api/auth/sign-in/email': { body: { redirect: false, token: 't1', user: session.user } },
      'GET /api/auth/get-session': { body: session },
      'GET /me/articles/a1': { body: draft },
    })
    const router = renderRoute('/sign-in?redirect=%2Farticles%2Fa1', null)

    await signIn()

    expect(await screen.findByRole('heading', { name: 'Una bozza' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/articles/a1')
    expect(requests('POST /api/auth/sign-in/email')).toEqual([
      { email: 'autrice@example.test', password: 'una-password-lunga' },
    ])
  })

  it('senza una pagina di partenza apre gli articoli', async () => {
    stubFetch({
      'POST /api/auth/sign-in/email': { body: { redirect: false, token: 't1', user: session.user } },
      'GET /api/auth/get-session': { body: session },
      'GET /me/articles': { body: [] },
    })
    const router = renderRoute('/sign-in', null)

    await signIn()

    expect(await screen.findByRole('heading', { name: 'I tuoi articoli' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/')
  })

  it.each([
    [401, 'Email o password non corrette.'],
    [500, 'Accesso non riuscito: riprova fra poco.'],
  ])('a una risposta %i lo dice', async (status, message) => {
    stubFetch({ 'POST /api/auth/sign-in/email': { status, body: { code: 'INVALID_EMAIL_OR_PASSWORD' } } })
    renderRoute('/sign-in', null)

    await signIn()

    expect((await screen.findByRole('alert')).textContent).toBe(message)
  })

  it('con la sessione già aperta va agli articoli', async () => {
    stubFetch({ 'GET /me/articles': { body: [] } })
    const router = renderRoute('/sign-in', session)

    expect(await screen.findByRole('heading', { name: 'I tuoi articoli' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/')
  })
})

describe('signInSearch', () => {
  it.each(['//altrove.example', '/\\altrove.example', 'https://altrove.example'])(
    'scarta %s, che porterebbe fuori dal back office',
    (redirect) => {
      expect(signInSearch.parse({ redirect })).toEqual({ redirect: undefined })
    },
  )

  it('tiene un percorso interno, query string compresa', () => {
    expect(signInSearch.parse({ redirect: '/?status=draft' })).toEqual({ redirect: '/?status=draft' })
  })
})
