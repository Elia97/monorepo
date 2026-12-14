import { createApiClient } from '@monorepo/api-client'
import { env } from '@/lib/env'

export const api = createApiClient(env.VITE_API_URL, { init: { credentials: 'include' } })
