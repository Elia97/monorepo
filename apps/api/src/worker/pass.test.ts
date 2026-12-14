import { describe, expect, it, vi } from 'vitest'

import type { DrainResult } from './drain.ts'
import { drainWithin } from './pass.ts'

const lotto = (processed: number, failed = 0, skipped = 0): DrainResult => ({
  processed,
  failed,
  skipped,
})

const inSequenza = (...lotti: DrainResult[]) => {
  const drain = vi.fn<() => Promise<DrainResult>>()
  for (const l of lotti) drain.mockResolvedValueOnce(l)
  return drain
}

describe('drainWithin', () => {
  it('ripete i lotti finché trova righe e somma gli esiti', async () => {
    const drain = inSequenza(lotto(20), lotto(3, 0, 2), lotto(0))

    expect(await drainWithin(drain, Number.POSITIVE_INFINITY)).toEqual(lotto(23, 0, 2))
    expect(drain).toHaveBeenCalledTimes(3)
  })

  it('continua dopo un lotto di soli fallimenti e si ferma sul lotto vuoto', async () => {
    const drain = inSequenza(lotto(0, 20), lotto(20), lotto(0))

    expect(await drainWithin(drain, Number.POSITIVE_INFINITY)).toEqual(lotto(20, 20))
    expect(drain).toHaveBeenCalledTimes(3)
  })

  it('non comincia un lotto dopo la scadenza', async () => {
    const drain = inSequenza(lotto(20), lotto(20), lotto(20))
    const istanti = [0, 10, 100]
    const now = () => istanti.shift() ?? 1_000

    expect(await drainWithin(drain, 50, now)).toEqual(lotto(40))
    expect(drain).toHaveBeenCalledTimes(2)
  })

  it('a budget già scaduto non tocca la coda', async () => {
    const drain = inSequenza(lotto(20))

    expect(await drainWithin(drain, 0, () => 1)).toEqual(lotto(0))
    expect(drain).not.toHaveBeenCalled()
  })
})
