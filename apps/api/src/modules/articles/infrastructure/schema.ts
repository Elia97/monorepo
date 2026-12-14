import { sql } from 'drizzle-orm'
import { check, index, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

import { ARTICLE_STATUSES } from '../domain/article.ts'

// author_id senza chiave esterna verso `user`: fra moduli diversi non ce ne sono
// (docs/ARCHITECTURE.md § Regole di confine).
export const articles = pgTable(
  'articles',
  {
    id: text().primaryKey(),
    authorId: text().notNull(),
    title: text().notNull(),
    body: text().notNull(),
    status: text({ enum: ARTICLE_STATUSES }).notNull(),
    imageKey: text(),
    createdAt: timestamp({ withTimezone: true }).notNull(),
    updatedAt: timestamp({ withTimezone: true }).notNull(),
    publishedAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    index('articles_author_idx').on(table.authorId, table.updatedAt),
    index('articles_published_idx').on(table.publishedAt).where(sql`${table.status} = 'published'`),
    check('articles_published_at_check', sql`(${table.status} = 'published') = (${table.publishedAt} is not null)`),
  ],
)
