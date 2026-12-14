import { describe, expect, it } from 'vitest'

import {
  ConflictError,
  DomainError,
  ForbiddenError,
  NotFoundError,
  UnauthenticatedError,
  ValidationError,
} from './errors.ts'

describe('errori di dominio', () => {
  it('espone un codice stabile e il nome della classe', () => {
    const error = new NotFoundError('esperienza', 'abc')
    expect(error).toBeInstanceOf(DomainError)
    expect(error).toBeInstanceOf(Error)
    expect(error.code).toBe('not_found')
    expect(error.name).toBe('NotFoundError')
    expect(error.message).toBe('esperienza abc non trovato')
  })

  it.each([
    [new ConflictError('slot già prenotato'), 'conflict'],
    [new ValidationError('data non valida'), 'validation'],
    [new UnauthenticatedError(), 'unauthenticated'],
    [new ForbiddenError(), 'forbidden'],
  ])('%s ha codice %s', (error, code) => {
    expect(error.code).toBe(code)
  })

  it('ValidationError porta le violazioni con il loro campo', () => {
    const issue = { field: 'startsAt', message: 'data nel passato' }
    expect(new ValidationError('non valida', [issue]).issues).toEqual([issue])
  })
})
