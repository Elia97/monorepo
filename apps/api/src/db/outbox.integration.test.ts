import { inArray } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { loadEnv } from '../env.ts'
import { type Connection, connect } from './index.ts'
import { publishEvent } from './outbox.ts'
import { outbox } from './schema.ts'

let connection: Connection

beforeAll(async () => {
  connection = connect(loadEnv().DATABASE_URL)
  try {
    await connection.db.select().from(outbox).limit(1)
  } catch (error) {
    throw new Error(
      `database non raggiungibile: avvia i servizi con "docker compose up -d" e applica le migrazioni con "pnpm run db:migrate".\n${String(error)}`,
    )
  }
})

// Per id e non per tipo: i file di test girano in parallelo sullo stesso database, e cancellare
// per event_type porterebbe via le righe di un altro test insieme alle proprie.
const scritti: string[] = []

afterEach(async () => {
  if (scritti.length) await connection.db.delete(outbox).where(inArray(outbox.id, scritti))
  scritti.length = 0
})

afterAll(async () => {
  await connection.close()
})

const evento = {
  type: 'ArticlePublished',
  payload: { articleId: 'art-test', authorId: 'autore', publishedAt: '2026-12-12T10:00:00.000Z' },
} as const

const righeScritte = () =>
  scritti.length ? connection.db.select().from(outbox).where(inArray(outbox.id, scritti)) : Promise.resolve([])

describe("pubblicazione nell'outbox", () => {
  it("scrive l'evento quando la transazione va a buon fine", async () => {
    await connection.db.transaction(async (tx) => {
      scritti.push(await publishEvent(tx, evento))
    })

    const righe = await righeScritte()
    expect(righe).toHaveLength(1)
    expect(righe[0]?.payload).toEqual(evento.payload)
    expect(righe[0]?.processedAt).toBeNull()
    expect(righe[0]?.attempts).toBe(0)
  })

  it('non lascia niente se la transazione fallisce dopo la pubblicazione', async () => {
    await expect(
      connection.db.transaction(async (tx) => {
        scritti.push(await publishEvent(tx, evento))
        throw new Error('la scrittura di dominio è fallita')
      }),
    ).rejects.toThrow('la scrittura di dominio è fallita')

    expect(await righeScritte()).toHaveLength(0)
  })
})
