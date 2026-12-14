import { stubFetch } from '@test/fetch'
import { draft, published, session } from '@test/fixtures'
import { renderRoute } from '@test/router'
import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

const titles = () => screen.getAllByRole('listitem').map((item) => item.querySelector('a')?.textContent)

describe('i tuoi articoli', () => {
  it('elencano bozze e pubblicati, ciascuno con il suo stato', async () => {
    stubFetch({ 'GET /me/articles': { body: [draft, published] } })
    renderRoute('/', session)

    expect(await screen.findByRole('link', { name: 'Una bozza' })).toBeTruthy()
    expect(titles()).toEqual(['Una bozza', 'Un articolo uscito'])
    expect(screen.getByText('Bozza')).toBeTruthy()
    expect(screen.getByText('Pubblicato')).toBeTruthy()
  })

  it("filtrano per stato tenendo il filtro nell'indirizzo", async () => {
    stubFetch({ 'GET /me/articles': { body: [draft, published] } })
    const router = renderRoute('/', session)

    fireEvent.click(await screen.findByRole('link', { name: 'Bozze' }))

    expect(await screen.findByRole('link', { name: 'Una bozza' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Un articolo uscito' })).toBeNull()
    expect(router.state.location.search).toEqual({ status: 'draft' })
    expect(screen.getByRole('link', { name: 'Bozze' }).getAttribute('aria-current')).toBe('page')
  })

  it('a un filtro sconosciuto li mostrano tutti', async () => {
    stubFetch({ 'GET /me/articles': { body: [draft, published] } })
    renderRoute('/?status=archiviati', session)

    expect(await screen.findByRole('link', { name: 'Una bozza' })).toBeTruthy()
    expect(titles()).toHaveLength(2)
  })

  it('senza articoli lo dicono', async () => {
    stubFetch({ 'GET /me/articles': { body: [] } })
    renderRoute('/', session)

    expect(await screen.findByText('Nessun articolo.')).toBeTruthy()
  })
})
