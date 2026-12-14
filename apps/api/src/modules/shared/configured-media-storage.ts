import type { MediaStorage } from './media-storage.ts'
import { type S3Config, s3MediaStorage } from './s3-media-storage.ts'
import { type VercelBlobConfig, vercelBlobMediaStorage } from './vercel-blob-media-storage.ts'

export type MediaConfig = ({ provider: 'vercel-blob' } & VercelBlobConfig) | ({ provider: 's3' } & S3Config)

export const mediaStorage = (config: MediaConfig): MediaStorage =>
  config.provider === 'vercel-blob' ? vercelBlobMediaStorage(config) : s3MediaStorage(config)
