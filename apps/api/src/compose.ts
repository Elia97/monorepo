import type { PoolConfig } from 'pg'

import { articleRepository } from '#modules/articles'
import { createAuth } from '#modules/identity'
import { mediaStorage, systemClock } from '#modules/shared'

import { createApp } from './app.ts'
import { announcePublication } from './authors/publication.ts'
import { connect } from './db/index.ts'
import { loadEnv, loadMediaEnv } from './env.ts'

export function composeApi(pool: Pick<PoolConfig, 'max'> = {}) {
  const env = loadEnv()
  const { db, close } = connect(env.DATABASE_URL, pool)
  const app = createApp({
    auth: createAuth(db, {
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
      trustedOrigins: env.CORS_ORIGINS,
    }),
    corsOrigins: env.CORS_ORIGINS,
    articles: articleRepository(db, announcePublication),
    media: mediaStorage(loadMediaEnv()),
    clock: systemClock,
  })
  return { app, db, port: env.PORT, close }
}
