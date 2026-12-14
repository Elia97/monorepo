import { requests, stubFetch } from '@test/fetch'
import { draft, published, session } from '@test/fixtures'
import { renderRoute } from '@test/router'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

const PNG = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'foto.png', { type: 'image/png' })

const withImage = { ...draft, imageUrl: 'https://media.test/articles/a1/foto.png' }

async function chooseImage() {
  fireEvent.change(await screen.findByLabelText('Nuova immagine'), { target: { files: [PNG] } })
  // happy-dom giudica vuoto un input file obbligatorio anche dopo la scelta, e il click non invierebbe.
  fireEvent.submit(screen.getByRole('form', { name: 'Immagine' }))
}

describe("la modifica dell'articolo", () => {
  it('salva titolo e testo e lo dice', async () => {
    stubFetch({
      'GET /me/articles/a1': { body: draft },
      'PUT /me/articles/a1': { body: { ...draft, title: 'Un titolo nuovo' } },
    })
    renderRoute('/articles/a1', session)

    fireEvent.change(await screen.findByLabelText('Titolo'), { target: { value: 'Un titolo nuovo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salva' }))

    expect(await screen.findByRole('heading', { name: 'Un titolo nuovo' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('Salvato.')
    expect(requests('PUT /me/articles/a1')).toEqual([{ title: 'Un titolo nuovo', body: 'Il testo della bozza.' }])
  })

  it("di un articolo che non c'è apre la pagina non trovata", async () => {
    stubFetch({ 'GET /me/articles/a9': { status: 404, body: { error: 'not_found' } } })
    renderRoute('/articles/a9', session)

    expect(await screen.findByRole('heading', { name: 'Pagina non trovata' })).toBeTruthy()
  })
})

describe('la pubblicazione', () => {
  it('pubblica la bozza e toglie il pulsante', async () => {
    stubFetch({
      'GET /me/articles/a1': { body: draft },
      'POST /me/articles/a1/publish': { body: { ...draft, status: 'published' } },
    })
    renderRoute('/articles/a1', session)

    fireEvent.click(await screen.findByRole('button', { name: 'Pubblica' }))

    expect(await screen.findByText('Pubblicato')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Pubblica' })).toBeNull()
  })

  it("a un rifiuto rilegge l'articolo, che nel frattempo può essere già uscito", async () => {
    stubFetch({
      'GET /me/articles/a1': [{ body: draft }, { body: { ...draft, status: 'published' } }],
      'POST /me/articles/a1/publish': { status: 409, body: { error: 'conflict', message: 'già pubblicato' } },
    })
    renderRoute('/articles/a1', session)

    fireEvent.click(await screen.findByRole('button', { name: 'Pubblica' }))

    expect(await screen.findByText('Pubblicato')).toBeTruthy()
    expect(requests('GET /me/articles/a1')).toHaveLength(2)
  })

  it("di un articolo già uscito non c'è", async () => {
    stubFetch({ 'GET /me/articles/a2': { body: published } })
    renderRoute('/articles/a2', session)

    expect(await screen.findByText('Pubblicato')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Pubblica' })).toBeNull()
  })

  it('se non riesce lo dice', async () => {
    stubFetch({
      'GET /me/articles/a1': { body: draft },
      'POST /me/articles/a1/publish': { status: 500, body: { error: 'internal_error' } },
    })
    renderRoute('/articles/a1', session)

    fireEvent.click(await screen.findByRole('button', { name: 'Pubblica' }))

    expect((await screen.findByRole('alert')).textContent).toBe('La pubblicazione non è riuscita: riprova.')
  })
})

describe("l'immagine", () => {
  it('parte come multipart e prende il posto della precedente', async () => {
    stubFetch({
      'GET /me/articles/a1': { body: draft },
      'PUT /me/articles/a1/image': { body: withImage },
    })
    renderRoute('/articles/a1', session)

    expect(await screen.findByText('Nessuna immagine.')).toBeTruthy()
    await chooseImage()

    const image = await screen.findByRole('img')
    expect(image.getAttribute('src')).toBe(withImage.imageUrl)
    const [form] = requests('PUT /me/articles/a1/image') as FormData[]
    expect(form?.get('image')).toBeInstanceOf(File)
  })

  it("mette l'errore del 422 accanto al campo", async () => {
    stubFetch({
      'GET /me/articles/a1': { body: draft },
      'PUT /me/articles/a1/image': {
        status: 422,
        body: { error: 'validation', message: 'x', issues: [{ field: 'image', message: 'al massimo 4194304 byte' }] },
      },
    })
    renderRoute('/articles/a1', session)

    await chooseImage()

    expect(await screen.findByText('al massimo 4194304 byte')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a un errore che non riguarda il file lo dice', async () => {
    stubFetch({
      'GET /me/articles/a1': { body: draft },
      'PUT /me/articles/a1/image': { status: 500, body: { error: 'internal_error' } },
    })
    renderRoute('/articles/a1', session)

    await chooseImage()

    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Il caricamento non è riuscito: riprova.'))
  })
})
