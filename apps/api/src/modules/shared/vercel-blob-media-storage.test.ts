import { describe, expect, it } from 'vitest'

import { mediaStorage } from './configured-media-storage.ts'
import { IMMUTABLE_MAX_AGE_SECONDS, memoryMediaStorage } from './media-storage.ts'
import { vercelBlobMediaStorage } from './vercel-blob-media-storage.ts'

const TOKEN = 'vercel_blob_rw_negozio1_segreto'

const PUBBLICO = 'https://negozio1.public.blob.vercel-storage.com'

function blobFinto() {
  const caricati: { pathname: string; body: Buffer; options: unknown }[] = []
  const cancellati: { pathnames: string[]; options: unknown }[] = []
  return {
    caricati,
    cancellati,
    client: {
      put: async (pathname: string, body: Buffer, options: unknown) => {
        caricati.push({ pathname, body, options })
      },
      del: async (pathnames: string[], options: unknown) => {
        cancellati.push({ pathnames, options })
      },
    },
  }
}

describe('lo storage su Vercel Blob', () => {
  it('carica i byte pubblici sotto la chiave, senza suffisso e con la cache lunga', async () => {
    const blob = blobFinto()
    const storage = vercelBlobMediaStorage({ token: TOKEN }, blob.client)
    const byte = new Uint8Array([0, 0xff, 0xd8, 0xff, 0])

    await storage.put('articles/a1/i1.jpg', byte.subarray(1, 4), 'image/jpeg')

    expect(blob.caricati).toEqual([
      {
        pathname: 'articles/a1/i1.jpg',
        body: Buffer.from([0xff, 0xd8, 0xff]),
        options: {
          access: 'public',
          addRandomSuffix: false,
          contentType: 'image/jpeg',
          cacheControlMaxAge: IMMUTABLE_MAX_AGE_SECONDS,
          token: TOKEN,
        },
      },
    ])
  })

  it('cancella le chiavi in una chiamata sola, e nessuna senza chiavi', async () => {
    const blob = blobFinto()
    const storage = vercelBlobMediaStorage({ token: TOKEN }, blob.client)

    await storage.remove([])
    await storage.remove(['a.jpg', 'b.webp'])

    expect(blob.cancellati).toEqual([{ pathnames: ['a.jpg', 'b.webp'], options: { token: TOKEN } }])
  })

  it("ricava l'URL pubblico dalla chiave e dallo store del token", () => {
    const storage = vercelBlobMediaStorage({ token: TOKEN }, blobFinto().client)

    expect(storage.publicUrl('articles/a1/i1.jpg')).toBe(`${PUBBLICO}/articles/a1/i1.jpg`)
  })
})

describe('lo storage dalla configurazione', () => {
  it('sceglie Vercel Blob dal token', () => {
    expect(mediaStorage({ provider: 'vercel-blob', token: TOKEN }).publicUrl('a.jpg')).toBe(`${PUBBLICO}/a.jpg`)
  })

  it("sceglie S3 dall'indirizzo pubblico del bucket, senza la barra finale", () => {
    const storage = mediaStorage({
      provider: 's3',
      endpoint: 'http://localhost:9000',
      region: 'us-east-1',
      bucket: 'monorepo-media',
      accessKeyId: 'monorepo',
      secretAccessKey: 'monorepo-sviluppo',
      publicUrl: 'http://localhost:9000/monorepo-media/',
    })

    expect(storage.publicUrl('a.jpg')).toBe('http://localhost:9000/monorepo-media/a.jpg')
  })
})

describe('lo storage in memoria dei test', () => {
  it('tiene i file scritti finché non si cancellano', async () => {
    const { storage, files } = memoryMediaStorage()

    await storage.put('a.jpg', new Uint8Array([1]), 'image/jpeg')
    expect(files.get('a.jpg')?.contentType).toBe('image/jpeg')
    expect(storage.publicUrl('a.jpg')).toBe('https://media.test/a.jpg')

    await storage.remove(['a.jpg'])
    expect(files.size).toBe(0)
  })
})
