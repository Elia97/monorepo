import { z } from 'zod'

const schema = z.object({
  VITE_API_URL: z.url(),
})

export const parseEnv = (source: unknown) => schema.parse(source)

export const env = parseEnv(import.meta.env)
