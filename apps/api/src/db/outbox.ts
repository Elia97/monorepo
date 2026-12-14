import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'

import type { DomainEvent, DomainEventType } from '@monorepo/domain-events'

import { outbox } from './schema.ts'

// PgDatabase è l'antenato comune della connessione e della transazione: chiedere quello, e non
// NodePgDatabase, è ciò che permette di pubblicare da dentro una transazione già aperta.
export async function publishEvent<
  Q extends PgQueryResultHKT,
  S extends Record<string, unknown>,
  T extends DomainEventType,
>(writer: PgDatabase<Q, S>, event: DomainEvent<T>): Promise<string> {
  const [riga] = await writer
    .insert(outbox)
    .values({ eventType: event.type, payload: event.payload })
    .returning({ id: outbox.id })
  if (!riga) throw new Error('outbox: insert senza riga restituita')
  return riga.id
}
