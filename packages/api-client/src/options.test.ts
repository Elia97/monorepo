import { describe, expect, it } from 'vitest'

import { createApiClient } from './index.ts'

describe('opzioni del client', () => {
  it('porta init fino al fetch, credenziali comprese', async () => {
    const ricevute: (RequestInit | undefined)[] = []
    const client = createApiClient('http://api.locale', {
      init: { credentials: 'include' },
      fetch: async (_input: string | Request | URL, init?: RequestInit) => {
        ricevute.push(init)
        return Response.json({ status: 'ok' })
      },
    })

    await client.health.$get()

    expect(ricevute).toMatchObject([{ credentials: 'include' }])
  })
})
