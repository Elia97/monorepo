import { eq, inArray, sql } from 'drizzle-orm'
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { Pool, type PoolClient } from 'pg'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import type { HandlerRegistry } from '@monorepo/domain-events'

import { outbox } from '../db/schema.ts'
import { loadEnv } from '../env.ts'
import { drainOutbox } from './drain.ts'
import { drainWithin } from './pass.ts'

const OPTIONS = { batchSize: 10, maxAttempts: 3, retryAfterMs: 60_000 }
const IDS = ['drain-1', 'drain-2', 'drain-3'] as const

const pool = new Pool({ connectionString: loadEnv().DATABASE_URL })
let client: PoolClient
let db: NodePgDatabase

beforeAll(async () => {
  client = await pool.connect()
  db = drizzle(client, { casing: 'snake_case' })
  await db.execute(sql`create temporary table outbox (like public.outbox including all)`)
})

afterEach(async () => {
  await db.delete(outbox).where(inArray(outbox.id, [...IDS]))
})

afterAll(async () => {
  client.release()
  await pool.end()
})

const inserisci = (id: string, eventType: string, attempts = 0, createdAt = new Date()): Promise<unknown> =>
  db.insert(outbox).values({
    id,
    eventType,
    payload: pubblicato(id),
    attempts,
    createdAt,
  })

const pubblicato = (id: string) => ({
  articleId: id,
  authorId: 'autore',
  publishedAt: '2026-12-12T10:00:00.000Z',
})

const riga = async (id: string) => (await db.select().from(outbox).where(eq(outbox.id, id)))[0]

const conHandler = (visti: string[]): HandlerRegistry => ({
  ArticlePublished: [
    async (payload) => {
      visti.push(payload.articleId)
    },
  ],
})

const cheFallisce = (): HandlerRegistry => ({
  ArticlePublished: [
    async () => {
      throw new Error('handler rotto')
    },
  ],
})

describe("svuotamento dell'outbox", () => {
  it("consegna all'handler e marca la riga come processata", async () => {
    await inserisci(IDS[0], 'ArticlePublished')
    const visti: string[] = []

    await drainOutbox(db, conHandler(visti), OPTIONS)

    expect(visti.filter((visto) => visto === IDS[0])).toHaveLength(1)
    expect((await riga(IDS[0]))?.processedAt).not.toBeNull()
  })

  it('marca processato anche un evento che nessuno ascolta', async () => {
    await inserisci(IDS[0], 'ArticlePublished')

    await drainOutbox(db, {}, OPTIONS)

    expect((await riga(IDS[0]))?.processedAt).not.toBeNull()
  })
})

describe("i tentativi dell'outbox", () => {
  it("conta il tentativo e registra l'errore quando l'handler lancia", async () => {
    await inserisci(IDS[0], 'ArticlePublished')

    await drainOutbox(db, cheFallisce(), OPTIONS)

    const dopo = await riga(IDS[0])
    expect(dopo?.attempts).toBe(1)
    expect(dopo?.lastError).toContain('handler rotto')
    expect(dopo?.processedAt).toBeNull()
  })

  it('non riprende una riga fallita prima del suo intervallo, e la riprende dopo', async () => {
    await inserisci(IDS[0], 'ArticlePublished')
    const visti: string[] = []

    await drainOutbox(db, cheFallisce(), OPTIONS)
    await drainOutbox(db, conHandler(visti), OPTIONS)
    expect(visti).not.toContain(IDS[0])

    await db.update(outbox).set({ retryAt: sql`now() - interval '1 second'` }).where(eq(outbox.id, IDS[0]))
    await drainOutbox(db, conHandler(visti), OPTIONS)
    expect(visti).toContain(IDS[0])
  })
})

describe("l'outbox con un evento che fallisce sempre", () => {
  it('consegna nella stessa passata l’evento dietro uno che fallisce sempre', async () => {
    await inserisci(IDS[0], 'ArticlePublished', 0, new Date('2026-01-01T00:00:00Z'))
    await inserisci(IDS[1], 'ArticlePublished', 0, new Date('2026-01-01T00:00:01Z'))
    const visti: string[] = []
    const handlers: HandlerRegistry = {
      ArticlePublished: [
        async (payload) => {
          if (payload.articleId === IDS[0]) throw new Error('servizio esterno giù')
          visti.push(payload.articleId)
        },
      ],
    }

    const esito = await drainWithin(
      () => drainOutbox(db, handlers, { ...OPTIONS, batchSize: 1 }),
      Number.POSITIVE_INFINITY,
    )

    expect(esito).toEqual({ processed: 1, failed: 1, skipped: 0 })
    expect(visti).toEqual([IDS[1]])
    expect((await riga(IDS[0]))?.attempts).toBe(1)
  })

  it('non riprende una riga che ha esaurito i tentativi', async () => {
    await inserisci(IDS[0], 'ArticlePublished', OPTIONS.maxAttempts)
    const visti: string[] = []

    await drainOutbox(db, conHandler(visti), OPTIONS)

    expect(visti).not.toContain(IDS[0])
    expect((await riga(IDS[0]))?.attempts).toBe(OPTIONS.maxAttempts)
  })

  it('stampa la riga che fallisce all’ultimo tentativo, non le altre', async () => {
    await inserisci(IDS[0], 'ArticlePublished', OPTIONS.maxAttempts - 2)
    await inserisci(IDS[1], 'ArticlePublished', OPTIONS.maxAttempts - 1)
    const stampa = vi.spyOn(console, 'error').mockImplementation(() => {})

    await drainOutbox(db, cheFallisce(), OPTIONS)

    const stampate = stampa.mock.calls.map((chiamata) => chiamata.join(' '))
    stampa.mockRestore()
    expect(stampate.filter((testo) => testo.includes(IDS[1]))).toEqual([
      expect.stringContaining(`[outbox] ArticlePublished ${IDS[1]} fermo dopo ${OPTIONS.maxAttempts} tentativi`),
    ])
    expect(stampate.some((testo) => testo.includes(IDS[0]))).toBe(false)
  })

  it('fallisce su un tipo che il registro non conosce', async () => {
    await inserisci(IDS[0], 'ArticoloPubblicato')

    await drainOutbox(db, {}, OPTIONS)

    expect((await riga(IDS[0]))?.lastError).toContain('evento sconosciuto')
  })
})
