import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Button, buttonVariants } from './button.tsx'

// Come lista e non come sottostringa: "bg-primary" compare dentro "hover:bg-primary/80", e
// cercarlo nel markup direbbe che c'è anche quando tailwind-merge l'ha tolto.
const classi = (markup: string): string[] => markup.match(/class="([^"]*)"/)?.[1]?.split(' ') ?? []

describe('Button', () => {
  it('rende un button marcato come slot di shadcn', () => {
    const markup = renderToStaticMarkup(<Button>Salva</Button>)
    expect(markup).toContain('data-slot="button"')
    expect(markup).toContain('>Salva</button>')
  })

  // Il default HTML dentro un form è "submit": è Base UI a scegliere quello sicuro, non noi.
  it('è di tipo button, non submit', () => {
    expect(renderToStaticMarkup(<Button>Filtra</Button>)).toContain('type="button"')
  })

  it('porta le classi della variante di default', () => {
    expect(classi(renderToStaticMarkup(<Button>Salva</Button>))).toContain('bg-primary')
  })

  it('cambia classi con la variante scelta', () => {
    const c = classi(renderToStaticMarkup(<Button variant="destructive">Elimina</Button>))
    expect(c).toContain('text-destructive')
    expect(c).not.toContain('bg-primary')
  })

  it('cambia altezza con la taglia scelta', () => {
    expect(classi(renderToStaticMarkup(<Button size="sm">Filtra</Button>))).toContain('h-7')
  })

  // cn() passa da tailwind-merge: fra due classi Tailwind in conflitto ne sopravvive una
  // sola, la più esterna. Se il merge smette di funzionare, qui si vede.
  it('lascia vincere la classe esterna in conflitto', () => {
    const c = classi(renderToStaticMarkup(<Button className="bg-emerald-600">Ok</Button>))
    expect(c).toContain('bg-emerald-600')
    expect(c).not.toContain('bg-primary')
  })

  it('si disabilita quando glielo si chiede', () => {
    expect(renderToStaticMarkup(<Button disabled>Pubblica</Button>)).toContain('disabled=""')
  })

  it('inoltra al DOM gli attributi che non gli appartengono', () => {
    const markup = renderToStaticMarkup(
      <Button aria-label="Chiudi il pannello" name="chiudi">
        ×
      </Button>,
    )
    expect(markup).toContain('name="chiudi"')
    expect(markup).toContain('aria-label="Chiudi il pannello"')
  })

  it('espone le varianti anche fuori dal componente', () => {
    expect(buttonVariants({ variant: 'ghost', size: 'icon' })).toContain('size-8')
  })
})
