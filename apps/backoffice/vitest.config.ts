/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path('./src'), '@test': path('./test') },
  },
  test: {
    name: 'backoffice',
    root: path('.'),
    environment: 'happy-dom',
    environmentOptions: {
      happyDOM: { settings: { handleDisabledFileLoadingAsSuccess: true } },
    },
    // Fuori da css.include Vitest restituisce vuoto ogni CSS, anche importato con ?raw.
    css: { include: [/globals\.css/] },
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./test/setup.ts'],
    // I valori di import.meta.env li scrive il build dentro al bundle, e sotto vitest nessun
    // build gira: è da qui che l'indirizzo dell'API arriva ai test.
    env: { VITE_API_URL: 'http://api.test' },
  },
})
