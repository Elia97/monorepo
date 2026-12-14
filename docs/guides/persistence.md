# Persistenza

La guida di `persistence-agent`: schema Drizzle, migrazioni, repository e adattatori dei file. I
percorsi sono quelli della sua riga in `docs/ARCHITECTURE.md` § I domini.

## Lo schema

- Le tabelle di un modulo stanno in `modules/<nome>/infrastructure/schema.ts`. `drizzle.config.ts`
  le trova con il glob `./src/modules/*/infrastructure/*schema.ts`, insieme all'outbox di
  `apps/api/src/db/schema.ts`.
- I nomi sono in camelCase nel codice e in snake_case nel database: lo fa `casing: 'snake_case'`,
  che sta sia in `drizzle.config.ts` sia nella connessione di `apps/api/src/db/index.ts`, e i due devono
  restare uguali.
- La chiave primaria è un `text` con l'id dell'applicazione; le date sono
  `timestamp({ withTimezone: true })`; uno stato è `text({ enum })` con i valori del dominio.
- **Nessuna chiave esterna verso le tabelle di un altro modulo** (`docs/ARCHITECTURE.md` § Le regole
  di confine).
- Le quattro tabelle di Better Auth, in `identity/infrastructure/schema.ts`, hanno i campi che la
  libreria dichiara: cambiano con un suo aggiornamento, e il suo errore «Drizzle schema mismatch»
  dice quali.
- Un indice nasce per una lettura che esiste; è parziale quando la lettura filtra sempre lo stesso
  sottoinsieme (`articles_published_idx`, `outbox_pending_idx`).

## Le migrazioni

- `pnpm run db:generate` scrive in `apps/api/drizzle/` la migrazione, dal confronto fra lo schema e
  l'ultimo snapshot. Si legge, poi `pnpm run db:migrate`.
- Una migrazione applicata in un ambiente non si modifica più: la correzione è una migrazione nuova.
- Le migrazioni usano la connessione diretta quando c'è (`DATABASE_URL_UNPOOLED`, letta da
  `loadDatabaseEnv` di `apps/api/src/env.ts`), perché il pooler di Neon lavora in transaction mode.
- In CI le applica `officina migrate`, dentro `actions/ci`, sul Postgres del job e prima dei test.

## I repository

- Implementano la porta del modulo (`application/ports.ts`) e prendono il database come
  `PgDatabase`, l'antenato comune di connessione e transazione: così lavorano anche dentro una
  transazione aperta da altri.
- Una scrittura che deve riuscire insieme a un'altra apre la transazione e la passa: `publish` di
  `articleRepository` aggiorna l'articolo e chiama l'annuncio (`AnnouncePublication`) con `tx`. Il
  filtro su `status = 'draft'` fa vincere una sola di due pubblicazioni concorrenti.
- Una lista paginata ha un ordine stabile (la data, poi l'id) e il totale da un `count()` sullo
  stesso filtro.

## I file

- La porta è `MediaStorage` di `#modules/shared`: `put`, `remove`, `publicUrl`. Gli adattatori sono
  due, S3 (`s3-media-storage.ts`, con RustFS in sviluppo e in CI) e Vercel Blob
  (`vercel-blob-media-storage.ts`); `loadMediaEnv` sceglie Blob quando c'è `BLOB_READ_WRITE_TOKEN`.
- Una chiave non si riscrive: ogni file nuovo ne prende una nuova, perché i file sono serviti con la
  cache immutabile di un anno (`IMMUTABLE_MAX_AGE_SECONDS`).
- `pnpm run storage:init` crea il bucket di RustFS e lo rende leggibile senza firma.

## I test

- Contro il Postgres e il RustFS del compose, nei file `*.integration.test.ts`, con la connessione
  costruita nel test da `DATABASE_URL`. `pnpm run test:integration` lancia solo quelli.
- I file girano in parallelo sullo stesso database: ogni test scrive righe sue — un autore per
  esecuzione, id nuovi — e cancella soltanto quelle.
