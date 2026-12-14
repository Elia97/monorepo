import { renderToFragment } from '@test/container'
import { publishedArticle } from '@test/fixtures/articles'
import { describe, expect, it } from 'vitest'

import ArticleView from '@/views/article.astro'
import NotFound from '@/views/not-found.astro'

const render = (article: ReturnType<typeof publishedArticle>) => renderToFragment(ArticleView, { props: { article } })

describe("la pagina dell'articolo", () => {
  it('mostra titolo, data di pubblicazione e corpo', async () => {
    const document = await render(publishedArticle({ body: 'Primo.\n\nSecondo.' }))

    expect(document.querySelector('h1')?.textContent).toBe('Primo articolo')
    expect(document.querySelector('time')?.textContent).toBe('1 dicembre 2026')
    expect(document.body.textContent).toContain('Primo.\n\nSecondo.')
    expect(document.querySelector('img')).toBeNull()
  })

  it("mostra l'immagine quando c'è, caricata con priorità alta", async () => {
    const document = await render(publishedArticle({ imageUrl: 'https://media.test/articles/a1/foto.png' }))

    const image = document.querySelector('img')
    expect(image?.getAttribute('src')).toBe('https://media.test/articles/a1/foto.png')
    expect(image?.getAttribute('fetchpriority')).toBe('high')
  })

  it('senza data di pubblicazione non scrive un time vuoto', async () => {
    const document = await render(publishedArticle({ publishedAt: null }))

    expect(document.querySelector('time')).toBeNull()
  })
})

describe('la pagina non trovata', () => {
  it("lo dice e riporta all'elenco", async () => {
    const document = await renderToFragment(NotFound)

    expect(document.querySelector('h1')?.textContent).toBe('Pagina non trovata')
    expect(document.querySelector('a')?.getAttribute('href')).toBe('/')
  })
})
