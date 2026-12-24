import { describe, expect, it } from 'vitest'

import { ADA, ADESSO, appDiProva } from '../app.fixtures.ts'
import { MAX_IMAGE_BYTES } from './article-routes.ts'

const json = (method: string, corpo: unknown) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(corpo),
})

const conImmagine = (byte: Uint8Array<ArrayBuffer>, nome = 'foto.png') => {
  const form = new FormData()
  form.append('image', new File([byte], nome))
  return { method: 'PUT', body: form }
}

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])

const conBozza = async () => {
  const prova = appDiProva({ user: ADA })
  const risposta = await prova.app.request('/me/articles', json('POST', { title: ' Titolo ', body: 'Testo' }))
  const { id } = (await risposta.json()) as { id: string }
  return { ...prova, id, risposta }
}

describe("le route dell'autore", () => {
  it('senza sessione rispondono 401, prima di guardare il corpo', async () => {
    const { app } = appDiProva()

    expect((await app.request('/me/articles')).status).toBe(401)
    expect((await app.request('/me/articles', json('POST', {}))).status).toBe(401)
    expect((await app.request('/me/articles/a1/publish', { method: 'POST' })).status).toBe(401)
  })

  it("creano una bozza dell'autore, con il titolo ripulito", async () => {
    const { risposta, rows, id } = await conBozza()

    expect(risposta.status).toBe(201)
    expect(rows.get(id)).toMatchObject({ authorId: ADA.id, title: 'Titolo', status: 'draft', createdAt: ADESSO })
  })

  it('modificano, elencano e pubblicano la bozza', async () => {
    const { app, id } = await conBozza()

    await app.request(`/me/articles/${id}`, json('PUT', { title: 'Nuovo', body: 'Altro' }))
    const pubblicato = await app.request(`/me/articles/${id}/publish`, { method: 'POST' })
    const elenco = await (await app.request('/me/articles')).json()

    expect(await pubblicato.json()).toMatchObject({ id, title: 'Nuovo', status: 'published' })
    expect(elenco).toMatchObject([{ id, status: 'published' }])
    expect((await app.request(`/me/articles/${id}/publish`, { method: 'POST' })).status).toBe(409)
  })

  it('rifiutano un titolo vuoto', async () => {
    const { app } = appDiProva({ user: ADA })

    expect((await app.request('/me/articles', json('POST', { title: ' ', body: 'Testo' }))).status).toBe(422)
  })

  it("rispondono 404 sull'articolo di un altro autore", async () => {
    const { app, id, repository } = await conBozza()
    const altro = appDiProva({ user: { ...ADA, id: 'u2' } }, { articles: repository })

    expect((await altro.app.request(`/me/articles/${id}`)).status).toBe(404)
    expect((await altro.app.request(`/me/articles/${id}/publish`, { method: 'POST' })).status).toBe(404)
    expect((await app.request('/me/articles/non-esiste')).status).toBe(404)
  })
})

describe("l'immagine dell'articolo", () => {
  it("salvano l'immagine mandata in multipart, e ne danno l'indirizzo", async () => {
    const { app, id, files } = await conBozza()

    const risposta = await app.request(`/me/articles/${id}/image`, conImmagine(PNG))

    expect(risposta.status).toBe(200)
    const { imageUrl } = (await risposta.json()) as { imageUrl: string }
    expect(imageUrl).toMatch(new RegExp(`^https://media.test/articles/${id}/.+\\.png$`))
    expect(files.size).toBe(1)
  })

  it("rifiutano un file che non è un'immagine, e uno oltre il limite", async () => {
    const { app, id, files } = await conBozza()

    const gif = await app.request(`/me/articles/${id}/image`, conImmagine(new TextEncoder().encode('GIF89a')))
    const grande = await app.request(`/me/articles/${id}/image`, conImmagine(new Uint8Array(MAX_IMAGE_BYTES + 1)))

    expect([gif.status, grande.status]).toEqual([422, 422])
    expect(await grande.json()).toMatchObject({ issues: [{ field: 'image' }] })
    expect(files.size).toBe(0)
  })
})
