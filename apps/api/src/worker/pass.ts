import { sql } from 'drizzle-orm'

import type { HandlerRegistry } from '@monorepo/domain-events'

import type { Database } from '../db/index.ts'
import { type DrainResult, drainOutbox } from './drain.ts'
import { DRAIN_OPTIONS, OUTBOX_BUDGET_MS } from './outbox-schedule.ts'

const OUTBOX_LOCK = 340_501

type Exclusive<T> = { ran: false } | ({ ran: true } & T)

export async function drainWithin(
  drain: () => Promise<DrainResult>,
  endsAt: number,
  now: () => number = Date.now,
): Promise<DrainResult> {
  const total: DrainResult = { processed: 0, failed: 0, skipped: 0 }
  while (now() < endsAt) {
    const batch = await drain()
    total.processed += batch.processed
    total.failed += batch.failed
    total.skipped += batch.skipped
    if (batch.processed + batch.skipped + batch.failed === 0) break
  }
  return total
}

// Lock di transazione e non di sessione: su Neon `DATABASE_URL` passa dal pooler in transaction
// mode, che fra due istruzioni può cambiare la connessione e con lei il lock di sessione.
export const exclusively = <T extends object>(
  db: Database,
  key: number,
  run: () => Promise<T>,
): Promise<Exclusive<T>> =>
  db.transaction(async (tx) => {
    const { rows } = await tx.execute<{ locked: boolean }>(sql`select pg_try_advisory_xact_lock(${key}) as locked`)
    if (!rows[0]?.locked) return { ran: false }
    return { ran: true, ...(await run()) }
  })

export const outboxPass = (db: Database, handlers: HandlerRegistry) => () =>
  exclusively(db, OUTBOX_LOCK, () =>
    drainWithin(() => drainOutbox(db, handlers, DRAIN_OPTIONS), Date.now() + OUTBOX_BUDGET_MS),
  )
