import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { type Connection, connect } from '../db/index.ts'
import { loadEnv } from '../env.ts'
import { exclusively } from './pass.ts'

const CHIAVE = 340_599

let connection: Connection

beforeAll(() => {
  connection = connect(loadEnv().DATABASE_URL)
})

afterAll(async () => {
  await connection.close()
})

describe('exclusively', () => {
  it('lascia uscire subito la seconda passata mentre la prima tiene il lock', async () => {
    let libera = () => {}
    const tenuto = new Promise<void>((resolve) => {
      libera = resolve
    })
    let entrata = () => {}
    const dentro = new Promise<void>((resolve) => {
      entrata = resolve
    })

    const prima = exclusively(connection.db, CHIAVE, async () => {
      entrata()
      await tenuto
      return { valore: 1 }
    })
    await dentro
    const seconda = await exclusively(connection.db, CHIAVE, async () => ({
      valore: 2,
    }))
    libera()

    expect(seconda).toEqual({ ran: false })
    expect(await prima).toEqual({ ran: true, valore: 1 })
  })

  it('rilascia il lock alla fine della passata, anche quando fallisce', async () => {
    await expect(
      exclusively(connection.db, CHIAVE, async () => {
        throw new Error('passata fallita')
      }),
    ).rejects.toThrow('passata fallita')

    expect(await exclusively(connection.db, CHIAVE, async () => ({ valore: 3 }))).toEqual({ ran: true, valore: 3 })
  })
})
