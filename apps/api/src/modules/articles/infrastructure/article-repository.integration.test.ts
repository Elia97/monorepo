import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, describe, expect, it } from 'vitest'

import { ConflictError, newId } from '#modules/shared'

import { draftArticle, publishArticle } from '../domain/article.ts'
import { articleRepository } from './article-repository.ts'
import { articles } from './schema.ts'

// La connessione se la costruisce il test: il modulo non conosce la radice dell'applicazione.
const { DATABASE_URL } = process.env
const pool = new Pool({ connectionString: DATABASE_URL })
const db = drizzle(pool, { casing: 'snake_case' })

// Un autore per esecuzione: i file di test girano in parallelo sullo stesso database, e ognuno
// cancella soltanto le righe che ha scritto.
const AUTORE = `autore-${newId()}`
const annunciati: string[] = []
const repository = articleRepository(db, async (_writer, article) => {
  annunciati.push(article.id)
})

afterAll(async () => {
  await db.delete(articles).where(eq(articles.authorId, AUTORE))
  await pool.end()
})

const bozza = (title: string) =>
  draftArticle(newId(), AUTORE, { title, body: 'Testo' }, new Date('2026-12-12T10:00:00Z'))

// Nel 2100 perché gli articoli del seed e degli altri test non li spingano oltre la prima pagina.
const nel2100 = (giorno: number) => new Date(Date.UTC(2100, 0, giorno))

describe('il repository degli articoli', () => {
  it('ritrova una bozza solo per il suo autore, e non fra i pubblicati', async () => {
    const articolo = bozza('Bozza')
    await repository.create(articolo)

    expect(await repository.findByAuthor(articolo.id, AUTORE)).toEqual(articolo)
    expect(await repository.findByAuthor(articolo.id, 'un-altro')).toBeNull()
    expect(await repository.findPublished(articolo.id)).toBeNull()
  })

  it('salva testo e immagine', async () => {
    const articolo = bozza('Prima')
    await repository.create(articolo)

    await repository.save({ ...articolo, title: 'Dopo', imageKey: 'articles/x/i.png' })

    expect(await repository.findByAuthor(articolo.id, AUTORE)).toMatchObject({
      title: 'Dopo',
      imageKey: 'articles/x/i.png',
    })
  })
})

describe('la pubblicazione degli articoli', () => {
  it('pubblica e annuncia una volta sola', async () => {
    const articolo = bozza('Da pubblicare')
    await repository.create(articolo)
    const pubblicato = publishArticle(articolo, nel2100(1))

    await repository.publish(pubblicato)

    expect(await repository.findPublished(articolo.id)).toMatchObject({ status: 'published' })
    await expect(repository.publish(pubblicato)).rejects.toThrow(ConflictError)
    expect(annunciati.filter((id) => id === articolo.id)).toHaveLength(1)
  })

  it("lascia la bozza com'era se l'annuncio fallisce", async () => {
    const articolo = bozza('Annuncio rotto')
    await repository.create(articolo)
    const rotto = articleRepository(db, () => Promise.reject(new Error('outbox giù')))

    await expect(rotto.publish(publishArticle(articolo, nel2100(1)))).rejects.toThrow('outbox giù')

    expect(await repository.findByAuthor(articolo.id, AUTORE)).toMatchObject({ status: 'draft', publishedAt: null })
  })

  it('elenca i pubblicati dal più recente', async () => {
    const [vecchio, nuovo] = [bozza('Vecchio'), bozza('Nuovo')]
    await repository.create(vecchio)
    await repository.create(nuovo)
    await repository.publish(publishArticle(vecchio, nel2100(2)))
    await repository.publish(publishArticle(nuovo, nel2100(3)))

    const pagina = await repository.listPublished({ page: 1, perPage: 50 })

    const ids = pagina.items.map((item) => item.id)
    expect(ids.indexOf(vecchio.id)).toBeGreaterThan(ids.indexOf(nuovo.id))
    expect(ids.indexOf(nuovo.id)).toBeGreaterThanOrEqual(0)
    expect(pagina.total).toBeGreaterThanOrEqual(2)
  })
})
