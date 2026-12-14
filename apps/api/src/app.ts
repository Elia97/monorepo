import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { HTTPException } from 'hono/http-exception'
import type { ContentfulStatusCode } from 'hono/utils/http-status'

import { type ArticleRepository, articleRoutes } from '#modules/articles'
import { meRoutes, readSession, type SessionEnv, type SessionReader } from '#modules/identity'
import { type Clock, DomainError, type DomainErrorCode, type MediaStorage, ValidationError } from '#modules/shared'

import { authorArticleRoutes } from './authors/article-routes.ts'

// Record e non una mappa parziale: un codice di dominio nuovo non compila finché non gli si
// assegna uno stato, invece di diventare in silenzio un errore interno.
const STATUS: Record<DomainErrorCode, ContentfulStatusCode> = {
  not_found: 404,
  conflict: 409,
  validation: 422,
  unauthenticated: 401,
  forbidden: 403,
}

export interface AuthHandler extends SessionReader {
  handler: (request: Request) => Promise<Response>
}

export interface AppDeps {
  auth: AuthHandler
  corsOrigins: readonly string[]
  articles: ArticleRepository
  media: MediaStorage
  clock: Clock
}

// Le dipendenze sono le porte dei moduli, non la connessione: chi costruisce i repository è la
// radice, e un test può montare le stesse route su un finto senza toccare il database.
export function createApp(deps: AppDeps) {
  return (
    new Hono<SessionEnv>()
      .onError((error, c) => {
        if (error instanceof HTTPException) return error.getResponse()
        if (error instanceof DomainError)
          return c.json(
            {
              error: error.code,
              message: error.message,
              ...(error instanceof ValidationError && { issues: error.issues }),
            },
            STATUS[error.code],
          )
        console.error(error)
        return c.json({ error: 'internal_error' }, 500)
      })
      // Prima delle route perché deve rispondere anche alla preflight, che è un OPTIONS su un
      // percorso qualsiasi e senza questo cadrebbe nel 404.
      .use('/*', cors({ origin: [...deps.corsOrigins], credentials: true }))
      .get('/health', (c) => c.json({ status: 'ok' }))
      .on(['GET', 'POST'], '/api/auth/*', (c) => deps.auth.handler(c.req.raw))
      .use('/*', readSession(deps.auth))
      .route('/', meRoutes())
      .route('/', articleRoutes(deps))
      .route('/', authorArticleRoutes(deps))
  )
}

export type AppType = ReturnType<typeof createApp>
