import { sql } from 'drizzle-orm'
import { index, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

import { newId } from '#modules/shared'

// Non appartiene a nessun modulo: ogni scrittura di dominio ci pubblica dentro nella propria
// transazione, e il worker la svuota da fuori.
export const outbox = pgTable(
  'outbox',
  {
    id: text().primaryKey().$defaultFn(newId),
    eventType: text().notNull(),
    payload: jsonb().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp({ withTimezone: true }),
    attempts: integer().notNull().default(0),
    lastError: text(),
    retryAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    // Indice parziale: il worker cerca solo le righe non processate, e quelle già consegnate
    // sarebbero la parte che cresce senza limite in un indice normale.
    index('outbox_pending_idx').on(table.createdAt).where(sql`${table.processedAt} is null`),
  ],
)
