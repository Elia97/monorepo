import { getTableConfig } from 'drizzle-orm/pg-core'
import { describe, expect, it } from 'vitest'

import { outbox } from './schema.ts'

describe('tabella outbox', () => {
  it('porta gli otto campi che il worker legge e aggiorna', () => {
    expect(
      getTableConfig(outbox)
        .columns.map((c) => c.name)
        .sort(),
    ).toEqual(['attempts', 'createdAt', 'eventType', 'id', 'lastError', 'payload', 'processedAt', 'retryAt'])
  })

  // Parziale e non totale: le righe già consegnate sono la parte che cresce senza limite, e in un
  // indice normale peserebbero su ogni lettura del worker senza essere mai cercate.
  it('indicizza solo le righe non ancora processate', () => {
    const [indice] = getTableConfig(outbox).indexes
    expect(indice?.config.name).toBe('outbox_pending_idx')
    expect(indice?.config.where).toBeDefined()
  })
})
