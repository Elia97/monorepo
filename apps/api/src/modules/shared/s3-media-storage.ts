import {
  CreateBucketCommand,
  DeleteObjectCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3'

import { IMMUTABLE_MAX_AGE_SECONDS, type MediaStorage } from './media-storage.ts'

export interface S3Config {
  endpoint: string | undefined
  region: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  publicUrl: string
}

const clientOf = (config: S3Config) =>
  new S3Client({
    ...(config.endpoint && { endpoint: config.endpoint }),
    region: config.region,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    // Dalla 3.729.0 l'SDK manda un CRC32 su ogni richiesta che lo ammette, e più di uno storage S3 lo rifiuta.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })

export function s3MediaStorage(config: S3Config): MediaStorage {
  const client = clientOf(config)
  const base = config.publicUrl.replace(/\/+$/, '')
  return {
    async put(key, bytes, contentType) {
      await client.send(
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: key,
          Body: bytes,
          ContentType: contentType,
          CacheControl: `public, max-age=${IMMUTABLE_MAX_AGE_SECONDS}, immutable`,
        }),
      )
    },
    // DeleteObjects richiede un checksum obbligatorio, quindi un DeleteObject per chiave.
    async remove(keys) {
      await Promise.all(keys.map((key) => client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }))))
    },
    publicUrl: (key) => `${base}/${key}`,
  }
}

const ALREADY_THERE = new Set(['BucketAlreadyOwnedByYou', 'BucketAlreadyExists'])

export async function ensurePublicBucket(config: S3Config): Promise<void> {
  const client = clientOf(config)
  try {
    await client.send(new CreateBucketCommand({ Bucket: config.bucket }))
  } catch (error) {
    if (!(error instanceof S3ServiceException && ALREADY_THERE.has(error.name))) throw error
  }
  await client.send(
    new PutBucketPolicyCommand({
      Bucket: config.bucket,
      Policy: JSON.stringify({
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: { AWS: ['*'] },
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${config.bucket}/*`],
          },
        ],
      }),
    }),
  )
}
