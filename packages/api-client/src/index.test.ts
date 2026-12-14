import { describe, expect, it } from 'vitest'

import { createApp } from '@monorepo/api'

import { deps } from './app-deps.fixtures.ts'
import { createApiClient } from './index.ts'

// Il client parla con l'app in memoria: nessuna porta aperta, e la catena dallo schema alla query
// string resta verificata da un'esecuzione vera invece che dal solo compilatore.
const clientSu = (app: ReturnType<typeof createApp>) =>
  createApiClient('http://api.locale', {
    fetch: async (input: string | Request | URL, init?: RequestInit) =>
      app.request(input instanceof Request ? input : String(input), init),
  })

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])

describe('client tipizzato', () => {
  it('legge gli articoli pubblicati, ne conosce la forma e porta la query fino al repository', async () => {
    const chiamate: unknown[] = []
    const risposta = await clientSu(createApp(deps(chiamate))).articles.$get({ query: { page: '2', perPage: '5' } })

    // Lo status va controllato prima di leggere il corpo: il 422 di validazione lo scrive l'error
    // handler di apps/api/src/app.ts, e il tipo della risposta non lo vede.
    if (risposta.status !== 200) throw new Error('attesa una risposta 200')

    const pagina = await risposta.json()
    expect(pagina.items[0]?.title).toBe('Titolo')
    expect(pagina.items[0]?.imageUrl).toBeNull()
    expect(chiamate).toEqual([{ page: 2, perPage: 5 }])
  })

  it('lascia passare il 422 dello schema senza inventarsi un tipo', async () => {
    const risposta = await clientSu(createApp(deps([]))).articles.$get({ query: { page: '0' } })

    expect(risposta.status).toBe(422)
  })

  it("manda l'immagine come multipart, fino al repository", async () => {
    const chiamate: unknown[] = []
    const risposta = await clientSu(createApp(deps(chiamate))).me.articles[':id'].image.$put({
      param: { id: 'a1' },
      form: { image: new File([PNG], 'foto.png') },
    })

    if (risposta.status !== 200) throw new Error('attesa una risposta 200')

    expect((await risposta.json()).imageUrl).toMatch(/^https:\/\/media\.test\/articles\/a1\/.+\.png$/)
    expect(chiamate).toEqual([expect.stringMatching(/^articles\/a1\/.+\.png$/)])
  })
})
