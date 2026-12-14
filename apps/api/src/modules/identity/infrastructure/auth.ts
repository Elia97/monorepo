import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'

import { accounts, sessions, users, verifications } from './schema.ts'

export interface AuthConfig {
  secret: string
  baseURL: string
  trustedOrigins: readonly string[]
}

type AnyDatabase = PgDatabase<PgQueryResultHKT, Record<string, unknown>>

// Le chiavi sono quelle che Better Auth cerca, i valori le nostre tabelle: i nomi delle nostre
// variabili sono al plurale, i suoi modelli al singolare, e senza la mappa non si trovano.
const schema = {
  user: users,
  session: sessions,
  account: accounts,
  verification: verifications,
}

export function createAuth(db: AnyDatabase, config: AuthConfig) {
  return betterAuth({
    secret: config.secret,
    baseURL: config.baseURL,
    trustedOrigins: [...config.trustedOrigins],
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    emailAndPassword: { enabled: true },
  })
}

export type Auth = ReturnType<typeof createAuth>
