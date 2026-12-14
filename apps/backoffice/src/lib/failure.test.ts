import { isNotFound } from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'

import { expectStatus, fieldErrors, ValidationFailure } from './failure.ts'

const reply = (status: number, body: unknown) => ({ status, json: async () => body })

const failureOf = (status: number, body: unknown) =>
  expectStatus(reply(status, body), 200, 'GET').then(
    () => null,
    (error: unknown) => error,
  )

describe('expectStatus', () => {
  it('lascia passare la risposta con lo status atteso', async () => {
    const ok = reply(200, {})
    expect(await expectStatus(ok, 200, 'GET')).toBe(ok)
  })

  it('legge il 422 di validazione come ValidationFailure con i campi', async () => {
    const issues = [{ field: 'title', message: 'obbligatorio' }]
    const error = await failureOf(422, { error: 'validation', message: 'x', issues })

    expect(error).toBeInstanceOf(ValidationFailure)
    expect((error as ValidationFailure).issues).toEqual(issues)
  })

  it('trasforma il 404 nella pagina non trovata del router', async () => {
    expect(isNotFound(await failureOf(404, { error: 'not_found' }))).toBe(true)
  })

  it('tiene un errore con lo status quando il corpo non è quello atteso', async () => {
    const error = await failureOf(422, { error: 'altro' })
    expect(error).not.toBeInstanceOf(ValidationFailure)
    expect((error as Error).message).toBe('GET ha risposto 422')
  })

  it('non si ferma su un corpo che non è JSON', async () => {
    const error = await expectStatus(
      { status: 500, json: () => Promise.reject(new SyntaxError('non JSON')) },
      200,
      'GET',
    ).catch((caught: unknown) => caught)
    expect((error as Error).message).toBe('GET ha risposto 500')
  })
})

describe('fieldErrors', () => {
  it('non dà errori per campo fuori da una ValidationFailure', () => {
    expect(fieldErrors(new Error('rete'))).toEqual({})
  })

  it('tiene il primo errore di ciascun campo', () => {
    const error = new ValidationFailure([
      { field: 'title', message: 'obbligatorio' },
      { field: 'title', message: 'troppo lungo' },
      { field: 'body', message: 'obbligatorio' },
    ])
    expect(fieldErrors(error)).toEqual({ title: 'obbligatorio', body: 'obbligatorio' })
  })
})
