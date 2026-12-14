import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const BIOME = join(ROOT, 'node_modules/.bin/biome')

const CASES = {
  interno: {
    path: 'apps/api/src/modules/articles/__interno.ts',
    code: "import x from '#modules/identity/http/session.ts'\nexport default x\n",
  },
  relativo: {
    path: 'apps/api/src/modules/articles/__relativo.ts',
    code: "import x from '../../shared/id.ts'\nexport default x\n",
  },
  porta: {
    path: 'apps/api/src/modules/articles/__porta.ts',
    code: "import x from '#modules/shared'\nexport default x\n",
  },
  kernel: {
    path: 'apps/api/src/modules/shared/__kernel.ts',
    code: "import x from '#modules/articles'\nexport default x\n",
  },
} as const

let output = ''

beforeAll(() => {
  for (const { path, code } of Object.values(CASES)) {
    const absolute = join(ROOT, path)
    mkdirSync(dirname(absolute), { recursive: true })
    writeFileSync(absolute, code)
  }
  try {
    // stdio esplicito: execFileSync inoltra stderr al processo padre se non glielo si impedisce,
    // e le diagnostiche attese finirebbero nella console dei test sembrando fallimenti veri.
    execFileSync(BIOME, ['lint', ...Object.values(CASES).map((c) => c.path)], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: 'pipe',
    })
  } catch (error) {
    const { stdout, stderr } = error as { stdout?: string; stderr?: string }
    output = `${stdout ?? ''}${stderr ?? ''}`
  }
})

// Cancella soltanto i file che questo test ha appena scritto, elencati in CASES: se restassero,
// `biome ci` fallirebbe su di loro al giro successivo.
afterAll(() => {
  for (const { path } of Object.values(CASES)) rmSync(join(ROOT, path), { force: true })
})

const diagnosticheDi = (path: string) =>
  output
    .split('\n')
    .filter((line) => line.startsWith(path))
    .join('\n')

describe('confini fra moduli', () => {
  it('rifiuta un import che entra dentro un altro modulo', () => {
    expect(diagnosticheDi(CASES.interno.path)).toContain('noRestrictedImports')
  })

  it('rifiuta due livelli su, che escono dal modulo', () => {
    expect(diagnosticheDi(CASES.relativo.path)).toContain('noRestrictedImports')
  })

  it('rifiuta a shared di dipendere da un modulo', () => {
    expect(diagnosticheDi(CASES.kernel.path)).toContain('noRestrictedImports')
  })

  it('consente di passare dalla porta del modulo', () => {
    expect(diagnosticheDi(CASES.porta.path)).toBe('')
  })
})
