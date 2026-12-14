export const IMMUTABLE_MAX_AGE_SECONDS = 31_536_000

export interface MediaStorage {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>
  remove(keys: readonly string[]): Promise<void>
  publicUrl(key: string): string
}

export function memoryMediaStorage(baseUrl = 'https://media.test') {
  const files = new Map<string, { bytes: Uint8Array; contentType: string }>()
  const storage: MediaStorage = {
    async put(key, bytes, contentType) {
      files.set(key, { bytes, contentType })
    },
    async remove(keys) {
      for (const key of keys) files.delete(key)
    },
    publicUrl: (key) => `${baseUrl}/${key}`,
  }
  return { storage, files }
}
