import { renderToFragment, renderToResponse } from '@test/container'
import { articlePage, publishedArticle } from '@test/fixtures/articles'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { readPublishedArticle, readPublishedPage } from '@/lib/articles'
import NotFoundPage from '@/pages/404.astro'
import ArticlePage from '@/pages/articoli/[id].astro'
import IndexPage from '@/pages/index.astro'

vi.mock('@/lib/articles', () => ({ readPublishedPage: vi.fn(), readPublishedArticle: vi.fn() }))

const request = (path: string) => ({ request: new Request(`https://example.com${path}`) })

afterEach(() => {
  vi.resetAllMocks()
})

describe("la pagina dell'elenco", () => {
  it('passa la pagina della query, e il canonical la conserva', async () => {
    vi.mocked(readPublishedPage).mockResolvedValue(articlePage({ page: 2, total: 25 }))

    const document = await renderToFragment(IndexPage, request('/?page=2&utm_source=x'))

    expect(readPublishedPage).toHaveBeenCalledWith('2')
    expect(document.querySelector('title')?.textContent).toBe('<PROJECT_NAME>')
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://example.com/?page=2')
  })

  it("risponde 404 quando l'API rifiuta la pagina", async () => {
    vi.mocked(readPublishedPage).mockResolvedValue(null)

    expect((await renderToResponse(IndexPage, request('/?page=zero'))).status).toBe(404)
  })
})

describe("la pagina dell'articolo", () => {
  it("chiede l'articolo dell'URL e lo nomina nel titolo e nel canonical", async () => {
    vi.mocked(readPublishedArticle).mockResolvedValue(publishedArticle({ id: 'a1' }))

    const document = await renderToFragment(ArticlePage, { ...request('/articoli/a1'), params: { id: 'a1' } })

    expect(readPublishedArticle).toHaveBeenCalledWith('a1')
    expect(document.querySelector('title')?.textContent).toBe('Primo articolo — <PROJECT_NAME>')
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      'Il corpo del primo articolo.',
    )
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://example.com/articoli/a1',
    )
  })

  it("risponde 404 quando l'articolo non esiste", async () => {
    vi.mocked(readPublishedArticle).mockResolvedValue(null)

    const response = await renderToResponse(ArticlePage, { ...request('/articoli/a1'), params: { id: 'a1' } })

    expect(response.status).toBe(404)
  })
})

describe('la pagina 404', () => {
  it('non dichiara un canonical', async () => {
    const document = await renderToFragment(NotFoundPage, request('/inesistente'))

    expect(document.querySelector('link[rel="canonical"]')).toBeNull()
  })
})
