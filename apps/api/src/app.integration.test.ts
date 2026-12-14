import { sql } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'

import { composeApi } from './compose.ts'
import { outbox } from './db/schema.ts'

const { app, db, close } = composeApi()

const EMAIL = `autrice-${Date.now()}@test-app.local`

const ofArticle = (id: string) => sql`${outbox.payload}->>'articleId' = ${id}`

let articleId = ''

// Le tabelle di identity e articles si toccano in SQL: fuori dai moduli si importano solo le porte.
afterAll(async () => {
  await db.delete(outbox).where(ofArticle(articleId))
  await db.execute(sql`delete from articles where author_id in (select id from "user" where email = ${EMAIL})`)
  await db.execute(sql`delete from "user" where email = ${EMAIL}`)
  await close()
})

describe("l'API composta, sul database del compose", () => {
  it("registra un'autrice, che scrive un articolo, lo pubblica e lo annuncia nell'outbox", async () => {
    const registrazione = await app.request('/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: EMAIL, password: 'password-abbastanza-lunga', name: 'Autrice' }),
    })
    expect(registrazione.status).toBe(200)
    const cookie = registrazione.headers
      .getSetCookie()
      .map((valore) => valore.split(';')[0])
      .join('; ')

    const creato = await app.request('/me/articles', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Titolo', body: 'Testo' }),
    })
    expect(creato.status).toBe(201)
    articleId = ((await creato.json()) as { id: string }).id

    expect(
      (await app.request(`/me/articles/${articleId}/publish`, { method: 'POST', headers: { cookie } })).status,
    ).toBe(200)
    expect(await (await app.request(`/articles/${articleId}`)).json()).toMatchObject({ status: 'published' })
    const righe = await db.select().from(outbox).where(ofArticle(articleId))
    expect(righe.map((riga) => riga.eventType)).toEqual(['ArticlePublished'])
  })
})
