/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import { getViteConfig } from 'astro/config'

const path = (relativo: string) => fileURLToPath(new URL(relativo, import.meta.url))

// getViteConfig e non defineConfig: porta i plugin che compilano i .astro, senza cui un
// componente non si può nemmeno importare da un test.
export default getViteConfig(
  {
    resolve: {
      alias: {
        // Moduli virtuali che esistono solo dentro il build di Astro.
        'astro:env/server': path('./test/stubs/astro-env-server.ts'),
        '@': path('./src'),
        '@test': path('./test'),
      },
    },
    test: {
      name: 'web',
      root: path('.'),
      // [HARD] Astro instrada ogni file sotto src/pages: un test lì dentro diventa una pagina
      // e fa esplodere il render. I test delle pagine stanno in test/.
      include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.ts'],
      exclude: ['src/pages/**'],
    },
  },
  {
    // Il secondo argomento è la configurazione di Astro: senza la root, la cerca dalla radice
    // del monorepo e avvisa che src/pages non esiste.
    root: path('.'),
  },
)
