import { del, put } from '@vercel/blob'

import { IMMUTABLE_MAX_AGE_SECONDS, type MediaStorage } from './media-storage.ts'

export interface VercelBlobConfig {
  token: string
}

interface BlobClient {
  put(pathname: string, body: Buffer, options: Parameters<typeof put>[2]): Promise<unknown>
  del(pathnames: string[], options: { token: string }): Promise<void>
}

const defaultClient: BlobClient = { put, del }

// Lo store id, host degli URL pubblici, è il quarto segmento del token: come in
// `parseStoreIdFromReadWriteToken` di @vercel/blob.
const storeIdOf = (token: string) => token.split('_')[3]

export function vercelBlobMediaStorage({ token }: VercelBlobConfig, blob: BlobClient = defaultClient): MediaStorage {
  const base = `https://${storeIdOf(token)}.public.blob.vercel-storage.com`
  return {
    async put(key, bytes, contentType) {
      await blob.put(key, Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength), {
        access: 'public',
        addRandomSuffix: false,
        contentType,
        cacheControlMaxAge: IMMUTABLE_MAX_AGE_SECONDS,
        token,
      })
    },
    async remove(keys) {
      if (keys.length > 0) await blob.del([...keys], { token })
    },
    publicUrl: (key) => `${base}/${key}`,
  }
}
