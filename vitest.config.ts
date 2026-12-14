import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // apps/web ha il proprio progetto: i .astro li compila solo getViteConfig di Astro, e
    // l'alias @/ vale lì dentro. apps/backoffice ha il suo per happy-dom e il plugin di React.
    projects: [
      {
        test: {
          name: 'node',
          exclude: [...configDefaults.exclude, '**/dist/**', 'apps/web/**', 'apps/backoffice/**'],
          setupFiles: ['./vitest.setup.ts'],
        },
      },
      './apps/web/vitest.config.ts',
      './apps/backoffice/vitest.config.ts',
    ],
    coverage: {
      provider: 'v8',
      // json serve a fallow, che legge coverage-final.json per calcolare i CRAP veri invece di
      // stimarli dalle reference; text è per chi guarda il terminale.
      reporter: ['text-summary', 'json'],
      include: ['apps/**/src/**', 'packages/**/src/**'],
      // Composition root: avviano un server, un loop o uno script, e ciò che compongono è testato dove vive.
      exclude: [
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/dist/**',
        'apps/api/src/index.ts',
        'apps/api/src/vercel.ts',
        'apps/api/src/worker.ts',
        'apps/api/src/db/seed.ts',
        'apps/api/src/storage-init.ts',
        // [HARD] Astro instrada ogni file sotto src/pages, quindi lì un test non può stare e
        // quei .astro nessuno li importa. Sono shell: montano una view dentro un layout.
        'apps/web/src/pages/**',
        'apps/backoffice/src/main.tsx',
        'apps/backoffice/src/routeTree.gen.ts',
      ],
      thresholds: {
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
      },
    },
  },
})
