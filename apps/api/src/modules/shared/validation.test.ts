import { Hono } from 'hono'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { ValidationError } from './errors.ts'
import { validated } from './validation.ts'

const schema = z.object({
  title: z.string().min(1),
  languages: z.array(z.string().length(2)),
})

const app = new Hono()
  .onError((error, c) =>
    error instanceof ValidationError ? c.json({ issues: error.issues }, 422) : c.json({ error: 'inattesa' }, 500),
  )
  .post('/', validated('json', schema), (c) => c.json(c.req.valid('json')))

const invia = (corpo: unknown) =>
  app.request('/', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(corpo),
  })

describe('validated', () => {
  it('passa al gestore il valore validato', async () => {
    const corpo = { title: 'Ciaspolata', languages: ['it'] }
    const risposta = await invia(corpo)

    expect(risposta.status).toBe(200)
    expect(await risposta.json()).toEqual(corpo)
  })

  it('lancia una ValidationError con il percorso di ogni campo che non regge', async () => {
    const risposta = await invia({ title: '', languages: ['it', 'ita'] })

    expect(risposta.status).toBe(422)
    const { issues } = (await risposta.json()) as {
      issues: { field: string }[]
    }
    expect(issues.map(({ field }) => field)).toEqual(['title', 'languages.1'])
  })

  it('risponde con i messaggi di Zod in italiano', async () => {
    const risposta = await invia({ title: '', languages: ['it'] })

    const { issues } = (await risposta.json()) as {
      issues: { message: string }[]
    }
    expect(issues[0]?.message).toMatch(/^Troppo piccolo/)
  })
})
