import { Hono } from 'hono'

import { requireSession, type SessionEnv } from './session.ts'

export const meRoutes = () =>
  new Hono<SessionEnv>().get('/me', (c) => {
    const { user } = requireSession(c)
    return c.json({ id: user.id, name: user.name, email: user.email })
  })
