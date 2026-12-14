import { renderToFragment } from '@test/container'
import { articlePage, publishedArticle } from '@test/fixtures/articles'
import { describe, expect, it } from 'vitest'

import ArticleList from '@/views/article-list.astro'

const render = (page: ReturnType<typeof articlePage>) => renderToFragment(ArticleList, { props: { page } })

const pagination = (document: Awaited<ReturnType<typeof render>>) => ({
  previous: document.querySelector('nav[aria-label="Paginazione"] a[rel="prev"]')?.getAttribute('href'),
  next: document.querySelector('nav[aria-label="Paginazione"] a[rel="next"]')?.getAttribute('href'),
})

describe("l'elenco degli articoli", () => {
  it('collega ogni articolo alla sua pagina, con data e sommario', async () => {
    const document = await render(articlePage())

    const link = document.querySelector('article h2 a')
    expect(link?.textContent?.trim()).toBe('Primo articolo')
    expect(link?.getAttribute('href')).toBe('/articoli/0193a1b2-0000-7000-8000-000000000001')
    expect(document.querySelector('article time')?.getAttribute('datetime')).toBe('2026-12-01T10:00:00.000Z')
    expect(document.querySelector('article p')?.textContent).toBe('Il corpo del primo articolo.')
  })

  it('senza articoli lo dice, e non mostra la paginazione', async () => {
    const document = await render(articlePage({ items: [], total: 0 }))

    expect(document.body.textContent).toContain('Nessun articolo pubblicato.')
    expect(document.querySelector('nav')).toBeNull()
  })

  it('sulla prima pagina porta solo alla successiva', async () => {
    const document = await render(articlePage({ total: 25 }))

    expect(pagination(document)).toEqual({ previous: undefined, next: '/?page=2' })
  })

  it('in mezzo porta alla precedente e alla successiva, e la seconda torna alla radice', async () => {
    const document = await render(articlePage({ page: 2, total: 25 }))

    expect(pagination(document)).toEqual({ previous: '/', next: '/?page=3' })
  })

  it("sull'ultima pagina porta solo alla precedente", async () => {
    const document = await render(articlePage({ page: 3, total: 25, items: [publishedArticle()] }))

    expect(pagination(document)).toEqual({ previous: '/?page=2', next: undefined })
  })
})
