import { describe, expect, it } from 'vitest'

import { excerpt, formatDate } from './format.ts'

describe('formatDate', () => {
  it('scrive la data in italiano, nel fuso di Roma', () => {
    expect(formatDate('2026-12-01T23:30:00.000Z')).toBe('2 dicembre 2026')
  })
})

describe('excerpt', () => {
  it('lascia intero un testo corto, su una riga sola', () => {
    expect(excerpt('Primo paragrafo.\n\n  Secondo.')).toBe('Primo paragrafo. Secondo.')
  })

  it('taglia un testo lungo a 160 caratteri, con i puntini', () => {
    const cut = excerpt('parola '.repeat(40))

    expect(cut).toHaveLength(160)
    expect(cut.endsWith('parol…')).toBe(true)
  })
})
