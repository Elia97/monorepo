import { beforeAll, describe, expect, it } from 'vitest'

import { newId } from './id.ts'
import { ensurePublicBucket, type S3Config, s3MediaStorage } from './s3-media-storage.ts'

const richiesta = (name: string) => {
  const value = process.env[name]
  if (!value) throw new Error(`${name} manca: serve lo storage del compose`)
  return value
}

const { S3_REGION = 'us-east-1' } = process.env

const config: S3Config = {
  endpoint: richiesta('S3_ENDPOINT'),
  region: S3_REGION,
  bucket: richiesta('S3_BUCKET'),
  accessKeyId: richiesta('S3_ACCESS_KEY_ID'),
  secretAccessKey: richiesta('S3_SECRET_ACCESS_KEY'),
  publicUrl: richiesta('S3_PUBLIC_URL'),
}

const storage = s3MediaStorage(config)

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46])

beforeAll(async () => {
  await ensurePublicBucket(config)
})

describe('lo storage S3', () => {
  it('scrive un file che si legge dal suo URL pubblico, senza firma', async () => {
    const key = `test/${newId()}.jpg`
    await storage.put(key, JPEG, 'image/jpeg')

    const risposta = await fetch(storage.publicUrl(key))
    expect(risposta.status).toBe(200)
    expect(risposta.headers.get('content-type')).toBe('image/jpeg')
    expect(new Uint8Array(await risposta.arrayBuffer())).toEqual(JPEG)

    await storage.remove([key])
  })

  it('cancella, e cancellare di nuovo non fallisce', async () => {
    const key = `test/${newId()}.jpg`
    await storage.put(key, JPEG, 'image/jpeg')

    await storage.remove([key])
    expect((await fetch(storage.publicUrl(key))).status).toBe(404)
    await expect(storage.remove([key])).resolves.toBeUndefined()
  })

  it('preparare il bucket una seconda volta non fallisce', async () => {
    await expect(ensurePublicBucket(config)).resolves.toBeUndefined()
  })
})
