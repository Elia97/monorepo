import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'

import { Button } from '@monorepo/ui'
import { Field } from '@/components/field'
import { authClient, redirectIfSignedIn } from '@/lib/auth'

export const Route = createFileRoute('/sign-up')({
  beforeLoad: redirectIfSignedIn,
  component: SignUp,
})

const ACCOUNT_ERRORS: Record<string, string> = {
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Esiste già un account con questa email: accedi.',
  PASSWORD_TOO_SHORT: 'La password è troppo corta.',
}

async function signUp(form: FormData) {
  const { error } = await authClient.signUp.email({
    name: String(form.get('name')),
    email: String(form.get('email')),
    password: String(form.get('password')),
  })
  if (error) throw new Error(ACCOUNT_ERRORS[error.code ?? ''] ?? 'La registrazione non è riuscita: riprova fra poco.')
}

function SignUp() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const signingUp = useMutation({
    mutationFn: signUp,
    onSuccess: async () => {
      queryClient.removeQueries()
      await navigate({ to: '/' })
    },
  })

  return (
    <main className="mx-auto max-w-sm space-y-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Registrati</h1>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          signingUp.mutate(new FormData(event.currentTarget))
        }}
      >
        <Field label="Nome e cognome" name="name" autoComplete="name" />
        <Field label="Email" name="email" type="email" autoComplete="username" spellCheck={false} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" />
        {signingUp.error ? (
          <p role="alert" className="text-destructive text-sm">
            {signingUp.error.message}
          </p>
        ) : null}
        <Button type="submit" disabled={signingUp.isPending}>
          Crea l'account
        </Button>
      </form>
      <p className="text-muted-foreground text-sm">
        Hai già un account?{' '}
        <Link to="/sign-in" className="underline">
          Accedi
        </Link>
      </p>
    </main>
  )
}
