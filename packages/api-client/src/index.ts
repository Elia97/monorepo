import { hc } from 'hono/client'

import type { AppType } from '@monorepo/api'

export interface ClientOptions {
  fetch?: typeof fetch
  headers?: Record<string, string>
  init?: RequestInit
}

// Il fetch è iniettabile: un test può puntare il client all'app in memoria invece che alla rete,
// ed è così che si verifica che i tipi combacino davvero e non solo che compilino.
export function createApiClient(baseUrl: string, options: ClientOptions = {}) {
  return hc<AppType>(baseUrl, options)
}

export type ApiClient = ReturnType<typeof createApiClient>

export type { AppType }
