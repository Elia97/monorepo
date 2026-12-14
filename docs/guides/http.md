# HTTP

La guida di `http-agent`: route Hono, schemi delle richieste, error handler e client tipizzato. I
percorsi sono quelli della sua riga in `docs/ARCHITECTURE.md` § I domini.

## Dove stanno le route

- Le route pubbliche di un modulo stanno in `modules/<nome>/http/routes.ts`, con gli schemi zod in
  `http/schema.ts` e la forma della risposta in `http/present.ts`.
- Le route che chiedono la sessione, o due moduli, stanno in una zona della radice:
  `apps/api/src/authors/article-routes.ts` per quelle dell'autore.
- `apps/api/src/app.ts` le monta tutte, in un ordine che conta: l'error handler, CORS prima delle route
  perché risponda anche alla preflight, `/health`, `/api/auth/*` a Better Auth, poi `readSession` e
  le route.
- `apps/api/src/compose.ts` costruisce le dipendenze vere — connessione, repository, storage, Better Auth — e
  le passa a `createApp`.

## Le regole

- **Ogni input passa da `validated(target, schema)`** di `#modules/shared`: un errore di zod
  diventa `ValidationError` con i campi sbagliati, e risponde `422`. La query string è fatta di
  stringhe: i numeri passano da `z.coerce`.
- **Lo status di un errore lo decide solo l'error handler** di `apps/api/src/app.ts`, dalla tabella
  `STATUS`. Una route restituisce il caso felice e lascia salire gli errori di dominio.
- **La sessione**: `readSession` la legge a ogni richiesta senza rinnovarla; `requireSession(c)` la
  pretende e dà l'utente; `sessionRequired` protegge un gruppo di route e risponde `401` prima di
  guardare il corpo.
- **La risposta è una presentazione**: `presentArticle` toglie ciò che il client non deve vedere,
  come la chiave del file e l'autore, e aggiunge l'URL pubblico dell'immagine.
- **Un file arriva in multipart**, con `z.file()` dietro `bodyLimit`: 4 MiB, sotto i 4,5 MB che
  una funzione Vercel accetta nel corpo di una richiesta.
- **Le route si registrano in catena** (`new Hono().get(…).post(…)`): è la catena a portare i tipi
  in `AppType`, e una route registrata a parte non arriva al client.

## Il client tipizzato

- `packages/api-client` esporta `createApiClient(baseUrl, options)`, con `hc<AppType>`:
  `options.fetch` serve ai test, `options.init` alle credenziali del back office.
- Lo status si controlla prima di leggere il corpo: il `422` dell'error handler il tipo della
  risposta non lo vede.
- Chi usa il client deriva i tipi delle risposte (`InferResponseType` di `hono/client`), non li
  scrive a mano: se una route cambia forma, smette di compilare chi mostra i dati.

## I test

- Le route con l'app in memoria: `app.request(…)` su `createApp`, con i finti di
  `apps/api/src/app.fixtures.ts` — repository e storage in memoria, una sessione finta.
- Il client in `packages/api-client`, contro l'app in memoria con il `fetch` iniettato: prova che i
  tipi combaciano con un'esecuzione vera, non solo con il compilatore.
- Il giro intero, da Better Auth al database, in `apps/api/src/app.integration.test.ts`.
