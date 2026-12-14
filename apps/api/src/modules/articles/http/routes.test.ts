import { Hono } from 'hono'
import { describe, expect, it } from 'vitest'

import { DomainError, memoryMediaStorage } from '#modules/shared'

import { memoryArticleRepository } from '../application/memory-repository.ts'
import { type Article, draftArticle, publishArticle } from '../domain/article.ts'
import { articleRoutes } from './routes.ts'

const pubblicato = (id: string, giorno: number): Article =>
  publishArticle(
    draftArticle(id, 'u1', { title: `Titolo ${id}`, body: 'Testo' }, new Date('2026-12-01T00:00:00Z')),
    new Date(Date.UTC(2026, 11, giorno)),
  )

const STATO = { not_found: 404, conflict: 409, validation: 422, unauthenticated: 401, forbidden: 403 } as const

const appCon = (articoli: Article[]) => {
  const { repository } = memoryArticleRepository(articoli)
  return new Hono()
    .onError((error, c) =>
      error instanceof DomainError ? c.json({ error: error.code }, STATO[error.code]) : c.json({}, 500),
    )
    .route('/', articleRoutes({ articles: repository, media: memoryMediaStorage().storage }))
}

describe('GET /articles', () => {
  it('elenca i pubblicati dal più recente, senza autore e con l’indirizzo dell’immagine', async () => {
    const conImmagine = { ...pubblicato('a2', 3), imageKey: 'articles/a2/i.png' }
    const bozza = draftArticle('a3', 'u1', { title: 'Bozza', body: 'Testo' }, new Date('2026-12-05T00:00:00Z'))

    const risposta = await appCon([pubblicato('a1', 2), conImmagine, bozza]).request('/articles')

    expect(risposta.status).toBe(200)
    const pagina = (await risposta.json()) as { items: { id: string }[] }
    expect(pagina).toMatchObject({ total: 2, page: 1, perPage: 10 })
    expect(pagina.items.map((item) => item.id)).toEqual(['a2', 'a1'])
    expect(pagina.items[0]).toMatchObject({ imageUrl: 'https://media.test/articles/a2/i.png' })
    expect(pagina.items[0]).not.toHaveProperty('authorId')
  })

  it('legge pagina e dimensione dalla query string', async () => {
    const risposta = await appCon([pubblicato('a1', 2), pubblicato('a2', 3)]).request('/articles?page=2&perPage=1')

    expect(await risposta.json()).toMatchObject({ page: 2, perPage: 1, items: [{ id: 'a1' }] })
  })

  it('rifiuta una pagina che non è un numero positivo', async () => {
    expect((await appCon([]).request('/articles?page=0')).status).toBe(422)
  })
})

describe('GET /articles/:id', () => {
  it('risponde con un articolo pubblicato', async () => {
    const risposta = await appCon([pubblicato('a1', 2)]).request('/articles/a1')

    expect(await risposta.json()).toMatchObject({ id: 'a1', status: 'published', imageUrl: null })
  })

  it('risponde 404 a una bozza', async () => {
    const bozza = draftArticle('a1', 'u1', { title: 'Bozza', body: 'Testo' }, new Date())

    expect((await appCon([bozza]).request('/articles/a1')).status).toBe(404)
  })
})
