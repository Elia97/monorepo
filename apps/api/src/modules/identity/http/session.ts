import type { Context } from 'hono'
import { createMiddleware } from 'hono/factory'

import { UnauthenticatedError } from '#modules/shared'

interface Session {
  user: { id: string; name: string; email: string }
}

export interface SessionReader {
  api: {
    getSession: (context: { headers: Headers; query: { disableRefresh: true } }) => Promise<Session | null>
  }
}

export interface SessionEnv {
  Variables: { session: Session | null }
}

export const readSession = (reader: SessionReader) =>
  createMiddleware<SessionEnv>(async (c, next) => {
    // In una chiamata diretta better-call scarta gli header, compreso il cookie che getSession
    // scrive quando rinnova la sessione: il rinnovo resta a /api/auth/get-session.
    const session = await reader.api.getSession({
      headers: c.req.raw.headers,
      query: { disableRefresh: true },
    })
    c.set('session', session)
    await next()
  })

export function requireSession(c: Context<SessionEnv>): Session {
  const session = c.get('session')
  if (!session) throw new UnauthenticatedError()
  return session
}

export const sessionRequired = createMiddleware<SessionEnv>(async (c, next) => {
  requireSession(c)
  await next()
})
