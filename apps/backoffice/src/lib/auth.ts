import { type QueryClient, queryOptions } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { createAuthClient } from 'better-auth/client'
import { z } from 'zod'

import { env } from '@/lib/env'

export const authClient = createAuthClient({ baseURL: env.VITE_API_URL })

// Il browser risolve «//altrove.example» e «/\altrove.example» su un altro sito, non su un percorso.
export const redirectPath = z
  .string()
  .regex(/^\/(?![/\\])/)
  .optional()
  .catch(undefined)

async function fetchSession() {
  const { data, error } = await authClient.getSession()
  if (error) throw new Error(`get-session ha risposto ${error.status}`)
  return data
}

export type Session = NonNullable<Awaited<ReturnType<typeof fetchSession>>>

export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: fetchSession,
})

export async function redirectIfSignedIn({ context }: { context: { queryClient: QueryClient } }) {
  if (await context.queryClient.fetchQuery(sessionQuery)) throw redirect({ to: '/' })
}
