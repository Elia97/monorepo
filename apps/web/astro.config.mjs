// @ts-check

import react from '@astrojs/react'
import vercel from '@astrojs/vercel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, envField } from 'astro/config'

export default defineConfig({
  output: 'server',
  adapter: vercel(),
  // Il default risolve sia /articoli sia /articoli/, e le due forme si contendono il canonical.
  trailingSlash: 'never',
  integrations: [react()],
  // envDir: il .env sta nella radice del monorepo, dove lo cerca anche l'API.
  vite: { plugins: [tailwindcss()], envDir: '../..' },
  env: {
    schema: {
      API_URL: envField.string({ context: 'server', access: 'public', default: 'http://localhost:3000' }),
    },
  },
})
