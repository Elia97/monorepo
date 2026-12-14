# Web

La guida di `web-agent`: il sito pubblico in Astro, che legge gli articoli pubblicati dall'API. I
percorsi sono quelli della sua riga in `docs/ARCHITECTURE.md` § I domini.

## Com'è fatto il sito

Astro in SSR (`output: 'server'`), una richiesta all'API per ogni pagina servita. In
`apps/web/src/`:

- `pages/` — gusci: leggono i parametri, chiedono i dati alla lib e montano una vista dentro il
  layout. `index.astro` è l'elenco (`?page=`), `articoli/[id].astro` il dettaglio, `404.astro` la
  pagina non trovata.
- `views/` — il contenuto di una pagina, con i dati per props: `article-list.astro`,
  `article.astro`, `not-found.astro`. `components/` tiene i pezzi che due viste condividono.
- `layouts/main.astro` — il documento: `lang`, titolo, description, canonical, header.
- `lib/` — TypeScript senza markup: `articles.ts` parla con l'API, `site.ts` tiene nome e percorsi
  del sito (`articlePath`, `articlesPath`), `format.ts` date e sommari.

## Le regole

- **I dati arrivano dal client tipizzato**, `createApiClient` di `@monorepo/api-client`, mai da una
  `fetch` scritta a mano. I tipi delle risposte si derivano dal ritorno delle funzioni di
  `lib/articles.ts` (`ArticlePage`, `PublishedArticle`): le date arrivano come stringhe ISO.
- **Lo status si controlla prima del corpo.** Il `404` del dettaglio e il `422` di una `?page=` non
  valida diventano `null`, e la pagina risponde `new Response(null, { status: 404 })`: Astro rende
  allora `404.astro` con quello status. Ogni altro status è un errore, e fa un `500`. A validare la
  query è l'API, non il sito.
- **Il canonical lo decide la pagina**, passando `path` al layout: la query si scarta, tranne la
  pagina dell'elenco oltre la prima. `trailingSlash: 'never'` in `astro.config.mjs` tiene una forma
  sola per ogni URL. `404.astro` non passa `path`, e il canonical non c'è.
- **Le date si formattano con `formatDate`**, nel fuso di Roma: le funzioni di Vercel girano in UTC.
- **Gli stili**: `styles/globals.css` importa il tema di `@monorepo/ui` e scansiona `src/`. Un link
  con l'aspetto di un bottone è un `<a>` con `buttonVariants`, non il `Button` di React.
- **L'immagine dell'articolo** è il candidato LCP del dettaglio: `fetchpriority="high"` e mai
  `loading="lazy"`, con `aspect-video` a tenere lo spazio, perché l'API non dà le dimensioni.

## Le isole React

Un'isola si aggiunge quando serve interattività nel browser, non per abitudine: oggi il sito non ne
ha, e tutto il markup esce dal server senza JavaScript. L'integrazione di React è già in
`astro.config.mjs`, e `apps/web/test/container.ts` carica il suo renderer, così un'isola si rende
anche nei test.

## L'ambiente

`API_URL` arriva da `astro:env/server`, con lo schema in `astro.config.mjs`; il `.env` è quello
della radice del monorepo (`envDir`). Nei test il modulo virtuale non esiste, e
`apps/web/vitest.config.ts` lo sostituisce con `apps/web/test/stubs/astro-env-server.ts`, che ne
rispecchia il default.

## I test

- La lib accanto al file (`apps/web/src/lib/articles.test.ts`), con un `fetch` finto passato al
  client.
- Viste, componenti e pagine in `apps/web/test/`: Astro instrada ogni file sotto `src/pages/`, e un
  test lì diventerebbe una pagina. Si rendono con `renderToFragment` di `apps/web/test/container.ts`
  e si interrogano come DOM, non per sottostringa.
- Le pagine si provano con `vi.mock('@/lib/articles')`, in `apps/web/test/pages/pages.test.ts`:
  status 404, titolo e canonical. Restano fuori dalla copertura, che sul resto di `src/` è al 90%.
- Le viste ricevono i dati da `apps/web/test/fixtures/articles.ts`, nella forma che dà l'API.
