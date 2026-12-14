# Back office

La guida di `backoffice-agent`: rotte, query, componenti condivisi. I percorsi sono quelli della sua
riga in `docs/ARCHITECTURE.md` § I domini.

## Le rotte

- Sono file in `apps/backoffice/src/routes/`, e il plugin di Vite ne genera `apps/backoffice/src/routeTree.gen.ts`: non si modifica
  a mano, si rigenera con `pnpm --filter @monorepo/backoffice build`.
- `__root.tsx` porta nel contesto il `QueryClient` e le due pagine di riserva, quella non trovata e
  quella d'errore. `sign-in.tsx` e `sign-up.tsx` stanno fuori dal layout protetto.
- `_authenticated.tsx` è il layout protetto: in `beforeLoad` legge la sessione con `sessionQuery` e,
  se manca, rimanda a `/sign-in` con `redirect` uguale all'indirizzo di partenza. Quello che restituisce,
  `{ session }`, arriva alle rotte figlie con `Route.useRouteContext()`.
- **Lo stato condivisibile vive nell'URL**, non in uno stato React: il filtro degli articoli è
  `?status=`. `validateSearch` dichiara forma e default con zod, mai i limiti, che restano all'API;
  un valore sconosciuto ricade sul default con `.catch`.
- `redirect` accetta solo un percorso interno (`redirectPath` di `apps/backoffice/src/lib/auth.ts`): un indirizzo
  esterno nella query string non deve diventare un rimbalzo verso un altro sito.

## Query e mutation

- I dati del server passano solo da TanStack Query; niente store globale. Le chiamate stanno in
  `apps/backoffice/src/lib/<argomento>.ts`, con il client tipizzato di `apps/backoffice/src/lib/api.ts`, e ne escono `queryOptions`
  e funzioni di scrittura.
- I tipi delle risposte si derivano dal chiamante (`Awaited<ReturnType<typeof fetchArticle>>`), quelli
  dei corpi dalla route (`Parameters<typeof mine.$post>[0]['json']`): se l'API cambia forma, smette
  di compilare chi mostra i dati.
- Il loader della rotta precarica con `ensureQueryData` e il componente legge con `useSuspenseQuery`.
- Dopo una scrittura la risposta entra nella cache con `setQueryData`, e la lista si invalida
  (`useArticleSaved`): nessuna rilettura del dettaglio appena salvato.
- L'accesso, la registrazione e l'uscita svuotano la cache con `removeQueries`: i dati di una sessione
  non passano alla successiva.

## Gli errori

- `expectStatus` di `apps/backoffice/src/lib/failure.ts` controlla lo status prima di leggere il corpo. Un `422` con
  `issues` diventa `ValidationFailure`, un `404` la pagina non trovata del router, il resto un errore
  con lo status.
- `fieldErrors` porta le `issues` sui campi per nome: `Field` e `TextareaField` di
  `apps/backoffice/src/components/field.tsx` mostrano il messaggio sotto il campo, con `aria-invalid` e
  `aria-describedby`. Un errore che non riguarda i campi va in un `role="alert"`; l'esito riuscito in
  un `role="status"`, presente nella pagina anche quando è vuoto.
- I form seguono gli attributi del browser: `required`, `type="email"`, `autocomplete` (`username`,
  `current-password`, `new-password`). Il pulsante si disabilita solo mentre la richiesta è in corso.

## I test

- Accanto a ciò che provano, in `apps/backoffice/src/**/*.test.ts(x)`, con happy-dom. `apps/backoffice/test/setup.ts` sostituisce
  `fetch` prima che Better Auth crei il suo client.
- `stubFetch` di `apps/backoffice/test/fetch.ts` risponde per metodo e percorso, e `requests` restituisce i corpi
  mandati. Una richiesta non prevista fa fallire il test.
- `renderRoute` di `apps/backoffice/test/router.tsx` monta il router vero in memoria, con la sessione già nella
  cache: si prova ciò che dipende dall'instradamento, redirect e query string compresi.
- La copertura sta al 90% per `apps/backoffice/src/**`, tranne `main.tsx` e `routeTree.gen.ts`.
