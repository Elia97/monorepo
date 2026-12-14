import { setTimeout as delay } from 'node:timers/promises'

import { connect } from './db/index.ts'
import { loadDotEnv, loadEnv } from './env.ts'
import { drainOutbox } from './worker/drain.ts'
import { eventHandlers } from './worker/handlers.ts'
import { DRAIN_OPTIONS } from './worker/outbox-schedule.ts'

const INTERVAL_MS = 1_000
const MAX_WAIT_MS = 60_000

loadDotEnv()
const { db, close } = connect(loadEnv().DATABASE_URL)

const shutdown = new AbortController()
const stop = () => shutdown.abort()
process.on('SIGINT', stop)
process.on('SIGTERM', stop)

const pause = (ms: number) => delay(ms, undefined, { signal: shutdown.signal }).catch(() => {})

console.log('worker avviato')
let wait = INTERVAL_MS
while (!shutdown.signal.aborted) {
  const outcome = await drainOutbox(db, eventHandlers, DRAIN_OPTIONS)
  if (outcome.failed > 0) wait = Math.min(wait * 2, MAX_WAIT_MS)
  else if (outcome.processed + outcome.skipped > 0) wait = 0
  else wait = INTERVAL_MS
  await pause(wait)
}

await close()
console.log('worker fermato')
