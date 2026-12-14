# Eventi

La guida di `events-agent`: eventi di dominio, outbox, worker e cron. I percorsi sono quelli della
sua riga in `docs/ARCHITECTURE.md` § I domini, e il disegno sta in `docs/ARCHITECTURE.md` § Eventi
e outbox.

## Il contratto

- Un evento è un fatto già accaduto, con il nome al passato (`ArticlePublished`) e un payload JSON
  di id e valori semplici: le date sono stringhe ISO.
- Si dichiara in `packages/domain-events/src/index.ts`: il payload in `DomainEventPayloads`, il tipo
  in `REGISTRY`, che il compilatore obbliga a tenere completo.
- Si pubblica con `publishEvent(writer, event)` di `apps/api/src/db/outbox.ts`, **dentro la
  transazione** della scrittura che lo genera. Un modulo non conosce l'outbox: dichiara un segnale
  che riceve la transazione (`AnnouncePublication` di `articles`), e la radice lo implementa con
  `publishEvent` (`apps/api/src/authors/publication.ts`).
- Si consegna **almeno una volta**: un gestore deve reggere lo stesso evento due volte, con una
  chiave unica, un upsert o un controllo del lavoro già fatto.

## I gestori

- Stanno in `apps/api/src/worker/handlers.ts`, in un `HandlerRegistry` per tipo. Un evento senza
  gestori si marca processato.
- Un gestore che lancia fa riprovare la riga dopo `retryAfterMs`, fino a `maxAttempts`
  (`outbox-schedule.ts`); all'ultimo tentativo la riga resta con `last_error` e finisce nel log
  con il prefisso `[outbox]`.
- Un gestore lento allunga la passata: sul cron il budget è `OUTBOX_BUDGET_MS`, sotto il minuto
  della schedulazione.

## Chi svuota l'outbox

- In sviluppo `pnpm run worker` (`apps/api/src/worker.ts`): un ciclo che riparte subito quando trova righe,
  aspetta un secondo quando non ne trova e allunga l'attesa solo sugli errori.
- Su Vercel `GET /cron/outbox`, ogni minuto da `apps/api/vercel.json`, con
  `Authorization: Bearer <CRON_SECRET>`. `exclusively` prende un lock di Postgres: una passata che
  si sovrappone alla precedente esce subito con `{ "ran": false }`.
- Un cron nuovo vuole la rotta in `cron-routes.ts`, la passata in `pass.ts` con una chiave di lock
  sua, la riga in `vercel.json` e il ciclo nel worker di sviluppo.

## I test

- `apps/api/src/worker/drain.integration.test.ts` lavora su una tabella `outbox` temporanea della sua
  connessione, così non tocca le righe degli altri test.
- I gestori con test unitari; la pubblicazione dentro la transazione con i test d'integrazione
  (`apps/api/src/db/outbox.integration.test.ts`, `apps/api/src/app.integration.test.ts`).

## Un evento nuovo

1. Il payload e la voce del registro in `packages/domain-events`.
2. Il segnale nel modulo che lo genera, e la sua implementazione nella radice con `publishEvent`.
3. Il gestore in `handlers.ts`, idempotente, con il suo test.
