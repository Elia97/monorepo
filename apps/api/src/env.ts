import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

import type { MediaConfig } from '#modules/shared'

const postgresUrl = z.url({ protocol: /^postgres(ql)?$/ })

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  DATABASE_URL: postgresUrl,
  // Senza default: un segreto con un valore di ripiego è un segreto che tutti conoscono, e la
  // lunghezza minima è quella sotto cui Better Auth rifiuta comunque di firmare le sessioni.
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url().default('http://localhost:3000'),
  // Le origini da cui un browser può chiamare l'API, separate da virgola: il back office è una SPA su
  // un'altra origine, mentre il web chiama dal server e non passa di qui.
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5174')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
})

// DATABASE_URL_UNPOOLED è il nome che l'integrazione di Neon su Vercel dà alla connessione diretta, e
// quello sotto cui `officina migrate` passa l'indirizzo alle migrazioni della CI.
const databaseSchema = z
  .object({ DATABASE_URL: postgresUrl.optional(), DATABASE_URL_UNPOOLED: postgresUrl.optional() })
  .transform(({ DATABASE_URL, DATABASE_URL_UNPOOLED }, ctx) => {
    const url = DATABASE_URL_UNPOOLED ?? DATABASE_URL
    if (url) return { url }
    ctx.addIssue({ code: 'custom', message: 'serve DATABASE_URL, o DATABASE_URL_UNPOOLED' })
    return z.NEVER
  })

const storageSchema = z
  .object({
    // Assente su AWS, dove l'SDK ricava l'endpoint dalla regione.
    S3_ENDPOINT: z.url({ protocol: /^https?$/ }).optional(),
    S3_REGION: z.string().min(1).default('us-east-1'),
    S3_BUCKET: z.string().min(3),
    S3_ACCESS_KEY_ID: z.string().min(1),
    S3_SECRET_ACCESS_KEY: z.string().min(1),
    S3_PUBLIC_URL: z.url({ protocol: /^https?$/ }),
  })
  .transform((env) => ({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    publicUrl: env.S3_PUBLIC_URL,
  }))

const blobSchema = z
  .object({
    BLOB_READ_WRITE_TOKEN: z
      .string()
      .trim()
      .regex(/^vercel_blob_rw_[^_]+_.+$/),
  })
  .transform((env) => ({ provider: 'vercel-blob' as const, token: env.BLOB_READ_WRITE_TOKEN }))

const cronSchema = z.object({
  // Il nome è quello che Vercel cerca sul progetto: se c'è, manda il valore ai cron come
  // `Authorization: Bearer`.
  CRON_SECRET: z.string().min(16),
})

const seedSchema = z.object({ SEED_PASSWORD: z.string().min(12) }).transform((env) => ({ password: env.SEED_PASSWORD }))

export type Env = z.infer<typeof schema>

export type StorageEnv = z.infer<typeof storageSchema>

export class EnvError extends Error {
  readonly issues: readonly string[]

  constructor(issues: readonly string[]) {
    super(`configurazione d'ambiente non valida:\n${issues.map((issue) => `  - ${issue}`).join('\n')}`)
    this.issues = issues
    this.name = 'EnvError'
  }
}

function parseEnv<Schema extends z.ZodType>(target: Schema, source: NodeJS.ProcessEnv): z.infer<Schema> {
  const parsed = target.safeParse(source)
  if (parsed.success) return parsed.data
  throw new EnvError(parsed.error.issues.map((issue) => `${issue.path.join('.') || '(radice)'}: ${issue.message}`))
}

export const loadEnv = (source: NodeJS.ProcessEnv = process.env): Env => parseEnv(schema, source)

export const loadDatabaseEnv = (source: NodeJS.ProcessEnv = process.env) => parseEnv(databaseSchema, source)

export const loadStorageEnv = (source: NodeJS.ProcessEnv = process.env): StorageEnv => parseEnv(storageSchema, source)

export function loadMediaEnv(source: NodeJS.ProcessEnv = process.env): MediaConfig {
  const { BLOB_READ_WRITE_TOKEN: token = '' } = source
  return token.trim() ? parseEnv(blobSchema, source) : { provider: 's3', ...loadStorageEnv(source) }
}

export const loadCronEnv = (source: NodeJS.ProcessEnv = process.env) => parseEnv(cronSchema, source)

export function loadSeedEnv(source: NodeJS.ProcessEnv = process.env) {
  const { SEED_PASSWORD: password = '' } = source
  return password.trim() ? parseEnv(seedSchema, source) : undefined
}

// Il .env sta nella radice del monorepo, mentre chi legge le variabili gira da apps/api: il
// percorso è relativo a questo file. In CI non esiste e le variabili arrivano dall'ambiente.
export function loadDotEnv(): void {
  const file = fileURLToPath(new URL('../../../.env', import.meta.url))
  if (existsSync(file)) process.loadEnvFile(file)
}
