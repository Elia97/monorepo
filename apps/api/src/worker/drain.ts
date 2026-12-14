import { and, asc, eq, isNull, lt, lte, or, sql } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'

import { type DomainEventType, type HandlerRegistry, isDomainEventType } from '@monorepo/domain-events'

import { outbox } from '../db/schema.ts'

export interface DrainOptions {
  batchSize: number
  maxAttempts: number
  retryAfterMs: number
}

export interface DrainResult {
  processed: number
  failed: number
  skipped: number
}

type AnyDatabase = PgDatabase<PgQueryResultHKT, Record<string, unknown>>

type Row = {
  id: string
  eventType: string
  payload: unknown
  attempts: number
}

// skipLocked è ciò che rende il worker replicabile: due processi che leggono insieme prendono
// righe diverse invece di consegnare lo stesso evento due volte.
const claim = (db: AnyDatabase, options: DrainOptions) =>
  db
    .select({
      id: outbox.id,
      eventType: outbox.eventType,
      payload: outbox.payload,
      attempts: outbox.attempts,
    })
    .from(outbox)
    .where(
      and(
        isNull(outbox.processedAt),
        lt(outbox.attempts, options.maxAttempts),
        or(isNull(outbox.retryAt), lte(outbox.retryAt, sql`now()`)),
      ),
    )
    .orderBy(asc(outbox.createdAt))
    .limit(options.batchSize)
    .for('update', { skipLocked: true })

const markProcessed = (db: AnyDatabase, id: string) =>
  db.update(outbox).set({ processedAt: new Date(), lastError: null }).where(eq(outbox.id, id))

const markFailed = (db: AnyDatabase, id: string, error: unknown, retryAfterMs: number) =>
  db
    .update(outbox)
    .set({
      attempts: sql`${outbox.attempts} + 1`,
      lastError: String(error).slice(0, 2000),
      retryAt: sql`now() + ${retryAfterMs} * interval '1 millisecond'`,
    })
    .where(eq(outbox.id, id))

const handlersOf = (handlers: HandlerRegistry, eventType: DomainEventType) =>
  (handlers[eventType] ?? []) as readonly ((payload: unknown) => Promise<void>)[]

async function deliver(row: Row, handlers: HandlerRegistry): Promise<'processed' | 'skipped'> {
  if (!isDomainEventType(row.eventType)) throw new Error(`evento sconosciuto: ${row.eventType}`)
  const registered = handlersOf(handlers, row.eventType)
  for (const handler of registered) await handler(row.payload)
  return registered.length > 0 ? 'processed' : 'skipped'
}

// Una passata sola, in una transazione: le righe restano bloccate finché non sono marcate, e un
// worker che muore a metà le lascia disponibili al successivo invece che a nessuno.
export async function drainOutbox(
  db: AnyDatabase,
  handlers: HandlerRegistry,
  options: DrainOptions,
): Promise<DrainResult> {
  const result: DrainResult = { processed: 0, failed: 0, skipped: 0 }

  await db.transaction(async (tx) => {
    for (const row of await claim(tx, options)) {
      try {
        const esito = await deliver(row, handlers)
        await markProcessed(tx, row.id)
        result[esito] += 1
      } catch (error) {
        await markFailed(tx, row.id, error, options.retryAfterMs)
        result.failed += 1
        if (row.attempts + 1 >= options.maxAttempts)
          console.error('[outbox]', `${row.eventType} ${row.id} fermo dopo ${options.maxAttempts} tentativi`, error)
      }
    }
  })

  return result
}
