# Dominio

La guida di `domain-agent`: entità, value object, casi d'uso e invarianti dei moduli dell'API. I
percorsi sono quelli della sua riga in `docs/ARCHITECTURE.md` § I domini.

## Com'è fatto un modulo

Un modulo è una cartella di `apps/api/src/modules/` con quattro strati e una porta:

- `domain/` — i tipi e le funzioni pure del dominio, senza I/O e senza import dal resto del modulo.
  In `articles/domain/article.ts` stanno l'articolo, la bozza (`draftArticle`) e la pubblicazione
  (`publishArticle`), che rifiuta un articolo già pubblicato.
- `application/` — i casi d'uso e le porte che chiedono all'infrastruttura (`ports.ts`). Un caso
  d'uso riceve le dipendenze come argomenti — repository, `Clock`, storage — e non sa chi le
  implementa.
- `infrastructure/` e `http/` — gli adattatori, con le loro guide: `persistence.md` e `http.md`.
- `index.ts` — la porta: esporta solo ciò che la radice dell'API e le zone usano. Quello che non
  esporta non esiste per il resto del codice.

`shared` è il kernel: errori, id, orologio, validazione, formato delle immagini, porta dei file. Ci
va solo ciò che serve a più moduli, e non importa nessun modulo.

## Le regole

- **Le invarianti stanno nel dominio.** `publishArticle` lancia `ConflictError` su un articolo già
  pubblicato; il vincolo del database (`articles_published_at_check`) è una rete in più, non il
  posto della regola.
- **Gli errori sono le classi di `#modules/shared`**: `NotFoundError`, `ConflictError`,
  `ValidationError`, `UnauthenticatedError`, `ForbiddenError`. Un codice nuovo si aggiunge a
  `DOMAIN_ERROR_CODES`, e il compilatore chiede il suo status in `apps/api/src/app.ts`.
- **Il tempo arriva da un `Clock`**, mai da `new Date()` dentro un caso d'uso: i test fissano
  l'istante con `fixedClock`.
- **Gli id li genera l'applicazione**, con `newId()`.
- **Ciò che non appartiene a chi chiede risponde come ciò che non esiste**: `ownArticle` dà
  `NotFoundError` sull'articolo di un altro autore, così la sua esistenza non trapela.
- **Niente codice in previsione**: un caso d'uso nasce quando una route o un altro caso d'uso lo
  chiama.

## I test

- Il dominio con test unitari puri, accanto al file (`domain/article.test.ts`).
- I casi d'uso con i finti in memoria — `memoryArticleRepository` del modulo, `memoryMediaStorage`
  e `fixedClock` di `#modules/shared` — come in `application/articles.test.ts`. Una query non si
  prova con un finto: quello è un test d'integrazione (`persistence.md`).

## Un modulo nuovo

1. La cartella con gli strati che servono e `index.ts`.
2. Il dominio e i casi d'uso, con i loro test.
3. Lo schema e il repository (`persistence.md`), le route (`http.md`), gli eventi se servono
   (`events.md`).
4. La radice: il repository in `apps/api/src/compose.ts`, le route in `apps/api/src/app.ts`.

Gli articoli sono l'esempio: un progetto vero li riscrive o li cancella, insieme alla loro tabella
(con una migrazione nuova), alla zona `apps/api/src/authors/`, all'evento `ArticlePublished` e alle pagine
di web e back office che li mostrano.
