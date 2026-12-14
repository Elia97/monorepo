import { describe, expect, it } from 'vitest'

import {
  EnvError,
  loadCronEnv,
  loadDatabaseEnv,
  loadDotEnv,
  loadEnv,
  loadMediaEnv,
  loadSeedEnv,
  loadStorageEnv,
} from './env.ts'

const MINIMO = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/db',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
}

describe('loadEnv', () => {
  it('applica i default alle variabili che ne hanno uno', () => {
    expect(loadEnv(MINIMO)).toEqual({
      ...MINIMO,
      NODE_ENV: 'development',
      PORT: 3000,
      BETTER_AUTH_URL: 'http://localhost:3000',
      CORS_ORIGINS: ['http://localhost:5174'],
    })
  })

  it('spezza CORS_ORIGINS sulla virgola e toglie gli spazi attorno', () => {
    expect(loadEnv({ ...MINIMO, CORS_ORIGINS: 'https://a.example, https://b.example' }).CORS_ORIGINS).toEqual([
      'https://a.example',
      'https://b.example',
    ])
  })

  it('converte PORT da stringa a numero', () => {
    expect(loadEnv({ ...MINIMO, PORT: '8080' }).PORT).toBe(8080)
  })

  it.each([
    ['PORT non numerica', { PORT: 'ottomila' }],
    ['PORT fuori intervallo', { PORT: '70000' }],
    ['NODE_ENV sconosciuto', { NODE_ENV: 'staging' }],
    ['DATABASE_URL con un altro protocollo', { DATABASE_URL: 'mysql://u@h/d' }],
    ['DATABASE_URL che non è un URL', { DATABASE_URL: 'localhost:5432' }],
    ['un segreto troppo corto', { BETTER_AUTH_SECRET: 'corto' }],
  ])('rifiuta %s', (_caso, source) => {
    expect(() => loadEnv({ ...MINIMO, ...source })).toThrow(EnvError)
  })

  it('nomina la variabile che manca o è sbagliata', () => {
    expect(() => loadEnv({ DATABASE_URL: MINIMO.DATABASE_URL })).toThrow(/BETTER_AUTH_SECRET/)
    expect(() => loadEnv({ ...MINIMO, PORT: 'ottomila' })).toThrow(/PORT/)
  })
})

describe('loadDatabaseEnv', () => {
  const DIRETTA = 'postgres://u:p@diretta.example:5432/db'

  it('preferisce la connessione diretta, e senza usa DATABASE_URL', () => {
    expect(loadDatabaseEnv({ ...MINIMO, DATABASE_URL_UNPOOLED: DIRETTA })).toEqual({ url: DIRETTA })
    expect(loadDatabaseEnv({ DATABASE_URL: MINIMO.DATABASE_URL })).toEqual({ url: MINIMO.DATABASE_URL })
  })

  it('non chiede le altre variabili, ma almeno un indirizzo sì', () => {
    expect(loadDatabaseEnv({ DATABASE_URL_UNPOOLED: DIRETTA })).toEqual({ url: DIRETTA })
    expect(() => loadDatabaseEnv({})).toThrow(EnvError)
  })
})

const STORAGE = {
  S3_BUCKET: 'monorepo-media',
  S3_ACCESS_KEY_ID: 'chiave',
  S3_SECRET_ACCESS_KEY: 'segreto',
  S3_PUBLIC_URL: 'http://localhost:9000/monorepo-media',
}

describe('loadStorageEnv', () => {
  it("lascia l'endpoint assente e dà la regione di default", () => {
    expect(loadStorageEnv(STORAGE)).toEqual({
      endpoint: undefined,
      region: 'us-east-1',
      bucket: 'monorepo-media',
      accessKeyId: 'chiave',
      secretAccessKey: 'segreto',
      publicUrl: 'http://localhost:9000/monorepo-media',
    })
  })

  it.each([
    ['un endpoint che non è un URL', { S3_ENDPOINT: 'localhost:9000' }],
    ['un bucket troppo corto', { S3_BUCKET: 'm' }],
  ])('rifiuta %s', (_caso, source) => {
    expect(() => loadStorageEnv({ ...STORAGE, ...source })).toThrow(EnvError)
  })
})

describe('loadMediaEnv', () => {
  const TOKEN = 'vercel_blob_rw_negozio1_segreto'

  it("sceglie Vercel Blob quando c'è il token, senza chiedere le variabili S3", () => {
    expect(loadMediaEnv({ BLOB_READ_WRITE_TOKEN: ` ${TOKEN} ` })).toEqual({ provider: 'vercel-blob', token: TOKEN })
  })

  it('sceglie S3 quando il token manca o è vuoto', () => {
    expect(loadMediaEnv({ ...STORAGE, BLOB_READ_WRITE_TOKEN: ' ' })).toMatchObject({ provider: 's3' })
  })

  it('rifiuta un token che non porta lo store', () => {
    expect(() => loadMediaEnv({ BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_segreto' })).toThrow(/BLOB_READ_WRITE_TOKEN/)
  })
})

describe('loadCronEnv', () => {
  it('legge il segreto dei cron, e rifiuta uno troppo corto', () => {
    expect(loadCronEnv({ CRON_SECRET: 'c'.repeat(32) })).toEqual({ CRON_SECRET: 'c'.repeat(32) })
    expect(() => loadCronEnv({ CRON_SECRET: 'corto' })).toThrow(/CRON_SECRET/)
  })
})

describe('loadSeedEnv', () => {
  it('senza password non dà niente, e rifiuta una troppo corta', () => {
    expect(loadSeedEnv({ SEED_PASSWORD: ' ' })).toBeUndefined()
    expect(loadSeedEnv({ SEED_PASSWORD: 'dodici-carat' })).toEqual({ password: 'dodici-carat' })
    expect(() => loadSeedEnv({ SEED_PASSWORD: 'corta' })).toThrow(EnvError)
  })
})

describe('loadDotEnv', () => {
  it("non lancia quando il file non esiste e non sovrascrive ciò che già c'è", () => {
    const { DATABASE_URL: prima } = process.env
    expect(() => loadDotEnv()).not.toThrow()
    const { DATABASE_URL: dopo } = process.env
    expect(dopo).toBe(prima)
  })
})
