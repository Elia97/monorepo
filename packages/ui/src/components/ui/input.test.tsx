import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Input } from './input.tsx'

const classi = (markup: string): string[] => markup.match(/class="([^"]*)"/)?.[1]?.split(' ') ?? []

describe('Input', () => {
  it('rende un input marcato come slot di shadcn', () => {
    const markup = renderToStaticMarkup(<Input name="titolo" />)
    expect(markup).toContain('<input')
    expect(markup).toContain('data-slot="input"')
    expect(markup).toContain('name="titolo"')
  })

  it('porta il tipo che gli si dà', () => {
    expect(renderToStaticMarkup(<Input type="number" />)).toContain('type="number"')
  })

  it('lascia vincere la classe esterna in conflitto', () => {
    const c = classi(renderToStaticMarkup(<Input className="h-10" />))
    expect(c).toContain('h-10')
    expect(c).not.toContain('h-8')
  })

  it('inoltra al DOM lo stato di errore', () => {
    expect(renderToStaticMarkup(<Input aria-invalid aria-describedby="e" />)).toContain('aria-invalid="true"')
  })
})
