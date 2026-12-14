import { describe, expect, it } from 'vitest'

import { ConflictError, fixedClock, memoryMediaStorage, NotFoundError, ValidationError } from '#modules/shared'

import { draftArticle } from '../domain/article.ts'
import { memoryArticleRepository } from './memory-repository.ts'
import { readArticles } from './read-articles.ts'
import { setArticleImage } from './set-image.ts'
import { writeArticles } from './write-articles.ts'

const ADESSO = new Date('2026-12-12T10:00:00Z')
const clock = fixedClock(ADESSO)
const TESTO = { title: 'Titolo', body: 'Testo' }

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])

const conBozza = () => {
  const bozza = draftArticle('a1', 'u1', TESTO, new Date('2026-12-01T00:00:00Z'))
  const { repository, rows } = memoryArticleRepository([bozza])
  const { storage, files } = memoryMediaStorage()
  return { repository, rows, storage, files }
}

describe('la scrittura degli articoli', () => {
  it("crea una bozza dell'autore, con l'istante dell'orologio", async () => {
    const { repository, rows } = memoryArticleRepository()

    const articolo = await writeArticles({ articles: repository, clock }).create('u1', TESTO)

    expect(rows.get(articolo.id)).toMatchObject({ authorId: 'u1', status: 'draft', createdAt: ADESSO })
  })

  it('modifica il testo e aggiorna la data', async () => {
    const { repository, rows } = conBozza()

    await writeArticles({ articles: repository, clock }).update('u1', 'a1', { title: 'Nuovo', body: 'Altro' })

    expect(rows.get('a1')).toMatchObject({ title: 'Nuovo', body: 'Altro', updatedAt: ADESSO })
  })

  it('pubblica una volta sola', async () => {
    const { repository, rows } = conBozza()
    const scrittura = writeArticles({ articles: repository, clock })

    await scrittura.publish('u1', 'a1')

    expect(rows.get('a1')).toMatchObject({ status: 'published', publishedAt: ADESSO })
    await expect(scrittura.publish('u1', 'a1')).rejects.toThrow(ConflictError)
  })

  it("tratta l'articolo di un altro autore come uno che non esiste", async () => {
    const { repository } = conBozza()

    await expect(writeArticles({ articles: repository, clock }).publish('u2', 'a1')).rejects.toThrow(NotFoundError)
  })
})

describe('la lettura degli articoli', () => {
  it('dà al pubblico solo i pubblicati', async () => {
    const { repository } = conBozza()
    const lettura = readArticles(repository)

    expect((await lettura.listPublished({ page: 1, perPage: 10 })).total).toBe(0)
    await expect(lettura.getPublished('a1')).rejects.toThrow(NotFoundError)
    expect(await lettura.listMine('u1')).toHaveLength(1)
  })
})

describe("l'immagine dell'articolo", () => {
  it('salva il file sotto una chiave nuova, con il tipo letto dai byte', async () => {
    const { repository, storage, files } = conBozza()

    const articolo = await setArticleImage({ articles: repository, media: storage, clock })('u1', 'a1', PNG)

    expect(articolo.imageKey).toMatch(/^articles\/a1\/.+\.png$/)
    expect(files.get(articolo.imageKey ?? '')?.contentType).toBe('image/png')
  })

  it('cancella il file di prima quando arriva quello nuovo', async () => {
    const { repository, storage, files } = conBozza()
    const imposta = setArticleImage({ articles: repository, media: storage, clock })

    const prima = await imposta('u1', 'a1', PNG)
    const dopo = await imposta('u1', 'a1', PNG)

    expect([...files.keys()]).toEqual([dopo.imageKey])
    expect(prima.imageKey).not.toBe(dopo.imageKey)
  })

  it('rifiuta un file che non è un JPEG, un PNG o un WebP', async () => {
    const { repository, storage, files } = conBozza()

    await expect(
      setArticleImage({ articles: repository, media: storage, clock })('u1', 'a1', new TextEncoder().encode('GIF89a')),
    ).rejects.toThrow(ValidationError)
    expect(files.size).toBe(0)
  })

  it("toglie il file appena scritto se l'articolo non si salva", async () => {
    const { repository, storage, files } = conBozza()
    const guasto = { ...repository, save: () => Promise.reject(new Error('database giù')) }

    await expect(setArticleImage({ articles: guasto, media: storage, clock })('u1', 'a1', PNG)).rejects.toThrow(
      'database giù',
    )
    expect(files.size).toBe(0)
  })
})
