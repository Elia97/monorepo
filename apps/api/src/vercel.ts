import { Hono } from 'hono'

import { composeApi } from './compose.ts'
import { loadCronEnv } from './env.ts'
import { cronRoutes } from './worker/cron-routes.ts'
import { eventHandlers } from './worker/handlers.ts'
import { outboxPass } from './worker/pass.ts'

const CONNECTIONS_PER_INSTANCE = 5

const { app, db } = composeApi({ max: CONNECTIONS_PER_INSTANCE })

export default new Hono()
  .route('/cron', cronRoutes({ secret: loadCronEnv().CRON_SECRET, outbox: outboxPass(db, eventHandlers) }))
  .route('/', app)
