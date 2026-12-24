Template monorepo riutilizzabile (uso personale e freelance): API, sito e back office in un repository solo, per i progetti che hanno un dominio da modellare. Il metodo di lavoro — commenti, commit e PR, lingua, pianificazione, agenti verticali, orchestrazione — sta nel plugin `metodo` e in `metodo.md` del repository `Elia97/metodo`, che il sistema di lavoro importa nel `CLAUDE.md` di ogni progetto: le sue regole `[HARD]` valgono anche qui. Questo file porta solo lo stack e le convenzioni del codice; com'è fatto il codice lo dice `docs/ARCHITECTURE.md`.

## Stack

Monorepo pnpm, TypeScript ovunque, Node 26.

| | |
| --- | --- |
| `apps/api` | Hono + Drizzle su Postgres, moduli di dominio, Better Auth, outbox e worker |
| `apps/web` | Astro in SSR con l'adapter di Vercel: il sito pubblico |
| `apps/backoffice` | SPA React + Vite + TanStack Router e Query: il pannello di chi scrive |
| `packages/` | `config`, `domain-events`, `api-client`, `ui` |

## Convenzioni

- **Gestore di pacchetti**: solo pnpm via corepack — la versione è fissata in `packageManager` (`package.json`). Niente npm o yarn, niente installazioni globali. A fermare `yarn` è lo shim di corepack; **niente ferma `npm install`**, perché corepack non fa shim di npm: il divieto è una convenzione, non un guardrail.
- **Node**: versione fissata in `.nvmrc`.
- **Formatter e linter**: solo Biome (`biome.json`, dal preset `@elia97/officina/biome-monorepo`), niente ESLint o Prettier. Stile: 2 spazi, apici singoli, niente punto e virgola, righe di 120 colonne; un file oltre le 200 righe è un errore.
- **TypeScript**: `packages/config/tsconfig.base.json`, con `exactOptionalPropertyTypes` e `noUncheckedIndexedAccess`. Se segnalano un errore si corregge il codice: la configurazione non si allenta.
- **Test**: Vitest a progetti, `node` per l'API e i pacchetti, `web` e `backoffice`. I test d'integrazione (`*.integration.test.ts`) girano contro il Postgres e il RustFS del compose, mai su un finto.

## Confini [HARD]

Le regole stanno in `docs/ARCHITECTURE.md` § Le regole di confine e **solo lì**. In sintesi: un modulo si importa solo dalla sua porta `#modules/<nome>`, dentro il modulo gli strati dipendono a senso unico, fra moduli diversi non ci sono chiavi esterne e `shared` non importa nessun modulo. Le fanno rispettare Biome, il compilatore e `fallow` a ogni commit.

## Convenzioni di codice

- **Gli id li genera l'applicazione, non il database**, e sono UUID v7 (`newId()` di `#modules/shared`).
- **Gli errori di dominio sono classi di `#modules/shared`**, e a tradurli in codici HTTP è un error handler solo, in `apps/api/src/app.ts`. Una route che sceglie da sé lo status di un errore di dominio è una seconda tabella di traduzione, che diverge dalla prima.
- **Niente codice in previsione**: un export che nessuno importa, un parametro che nessuno passa, una porta senza implementazione sono debito preso in cambio di niente. `fallow` ne intercetta una parte.
- `any` e `@ts-ignore` li ferma Biome: il gate gira con `--error-on-warnings`, e un avviso è un errore.

## Sviluppo

- Il `.env` è **uno solo e sta nella radice**: `.env.example` elenca le variabili delle tre app, ognuna con la sua ragione.
- `pnpm run dev` accende il compose (Postgres e RustFS) e le tre app; il worker dell'outbox gira a parte, con `pnpm run worker`. `pnpm run dev:stop` spegne il compose.
- Lo schema si cambia nei file `schema.ts` dei moduli; poi `pnpm run db:generate`, si legge la migrazione generata, e `pnpm run db:migrate`.
- `pnpm run ci` è la definizione del gate e sta in `package.json`: va letto da lì. I test d'integrazione vogliono il compose acceso e migrato.
