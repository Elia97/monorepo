import { Hono } from 'hono'
import { bearerAuth } from 'hono/bearer-auth'

type Pass = () => Promise<{ ran: boolean }>

interface CronDeps {
  secret: string
  outbox: Pass
}

export const cronRoutes = ({ secret, outbox }: CronDeps) =>
  new Hono().use('/*', bearerAuth({ token: secret })).get('/outbox', async (c) => c.json(await outbox()))
