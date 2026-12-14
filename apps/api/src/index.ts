import { serve } from '@hono/node-server'

import { composeApi } from './compose.ts'
import { EnvError, loadDotEnv } from './env.ts'

loadDotEnv()

const { app, port, close } = (() => {
  try {
    return composeApi()
  } catch (error) {
    if (!(error instanceof EnvError)) throw error
    console.error(error.message)
    process.exit(1)
  }
})()

const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`api in ascolto su http://localhost:${info.port}`)
})

const stop = () => {
  server.close(() => {
    void close()
  })
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
