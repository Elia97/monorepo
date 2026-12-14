import { describe, expect, it } from 'vitest'

import { ConflictError } from '#modules/shared'

import { draftArticle, publishArticle } from './article.ts'

const ADESSO = new Date('2026-12-12T10:00:00Z')
const DOPO = new Date('2026-12-12T11:00:00Z')

const bozza = () => draftArticle('a1', 'u1', { title: 'Titolo', body: 'Testo' }, ADESSO)

describe("l'articolo", () => {
  it('nasce bozza, senza immagine e senza data di pubblicazione', () => {
    expect(bozza()).toEqual({
      id: 'a1',
      authorId: 'u1',
      title: 'Titolo',
      body: 'Testo',
      status: 'draft',
      imageKey: null,
      createdAt: ADESSO,
      updatedAt: ADESSO,
      publishedAt: null,
    })
  })

  it("si pubblica con l'istante della pubblicazione", () => {
    expect(publishArticle(bozza(), DOPO)).toMatchObject({ status: 'published', publishedAt: DOPO, updatedAt: DOPO })
  })

  it('si pubblica una volta sola', () => {
    expect(() => publishArticle(publishArticle(bozza(), DOPO), DOPO)).toThrow(ConflictError)
  })
})
