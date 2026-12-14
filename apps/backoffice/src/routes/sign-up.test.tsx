import { requests, stubFetch } from '@test/fetch'
import { session } from '@test/fixtures'
import { renderRoute } from '@test/router'
import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

async function signUp() {
  fireEvent.change(await screen.findByLabelText('Nome e cognome'), { target: { value: 'Autrice di prova' } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'autrice@example.test' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'una-password-lunga' } })
  fireEvent.click(screen.getByRole('button', { name: "Crea l'account" }))
}

describe('la registrazione', () => {
  it("crea l'account con Better Auth e apre gli articoli", async () => {
    stubFetch({
      'POST /api/auth/sign-up/email': { body: { token: 't1', user: session.user } },
      'GET /api/auth/get-session': { body: session },
      'GET /me/articles': { body: [] },
    })
    const router = renderRoute('/sign-up', null)

    await signUp()

    expect(await screen.findByRole('heading', { name: 'I tuoi articoli' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/')
    expect(requests('POST /api/auth/sign-up/email')).toEqual([
      { name: 'Autrice di prova', email: 'autrice@example.test', password: 'una-password-lunga' },
    ])
  })

  it.each([
    ['USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL', 422, 'Esiste già un account con questa email: accedi.'],
    ['PASSWORD_TOO_SHORT', 400, 'La password è troppo corta.'],
    [undefined, 500, 'La registrazione non è riuscita: riprova fra poco.'],
  ])('a un errore %s lo dice', async (code, status, message) => {
    stubFetch({ 'POST /api/auth/sign-up/email': { status, body: { code } } })
    renderRoute('/sign-up', null)

    await signUp()

    expect((await screen.findByRole('alert')).textContent).toBe(message)
  })
})
