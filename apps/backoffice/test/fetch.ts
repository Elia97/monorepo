import { vi } from 'vitest'

interface Reply {
  status?: number
  body: unknown
}

type Key = `${'GET' | 'POST' | 'PUT'} /${string}`

type Input = string | URL | Request

const keyOf = (input: Input, init?: RequestInit) => `${init?.method ?? 'GET'} ${new URL(String(input)).pathname}`

const unexpected = async (input: Input, init?: RequestInit): Promise<Response> => {
  throw new Error(`fetch non prevista: ${keyOf(input, init)}`)
}

export const fetchMock = vi.fn(unexpected)

export function stubFetch(replies: Partial<Record<Key, Reply | Reply[]>>) {
  const queues = new Map(Object.entries(replies).map(([key, reply]) => [key, [reply ?? []].flat()]))
  fetchMock.mockImplementation(async (input, init) => {
    const queue = queues.get(keyOf(input, init)) ?? []
    const reply = queue.length > 1 ? queue.shift() : queue[0]
    if (!reply) return unexpected(input, init)
    return Response.json(reply.body, { status: reply.status ?? 200 })
  })
}

const bodyOf = (body: RequestInit['body']): unknown =>
  body instanceof FormData ? body : body ? JSON.parse(String(body)) : undefined

export const requests = (key: Key) =>
  fetchMock.mock.calls.filter(([input, init]) => keyOf(input, init) === key).map(([, init]) => bodyOf(init?.body))
