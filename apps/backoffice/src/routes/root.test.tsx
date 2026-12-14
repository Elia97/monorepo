import { renderRoute } from '@test/router'
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

describe('il guscio del back office', () => {
  it('a un indirizzo che non esiste risponde con una via di uscita', async () => {
    renderRoute('/questa-non-esiste')
    expect(await screen.findByRole('heading', { name: 'Pagina non trovata' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Torna agli articoli' })).toBeTruthy()
  })
})
