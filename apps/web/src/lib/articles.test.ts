import { articlePage, publishedArticle } from '@test/fixtures/articles'
import { describe, expect, it } from 'vitest'

import { readPublishedArticle, readPublishedPage } from './articles.ts'

const answering = (status: number, body: unknown = {}) => {
  const requests: URL[] = []
  const fetch = async (input: string | Request | URL) => {
    requests.push(new URL(input instanceof Request ? input.url : input))
    return Response.json(body, { status })
  }
  return { fetch, requests }
}

describe('la pagina degli articoli pubblicati', () => {
  it("chiede all'API la pagina richiesta e ne restituisce il corpo", async () => {
    const api = answering(200, articlePage({ page: 2 }))

    expect(await readPublishedPage('2', api)).toEqual(articlePage({ page: 2 }))
    expect(api.requests[0]?.pathname).toBe('/articles')
    expect(api.requests[0]?.searchParams.get('page')).toBe('2')
  })

  it("senza pagina lascia il default all'API", async () => {
    const api = answering(200, articlePage())

    await readPublishedPage(null, api)

    expect(api.requests[0]?.searchParams.has('page')).toBe(false)
  })

  it("dà null quando l'API rifiuta la pagina con un 422", async () => {
    expect(await readPublishedPage('zero', answering(422))).toBeNull()
  })

  it("fallisce sugli altri status, con lo status nell'errore", async () => {
    await expect(readPublishedPage(null, answering(500))).rejects.toThrow(/500/)
  })
})

describe("l'articolo pubblicato", () => {
  it("chiede all'API l'articolo per id", async () => {
    const api = answering(200, publishedArticle())

    expect(await readPublishedArticle('a1', api)).toEqual(publishedArticle())
    expect(api.requests[0]?.pathname).toBe('/articles/a1')
  })

  it("dà null quando l'API risponde 404", async () => {
    expect(await readPublishedArticle('a1', answering(404, { error: 'not_found' }))).toBeNull()
  })

  it("fallisce sugli altri status, con lo status nell'errore", async () => {
    await expect(readPublishedArticle('a1', answering(503))).rejects.toThrow(/503/)
  })
})
