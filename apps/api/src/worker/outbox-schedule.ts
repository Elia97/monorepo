import type { DrainOptions } from './drain.ts'

// Sotto il minuto della schedulazione di `/cron/outbox` in apps/api/vercel.json.
export const OUTBOX_BUDGET_MS = 50_000

export const DRAIN_OPTIONS: DrainOptions = {
  batchSize: 20,
  maxAttempts: 5,
  retryAfterMs: OUTBOX_BUDGET_MS,
}
