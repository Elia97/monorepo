import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Outlet,
  notFoundComponent: NotFound,
  errorComponent: Failure,
})

function NotFound() {
  return (
    <main className="mx-auto max-w-3xl space-y-2 px-6 py-8">
      <h1 className="text-xl font-semibold">Pagina non trovata</h1>
      <Link to="/" className="text-muted-foreground text-sm underline">
        Torna agli articoli
      </Link>
    </main>
  )
}

function Failure() {
  return (
    <main className="mx-auto max-w-3xl space-y-2 px-6 py-8">
      <h1 className="text-xl font-semibold">Il servizio non risponde</h1>
      <p className="text-muted-foreground text-sm">Riprova fra qualche minuto.</p>
    </main>
  )
}
