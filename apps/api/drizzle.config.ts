import { defineConfig } from 'drizzle-kit'

import { loadDatabaseEnv, loadDotEnv } from './src/env.ts'

loadDotEnv()

export default defineConfig({
  dialect: 'postgresql',
  casing: 'snake_case',
  schema: ['./src/modules/*/infrastructure/*schema.ts', './src/db/schema.ts'],
  out: './drizzle',
  dbCredentials: { url: loadDatabaseEnv().url },
})
