import { describe, expect, it, vi } from 'vitest'

import { cronRoutes } from './cron-routes.ts'

const SEGRETO = 's'.repeat(32)

const monta = (esito: { ran: boolean; [campo: string]: unknown } = { ran: true }) => {
  const outbox = vi.fn(async () => esito)
  return { app: cronRoutes({ secret: SEGRETO, outbox }), outbox }
}

const conSegreto = (segreto: string) => ({ headers: { Authorization: `Bearer ${segreto}` } })

describe('cronRoutes', () => {
  it.each([
    ['senza Authorization', {}],
    ['con un altro segreto', conSegreto('x'.repeat(32))],
  ])('risponde 401 %s e non fa partire la passata', async (_, init) => {
    const { app, outbox } = monta()

    const res = await app.request('/outbox', init)

    expect(res.status).toBe(401)
    expect(outbox).not.toHaveBeenCalled()
  })

  it("con il segreto fa la passata dell'outbox e ne restituisce il riepilogo", async () => {
    const { app } = monta({ ran: true, processed: 2, failed: 0, skipped: 1 })

    const res = await app.request('/outbox', conSegreto(SEGRETO))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ran: true, processed: 2, failed: 0, skipped: 1 })
  })

  it("restituisce com'è una passata saltata per il lock", async () => {
    const { app } = monta({ ran: false })

    expect(await (await app.request('/outbox', conSegreto(SEGRETO))).json()).toEqual({ ran: false })
  })
})
