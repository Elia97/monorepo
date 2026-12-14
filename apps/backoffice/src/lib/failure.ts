import { notFound } from '@tanstack/react-router'
import { z } from 'zod'

const validationBody = z.object({
  error: z.literal('validation'),
  issues: z.array(z.object({ field: z.string(), message: z.string() })),
})

type Issue = z.infer<typeof validationBody>['issues'][number]

export class ValidationFailure extends Error {
  readonly issues: readonly Issue[]

  constructor(issues: readonly Issue[]) {
    super('richiesta non valida')
    this.issues = issues
  }
}

interface Reply {
  status: number
  json(): Promise<unknown>
}

async function failureOf(reply: Reply, request: string) {
  if (reply.status === 404) return notFound()
  const body = await reply.json().catch(() => null)
  const validation = reply.status === 422 ? validationBody.safeParse(body) : null
  if (validation?.success) return new ValidationFailure(validation.data.issues)
  return new Error(`${request} ha risposto ${reply.status}`)
}

export async function expectStatus<R extends Reply>(reply: R, status: number, request: string): Promise<R> {
  if (reply.status !== status) throw await failureOf(reply, request)
  return reply
}

export function fieldErrors<Name extends string>(error: unknown): Partial<Record<Name, string>> {
  if (!(error instanceof ValidationFailure)) return {}
  const errors: Partial<Record<string, string>> = {}
  for (const { field, message } of error.issues) errors[field] ??= message
  return errors
}
