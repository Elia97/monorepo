import { readFileSync } from 'node:fs'
import { build } from 'esbuild'

const manifest: { dependencies: Record<string, string> } = JSON.parse(readFileSync('package.json', 'utf8'))

// Il builder di Vercel compila i `.ts` ma lascia `#modules/*` puntato ai sorgenti: la funzione
// costruita fallisce con ERR_MODULE_NOT_FOUND.
await build({
  entryPoints: ['src/vercel.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  outfile: 'dist/vercel/index.js',
  external: Object.keys(manifest.dependencies).filter((name) => !name.startsWith('@monorepo/')),
})
