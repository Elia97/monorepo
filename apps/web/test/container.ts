import { loadRenderers } from 'astro:container'
import { getContainerRenderer } from '@astrojs/react'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { Window } from 'happy-dom'

type Container = Awaited<ReturnType<typeof AstroContainer.create>>
type Renderable = Parameters<Container['renderToString']>[0]
type RenderOptions = NonNullable<Parameters<Container['renderToString']>[1]>

// [HARD] I test girano sotto environment 'node'. Con happy-dom come environment Vite
// risolverebbe astro con le condizioni del browser e il render fallisce con
// NoMatchingRenderer: happy-dom qui serve solo a leggere il markup, non a eseguirlo.
let condiviso: Promise<Container> | undefined

const container = () => {
  // Senza il renderer di React un componente montato come isola non si rende affatto.
  condiviso ??= loadRenderers([getContainerRenderer()]).then((renderers) => AstroContainer.create({ renderers }))
  return condiviso
}

async function renderToString(component: Renderable, options?: RenderOptions): Promise<string> {
  return (await container()).renderToString(component, options)
}

// Il markup si interroga come DOM invece che per sottostringa: cercare 'class="mt-8"' in una
// stringa dice di sì anche quando la classe sta su un altro elemento.
export async function renderToFragment(component: Renderable, options?: RenderOptions): Promise<Window['document']> {
  const window = new Window()
  window.document.body.innerHTML = await renderToString(component, options)
  return window.document
}

export async function renderToResponse(component: Renderable, options?: RenderOptions): Promise<Response> {
  return (await container()).renderToResponse(component, options)
}
