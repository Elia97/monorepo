# Architettura

Questo documento descrive solo ciò che esiste, e cresce con il codice: le regole di una zona stanno
nella sua guida in `docs/guides/`, qui stanno la mappa e i confini.

## Stack

- **Monorepo pnpm**: tre applicazioni in `apps/`, quattro pacchetti in `packages/`. La toolchain e le
  sue regole — pnpm e corepack, Node, Biome, TypeScript — stanno in `CLAUDE.md`.
- **API**: [Hono](https://hono.dev) su Node, con Drizzle su Postgres e [Better Auth](https://www.better-auth.com)
  per gli account. È un monolite modulare: i moduli di dominio stanno in `apps/api/src/modules/`.
- **Web**: [Astro](https://astro.build) 7 in SSR, con `@astrojs/vercel` e le isole React.
- **Back office**: SPA React con Vite, TanStack Router e TanStack Query.
- **Gate, preset e azioni della CI** vengono da `@elia97/officina`: `biome.json` e `lefthook.yml`
  estendono i suoi preset, i passi di `.github/workflows/ci.yml` sono le sue composite action, e
  `doctor`, dentro `pnpm run ci`, misura quanto di tutto questo è in piedi. Si correggono lì e
  arrivano qui aggiornando la dipendenza.
- **Deploy**: Vercel, un progetto per applicazione, con Neon per Postgres e Vercel Blob per i file;
  la procedura sta in `docs/guides/deploy-ops.md`.

## Struttura del repository

Ogni percorso porta uno di tre ruoli, che dicono che cosa un progetto nuovo ci fa:

- `machinery` — lo scheletro che funziona. Si apre quando qualcosa si rompe, non per riordinare.
- `config` — la forma resta, i valori sono del progetto.
- `example` — il modulo d'esempio, gli articoli: un riferimento svolto da riscrivere o cancellare,
  dopo averne preso la forma per il primo modulo vero.

```
apps/api/
  src/modules/shared/      machinery  errori di dominio, id, orologio, validazione, porta dei file
  src/modules/identity/    machinery  Better Auth, sessione, GET /me
  src/modules/articles/    example    il modulo d'esempio, dal dominio alle route pubbliche
  src/authors/             example    la zona dell'autore: le sue route e l'annuncio della pubblicazione
  src/db/                  machinery  connessione, outbox; seed.ts è example
  src/worker/, worker.ts   machinery  svuotamento dell'outbox, cron, worker di sviluppo
  src/app.ts, compose.ts   machinery  l'app e la radice che la compone
  src/env.ts               config     le variabili d'ambiente dell'API, validate all'avvio
  drizzle/                 machinery  le migrazioni, generate da drizzle-kit
apps/web/                  example    il sito, che legge gli articoli pubblicati
apps/backoffice/           example    il pannello, con accesso, registrazione e articoli
packages/config/           machinery  tsconfig condivisi, base delle project reference
packages/domain-events/    config     i tipi degli eventi e il loro registro
packages/api-client/       machinery  AppType riesportato e la factory del client tipizzato
packages/ui/               config     componenti React condivisi (shadcn su Base UI) e tema
docker-compose.yml         config     Postgres e RustFS dello sviluppo
.github/                   config     CI, Dependabot, release-please, template della PR
```

**La catena dei tipi tiene insieme le tre applicazioni.** `apps/api` esporta
`AppType = ReturnType<typeof createApp>` ed emette le dichiarazioni; `packages/api-client` le
importa come tipo e costruisce il client `hc`; web e back office usano quel client. Se una route
cambia forma, smette di compilare chi mostra i dati. L'emissione dei `.d.ts` evita di reinferire
`AppType` dai sorgenti a ogni typecheck, che è il modo noto per far esplodere i tempi di Hono RPC.

### I domini

Percorsi, agente e guida coincidono per costruzione, ed è il percorso a dire chi possiede un file.

**[HARD] Questa tabella esiste qui e in nessun altro posto.** La leggono `/metodo:milestone` per
suggerire un agente per issue, `/metodo:pr` per sceglierlo, e `metodo.md` del plugin per dire quale
guida serve: tutti ci rimandano invece di ricopiarla.

| Dominio | Percorsi | Agente | Guida |
|---|---|---|---|
| Entità, value object, casi d'uso, invarianti | `apps/api/src/modules/*/domain/**`, `apps/api/src/modules/*/application/**`, `apps/api/src/modules/shared/**` tranne gli adattatori dei file | `domain-agent` | `domain.md` |
| Schema Drizzle, migrazioni, repository, adattatori | `apps/api/src/modules/*/infrastructure/**`, `apps/api/src/modules/shared/*-media-storage.ts`, `apps/api/src/db/**` tranne `outbox.ts`, `apps/api/drizzle/**`, `apps/api/drizzle.config.ts`, `apps/api/src/storage-init.ts` | `persistence-agent` | `persistence.md` |
| Route Hono, schemi delle richieste, error handler, client | `apps/api/src/modules/*/http/**`, le route delle zone (`apps/api/src/*/*-routes.ts`), `apps/api/src/app.ts`, `apps/api/src/compose.ts`, `packages/api-client/**` | `http-agent` | `http.md` |
| Eventi di dominio, outbox, worker, cron | `packages/domain-events/**`, `apps/api/src/db/outbox.ts`, `apps/api/src/worker/**`, `apps/api/src/worker.ts`, gli annunci delle zone (`apps/api/src/authors/publication.ts`) | `events-agent` | `events.md` |
| Il sito: pagine, isole React, SSR | `apps/web/**` | `web-agent` | `web.md` |
| Il back office: rotte, query, componenti condivisi | `apps/backoffice/**`, `packages/ui/**` | `backoffice-agent` | `backoffice.md` |
| Deploy, variabili d'ambiente, CI, compose | `apps/*/vercel.json`, `apps/api/src/vercel.ts`, `apps/api/scripts/**`, `apps/api/src/env.ts`, `.env.example`, `docker-compose.yml`, `.github/**` | `ops-agent` | `deploy-ops.md` |
| Nessuno dei precedenti | refactor generico, tooling | `general-purpose` | — |

`metodo:comments-agent` sta fuori dalla tabella perché è trasversale: ripassa i commenti di un diff
e toglie quelli che non portano un fatto verificabile fuori dal file.

## Le regole di confine

Due assi, presidiati tutti e due: fra moduli da Biome, dentro un modulo da fallow.

**Fra moduli**, verificato da `noRestrictedImports` nel preset di Biome e provato da
`apps/api/src/boundaries.test.ts`:

- un modulo si importa **solo dalla sua porta**, `#modules/<nome>`, che risolve a `index.ts` e a
  nient'altro: l'alias in `apps/api/package.json` è stretto apposta, e un import che punta dentro un
  modulo non risolve nemmeno per il compilatore;
- **due livelli su** (`../../`) escono sempre dal modulo, perché dentro il massimo che serve è
  risalire da `application/` a `domain/`;
- **`shared` non importa da nessun modulo**: è il kernel, e una dipendenza da lì in giù chiuderebbe
  un ciclo.

**Dentro un modulo**, verificato dai `boundaries` di `.fallowrc.jsonc`: `domain/` non dipende da
niente del modulo, `application/` dal dominio, `infrastructure/` e `http/` da entrambi.

**Nel database.** Le tabelle di un modulo stanno nel suo `infrastructure/schema.ts`, e fra moduli i
riferimenti sono **per id, senza chiave esterna**: `articles.author_id` nomina un utente di
`identity` senza vincolo. L'integrità attraverso i moduli diventa applicativa, e in cambio le
migrazioni dei moduli restano indipendenti. Nessuna join cross-modulo nelle query.

**Le zone.** Ciò che attraversa due moduli lo compone la radice dell'API, in una cartella sua: la
zona. `apps/api/src/authors/` è quella dell'autore: le sue route chiedono la sessione a `identity` e
leggono e scrivono gli articoli dalla porta di `articles`, senza che nessuno dei due moduli importi
l'altro. Una scrittura che deve riuscire o fallire tutta insieme la apre la radice, e passa la
stessa transazione alle porte dei moduli, come fa il repository degli articoli con l'annuncio della
pubblicazione.

## Eventi e outbox

Un evento di dominio si scrive nella tabella `outbox` **nella stessa transazione** della scrittura
che lo genera, con `publishEvent` di `apps/api/src/db/outbox.ts`: o si salvano entrambi o nessuno.
I tipi degli eventi e dei loro payload stanno in `packages/domain-events`, che non ha runtime.

A svuotare l'outbox è `drainOutbox` (`apps/api/src/worker/drain.ts`), che prende le righe con
`FOR UPDATE SKIP LOCKED`, le consegna ai gestori di `apps/api/src/worker/handlers.ts` e le marca;
un gestore che fallisce riprova dopo un intervallo, fino a un massimo di tentativi. La consegna è
**almeno una volta**: un gestore deve reggere lo stesso evento due volte.

Chi la svuota dipende dall'ambiente. In sviluppo è il worker, `pnpm run worker`, che gira in un
ciclo. Su Vercel è il cron `/cron/outbox` di `apps/api/vercel.json`, ogni minuto, protetto da
`CRON_SECRET` e chiuso da un lock di Postgres perché due passate non si sovrappongano. Il modulo
d'esempio pubblica `ArticlePublished`, e il gestore d'esempio lo annuncia nel log.

## Il deploy

Tre progetti Vercel dallo stesso repository, ognuno con la sua `Root Directory`: l'API
(`apps/api`, preset Hono, con il cron), il web (`apps/web`) e il back office (`apps/backoffice`,
SPA statica). Postgres è Neon, con la connessione diretta per le migrazioni; i file stanno su Vercel
Blob, che prende il posto di RustFS quando c'è `BLOB_READ_WRITE_TOKEN`. La produzione esce da
`main`, con l'integrazione git di Vercel. La procedura passo per passo sta in
`docs/guides/deploy-ops.md`.

## Pianificazione e agenti verticali

Le milestone si seminano come issue GitHub (`/metodo:milestone`) e si implementano una issue alla
volta (`/metodo:pr <numero-issue>`) con gli agenti verticali del plugin `metodo` della tabella qui
sopra: vedi la sezione «Pianificazione e agenti verticali» di `metodo.md`, nel plugin.
