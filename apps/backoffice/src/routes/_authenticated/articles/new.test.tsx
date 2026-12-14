import { requests, stubFetch } from '@test/fetch'
import { draft, session } from '@test/fixtures'
import { renderRoute } from '@test/router'
import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

async function create() {
  fireEvent.change(await screen.findByLabelText('Titolo'), { target: { value: 'Una bozza' } })
  fireEvent.change(screen.getByLabelText('Testo'), { target: { value: 'Il testo della bozza.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Crea la bozza' }))
}

describe('il nuovo articolo', () => {
  it('nasce bozza e apre la sua pagina', async () => {
    stubFetch({ 'POST /me/articles': { status: 201, body: draft } })
    const router = renderRoute('/articles/new', session)

    await create()

    expect(await screen.findByRole('heading', { name: 'Una bozza' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/articles/a1')
    expect(requests('POST /me/articles')).toEqual([{ title: 'Una bozza', body: 'Il testo della bozza.' }])
  })

  it("mette l'errore del 422 accanto al campo", async () => {
    stubFetch({
      'POST /me/articles': {
        status: 422,
        body: { error: 'validation', message: 'x', issues: [{ field: 'title', message: 'troppo lungo' }] },
      },
    })
    renderRoute('/articles/new', session)

    await create()

    const title = screen.getByLabelText('Titolo')
    expect(await screen.findByText('troppo lungo')).toBeTruthy()
    expect(title.getAttribute('aria-invalid')).toBe('true')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a un errore che non riguarda i campi lo dice', async () => {
    stubFetch({ 'POST /me/articles': { status: 500, body: { error: 'internal_error' } } })
    renderRoute('/articles/new', session)

    await create()

    expect((await screen.findByRole('alert')).textContent).toBe('Il salvataggio non è riuscito: riprova.')
  })
})
