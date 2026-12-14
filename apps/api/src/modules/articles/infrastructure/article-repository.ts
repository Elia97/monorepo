import { and, count, desc, eq } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'

import { ConflictError } from '#modules/shared'

import type { ArticleRepository } from '../application/ports.ts'
import type { PublishedArticle } from '../domain/article.ts'
import { articles } from './schema.ts'

export type AnyDatabase = PgDatabase<PgQueryResultHKT, Record<string, unknown>>

export type AnnouncePublication = (writer: AnyDatabase, article: PublishedArticle) => Promise<void>

const isPublished = eq(articles.status, 'published')

// La pubblicazione scrive l'articolo e chiede l'annuncio nella stessa transazione: o si salvano
// entrambi o nessuno, e il filtro sulla bozza fa vincere una sola di due pubblicazioni concorrenti.
export function articleRepository(db: AnyDatabase, announce: AnnouncePublication): ArticleRepository {
  return {
    async listPublished({ page, perPage }) {
      const [items, [total]] = await Promise.all([
        db
          .select()
          .from(articles)
          .where(isPublished)
          .orderBy(desc(articles.publishedAt), desc(articles.id))
          .limit(perPage)
          .offset((page - 1) * perPage),
        db.select({ value: count() }).from(articles).where(isPublished),
      ])
      return { items, total: total?.value ?? 0, page, perPage }
    },
    async findPublished(id) {
      const [row] = await db
        .select()
        .from(articles)
        .where(and(eq(articles.id, id), isPublished))
      return row ?? null
    },
    listByAuthor: (authorId) =>
      db.select().from(articles).where(eq(articles.authorId, authorId)).orderBy(desc(articles.updatedAt)),
    async findByAuthor(id, authorId) {
      const [row] = await db
        .select()
        .from(articles)
        .where(and(eq(articles.id, id), eq(articles.authorId, authorId)))
      return row ?? null
    },
    async create(article) {
      await db.insert(articles).values(article)
    },
    async save({ id, title, body, imageKey, updatedAt }) {
      await db.update(articles).set({ title, body, imageKey, updatedAt }).where(eq(articles.id, id))
    },
    publish: (article) =>
      db.transaction(async (tx) => {
        const updated = await tx
          .update(articles)
          .set({ status: 'published', publishedAt: article.publishedAt, updatedAt: article.updatedAt })
          .where(and(eq(articles.id, article.id), eq(articles.status, 'draft')))
          .returning({ id: articles.id })
        if (updated.length === 0) throw new ConflictError(`l'articolo ${article.id} è già pubblicato`)
        await announce(tx, article)
      }),
  }
}
