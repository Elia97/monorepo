import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, describe, expect, it } from 'vitest'

import { createAuth } from './auth.ts'
import { sessions, users } from './schema.ts'

// La connessione se la costruisce il test: il modulo non conosce la radice dell'applicazione, e
// importarne la factory significherebbe uscire dai confini che il lint fa rispettare.
const { DATABASE_URL } = process.env
const pool = new Pool({ connectionString: DATABASE_URL })
const db = drizzle(pool, { casing: 'snake_case' })

const EMAIL = 'registrazione@test-identity.local'

const auth = createAuth(db, {
  secret: 'segreto-di-prova-lungo-almeno-32-caratteri',
  baseURL: 'http://api.locale',
  trustedOrigins: [],
})

const registrazione = (corpo: Record<string, string>) =>
  auth.handler(
    new Request('http://api.locale/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(corpo),
    }),
  )

afterAll(async () => {
  await db.delete(users).where(eq(users.email, EMAIL))
  await pool.end()
})

describe('configurazione di Better Auth', () => {
  it('registra un utente e apre una sessione sulle nostre tabelle', async () => {
    const risposta = await registrazione({
      email: EMAIL,
      password: 'password-abbastanza-lunga',
      name: 'Utente di prova',
    })

    expect(risposta.status).toBe(200)

    const [utente] = await db.select().from(users).where(eq(users.email, EMAIL))
    expect(utente?.name).toBe('Utente di prova')
    expect(utente?.emailVerified).toBe(false)

    const sessioni = await db
      .select()
      .from(sessions)
      .where(eq(sessions.userId, utente?.id ?? ''))
    expect(sessioni).toHaveLength(1)
  })

  it('rifiuta una seconda registrazione con la stessa email', async () => {
    const risposta = await registrazione({ email: EMAIL, password: 'un-altra-password-lunga', name: 'Doppione' })

    expect(risposta.status).toBeGreaterThanOrEqual(400)
  })
})
