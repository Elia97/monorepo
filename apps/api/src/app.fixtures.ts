import { memoryArticleRepository } from '#modules/articles'
import { fixedClock, memoryMediaStorage } from '#modules/shared'

import { type AppDeps, createApp } from './app.ts'

export const BACK_OFFICE = 'http://localhost:5174'

export const ADA = { id: 'u1', name: 'Ada', email: 'ada@example.test' }

export const ADESSO = new Date('2026-12-12T10:00:00Z')

type Session = { user: typeof ADA } | null

export function appDiProva(session: Session = null, deps: Partial<AppDeps> = {}) {
  const { repository, rows } = memoryArticleRepository()
  const { storage, files } = memoryMediaStorage()
  const app = createApp({
    auth: {
      handler: async (request) => new Response(`auth ${new URL(request.url).pathname}`),
      api: { getSession: async () => session },
    },
    corsOrigins: [BACK_OFFICE],
    articles: repository,
    media: storage,
    clock: fixedClock(ADESSO),
    ...deps,
  })
  return { app, rows, files, repository }
}
