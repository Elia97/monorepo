import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'

import { Button } from '@monorepo/ui'
import { Field } from '@/components/field'
import { authClient, redirectIfSignedIn, redirectPath } from '@/lib/auth'

export const signInSearch = z.object({ redirect: redirectPath })

export const Route = createFileRoute('/sign-in')({
  validateSearch: signInSearch,
  beforeLoad: redirectIfSignedIn,
  component: SignIn,
})

async function signIn(form: FormData) {
  const { error } = await authClient.signIn.email({
    email: String(form.get('email')),
    password: String(form.get('password')),
  })
  if (error)
    throw new Error(error.status === 401 ? 'Email o password non corrette.' : 'Accesso non riuscito: riprova fra poco.')
}

function SignIn() {
  const { redirect } = Route.useSearch()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const signingIn = useMutation({
    mutationFn: signIn,
    onSuccess: async () => {
      queryClient.removeQueries()
      await navigate({ href: redirect ?? '/' })
    },
  })

  return (
    <main className="mx-auto max-w-sm space-y-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Accedi</h1>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          signingIn.mutate(new FormData(event.currentTarget))
        }}
      >
        <Field label="Email" name="email" type="email" autoComplete="username" spellCheck={false} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        {signingIn.error ? (
          <p role="alert" className="text-destructive text-sm">
            {signingIn.error.message}
          </p>
        ) : null}
        <Button type="submit" disabled={signingIn.isPending}>
          Accedi
        </Button>
      </form>
      <p className="text-muted-foreground text-sm">
        Non hai un account?{' '}
        <Link to="/sign-up" className="underline">
          Registrati
        </Link>
      </p>
    </main>
  )
}
