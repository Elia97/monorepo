import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

export default defineConfig({
  // Il plugin del router va prima di quello di React: genera routeTree.gen.ts, e React deve
  // trovarlo già scritto per compilarlo.
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      // I test stanno accanto alla rotta che provano, dentro src/routes: senza questo il
      // plugin li scansiona cercando un export Route e avvisa che non ce l'hanno.
      routeFileIgnorePattern: '\\.test\\.tsx?$',
    }),
    react(),
    tailwindcss(),
  ],
  // Il .env sta nella radice del monorepo, come per l'API: senza questo Vite lo cercherebbe
  // in apps/backoffice e VITE_API_URL non arriverebbe.
  envDir: path('../..'),
  resolve: {
    alias: { '@': path('./src') },
  },
  server: { port: 5174 },
})
