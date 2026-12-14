import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, Outlet, redirect, useNavigate } from '@tanstack/react-router'

import { Button } from '@monorepo/ui'
import { authClient, sessionQuery } from '@/lib/auth'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context, location }) => {
    const session = await context.queryClient.fetchQuery(sessionQuery)
    if (!session) throw redirect({ to: '/sign-in', search: { redirect: location.href } })
    return { session }
  },
  component: AuthenticatedLayout,
})

const navLink = 'text-sm text-muted-foreground data-[status=active]:font-medium data-[status=active]:text-foreground'

function AuthenticatedLayout() {
  const { session } = Route.useRouteContext()
  return (
    <>
      <header className="border-border border-b">
        <nav className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
          <Link to="/" className={navLink} activeOptions={{ includeSearch: false }}>
            Articoli
          </Link>
          <Link to="/articles/new" className={navLink}>
            Nuovo articolo
          </Link>
          <span className="text-muted-foreground ml-auto text-sm">{session.user.email}</span>
          <SignOut />
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-8">
        <Outlet />
      </main>
    </>
  )
}

async function signOut() {
  const { error } = await authClient.signOut()
  if (error) throw new Error(`sign-out ha risposto ${error.status}`)
}

function SignOut() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const signingOut = useMutation({
    mutationFn: signOut,
    onSuccess: async () => {
      queryClient.removeQueries()
      await navigate({ to: '/sign-in' })
    },
  })

  return (
    <>
      {signingOut.isError ? (
        <span role="alert" className="text-destructive text-sm">
          Uscita non riuscita
        </span>
      ) : null}
      <Button variant="ghost" size="sm" disabled={signingOut.isPending} onClick={() => signingOut.mutate()}>
        Esci
      </Button>
    </>
  )
}
