import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Textarea } from './textarea.tsx'

const classi = (markup: string): string[] => markup.match(/class="([^"]*)"/)?.[1]?.split(' ') ?? []

describe('Textarea', () => {
  it('rende una textarea marcata come slot di shadcn', () => {
    const markup = renderToStaticMarkup(<Textarea name="descrizione" />)
    expect(markup).toContain('<textarea')
    expect(markup).toContain('data-slot="textarea"')
    expect(markup).toContain('name="descrizione"')
  })

  it('lascia vincere la classe esterna in conflitto', () => {
    const c = classi(renderToStaticMarkup(<Textarea className="min-h-32" />))
    expect(c).toContain('min-h-32')
    expect(c).not.toContain('min-h-16')
  })

  it('inoltra al DOM lo stato di errore', () => {
    expect(renderToStaticMarkup(<Textarea aria-invalid />)).toContain('aria-invalid="true"')
  })
})
