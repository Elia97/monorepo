# Deploy e operazioni

La guida di `ops-agent`: deploy su Vercel, variabili d'ambiente, CI e compose. I percorsi sono quelli
della sua riga in `docs/ARCHITECTURE.md` § I domini; com'è fatto il deploy lo dice
`docs/ARCHITECTURE.md` § Il deploy, qui stanno i passi.

## Il modello

- **Tre progetti Vercel dallo stesso repository**, ognuno con la sua Root Directory: l'API
  (`apps/api`), il sito (`apps/web`) e il back office (`apps/backoffice`).
- **La produzione esce da `main`**, con l'integrazione git di Vercel: ogni merge pubblica i tre
  progetti, e ogni branch ha le sue preview. release-please, nei progetti, tiene il changelog e le
  versioni, e non decide che cosa va online.
- **La CI è il cancello**: `.github/workflows/ci.yml` lancia `pnpm run ci` con Postgres e RustFS come
  service, applica le migrazioni prima dei test e verifica la build delle tre app. Il ruleset di
  `scripts/bootstrap-github.sh` la rende obbligatoria per unire.
- **Postgres è Neon**, con il pooler per l'API e la connessione diretta per le migrazioni. **I file
  stanno su Vercel Blob**, che l'API sceglie quando trova `BLOB_READ_WRITE_TOKEN`.

## Procedure

L'ordine conta: prima il database, perché l'API all'avvio vuole lo schema; poi l'API, perché sito e
back office la chiamano; i domini per ultimi.

### 1. Il database

Un progetto Neon con Postgres 16, come il compose, nella regione delle funzioni. Con l'integrazione
Neon di Vercel, collegata al progetto dell'API, `DATABASE_URL` e `DATABASE_URL_UNPOOLED` arrivano da
sole; con un progetto Neon a parte, dal pannello Connect si prendono le due stringhe del ramo
principale: quella con il pooler (host con `-pooler`) e quella diretta.

### 2. Le migrazioni e il seed

Si lanciano dalla propria macchina, sul commit che si vuole pubblicare. Le stringhe stanno in un
file della radice, per esempio `.env.produzione`, con i permessi `600`: `.gitignore` esclude ogni
`.env*`. Le due variabili portano tutte e due la stringa **diretta**; solo righe `NOME=valore`,
senza commenti.

```bash
(
  while IFS= read -r r || [ -n "$r" ]; do [ -n "$r" ] && export "${r//\'/}"; done < .env.produzione
  for url in "$DATABASE_URL" "$DATABASE_URL_UNPOOLED"; do
    case $url in
      *.neon.tech/*) ;;
      *) echo "Una stringa non punta a Neon: niente migrazioni." >&2; exit 1 ;;
    esac
  done
  export NODE_OPTIONS='--network-family-autoselection-attempt-timeout=2000'
  pnpm run db:migrate
)
```

- **Le variabili della shell vincono sul `.env` della radice**, che migrazioni e seed leggono
  comunque: una stringa dimenticata non dà errore, e il comando lavora sul Postgres del compose. Per
  questo ci sono sempre tutte e due, e il ciclo controlla che puntino a Neon.
- **Il file si legge riga per riga, non con `set -a && . file`**: le stringhe di Neon finiscono con
  `?sslmode=require&channel_binding=require`, e una riga senza apici passata alla shell si ferma a
  quel `&`. `|| [ -n "$r" ]` tiene l'ultima riga salvata senza a capo.
- `NODE_OPTIONS` allunga i 250 ms che Node dà a ogni indirizzo quando apre una connessione: da WSL
  gli indirizzi IPv6 di Neon non si raggiungono, e una connessione lontana li supera.
- **drizzle-kit stampa «migrations applied successfully» qualunque database abbia davanti**: la
  migrazione si verifica su Neon, con una query sulla tabella o sulla colonna nuova.
- Il seed (`pnpm run db:seed`, con `SEED_PASSWORD` nel file) è per un ambiente di prova: crea
  `autrice@example.test` e tre articoli, e rilanciato non duplica. Con `NODE_ENV=production` si
  rifiuta, e la produzione parte senza.

### 3. Il progetto dell'API

1. Si importa il repository con Root Directory `apps/api`: preset Hono, il build è quello di
   `apps/api/vercel.json`. Lasciata a `./`, Vercel propone un progetto solo per tutte le app, che
   non è questo modello. Il nome proposto è quello del repository, e si corregge prima di confermare.
2. In Settings: Node.js 26.x. La regione delle funzioni il pannello non la mostra: si imposta con la
   CLI di Vercel, e vale dal deploy successivo.

   ```bash
   echo '{"resourceConfig":{"functionDefaultRegions":["fra1"]}}' |
     vercel api /v9/projects/<progetto-api> -X PATCH --input - --scope <team>
   ```
3. **Lo store**: in Storage, uno store Blob pubblico, collegato al progetto. Il collegamento imposta
   `BLOB_STORE_ID` e non `BLOB_READ_WRITE_TOKEN`: il token si copia dalla scheda `.env.local` del
   Quickstart dello store e si aggiunge a mano, come Secret.
4. Le variabili, in Production, **prima** del primo deploy:

   | Variabile | Valore |
   | --- | --- |
   | `ENABLE_EXPERIMENTAL_COREPACK` | `1`: senza, Vercel installa con un pnpm suo e non con quello di `packageManager` |
   | `DATABASE_URL` | la stringa con il pooler |
   | `DATABASE_URL_UNPOOLED` | la stringa diretta |
   | `BETTER_AUTH_SECRET` | nuova, `openssl rand -base64 32` |
   | `BETTER_AUTH_URL` | l'indirizzo dell'API, `https://api.<dominio>` |
   | `CORS_ORIGINS` | l'indirizzo del back office, `https://admin.<dominio>` |
   | `CRON_SECRET` | nuova, `openssl rand -base64 32`: Vercel la manda al cron come `Authorization: Bearer` |
   | `BLOB_READ_WRITE_TOKEN` | il token dello store, al punto 3 |

   `TZ` no: su Vercel è riservata, e il fuso è già UTC. `NODE_ENV` no: la imposta Vercel. Le `S3_*`
   no: con il token di Blob non si leggono.
5. **Il cron ogni minuto vuole il piano Pro.** Su Hobby Vercel accetta solo cron giornalieri, e il
   deploy con `* * * * *` fallisce («Hobby accounts are limited to daily cron jobs»): lì la
   schedulazione di `apps/api/vercel.json` diventa giornaliera, e un evento si consegna entro il
   giorno ([Usage and pricing](https://vercel.com/docs/cron-jobs/usage-and-pricing)).
6. Deploy da `main`. Il cron compare in Settings, Cron Jobs.

### 4. Il sito e il back office

| App | Root Directory | Variabili |
| --- | --- | --- |
| sito | `apps/web` | `ENABLE_EXPERIMENTAL_COREPACK=1`, `API_URL` = l'indirizzo dell'API |
| back office | `apps/backoffice` | `ENABLE_EXPERIMENTAL_COREPACK=1`, `VITE_API_URL` = l'indirizzo dell'API |

- Node.js 26.x su tutti e due, e la regione delle funzioni del sito con il comando del § 3.
- Su Vercel una variabile entra solo nei deploy successivi: un progetto importato senza variabili
  pubblica subito un primo deploy, da ripubblicare dopo averle impostate. `VITE_API_URL` in più
  entra nel bundle: senza ripubblicare, il back office chiama l'indirizzo vecchio.
- Il sito chiama l'API dal server, quindi non passa da CORS; il back office la chiama dal browser,
  con il cookie della sessione, ed è per questo che il suo indirizzo sta in `CORS_ORIGINS`.

### 5. I domini

In Settings, Domains, ogni progetto prende il suo nome **sotto lo stesso dominio**: il sito sul
dominio, l'API su `api.`, il back office su `admin.`. È quello che fa viaggiare il cookie della
sessione dal back office all'API. Sui sottodomini di `vercel.app` l'accesso al back office non regge,
perché `vercel.app` sta nella Public Suffix List e due progetti lì sono due siti diversi: il back
office si prova in locale, o sul suo dominio dopo il merge.

### 6. I controlli dal vivo

1. `curl -s https://api.<dominio>/health` risponde 200.
2. In Settings, Cron Jobs, il cron gira, e nei log ci sono le sue passate con status 200. La prima
   passata di un'istanza nuova i log la segnano come `error`: è l'avviso di `pg` sulle modalità SSL,
   scritto su stderr, non un errore della richiesta.
3. Dal back office ci si registra, la sessione resta aperta ricaricando, si scrive un articolo, gli
   si carica un'immagine e lo si pubblica.
4. Il sito mostra l'articolo con la sua immagine, e entro il minuto i log dell'API hanno la riga
   `[articoli]` del gestore dell'evento.

## Rollback

La produzione è viva e rotta:

1. Nel progetto rotto, Deployments, l'ultimo deploy di produzione buono, *Promote to Production*.
   Riusa la build com'era, e non cambia una riga di codice; i tre progetti tornano indietro ognuno
   per conto suo.
2. Si controlla come al § 6.
3. Si corregge in avanti, su un branch, con una PR.

**Lo schema non torna indietro**: Drizzle non ha migrazioni all'indietro, e una migrazione applicata
resta. Per questo una migrazione si scrive in modo che il codice di prima regga lo schema nuovo:
prima si aggiunge — una colonna con un default, una tabella —, e quello che il codice nuovo non usa
più si toglie in un rilascio successivo.

## Lo sviluppo e la CI

- **Il compose** (`docker-compose.yml`) accende Postgres e RustFS sulle porte di `.env.example`;
  `pnpm run storage:init` crea il bucket la prima volta. Un secondo compose sulla stessa macchina
  prende un nome di progetto suo e porte sue, con un override.
- **La CI** usa le stesse immagini come service del job e passa a `actions/ci` di officina la
  migrazione da applicare prima dei test (`migrate: db:migrate`). Una variabile nuova che un test o
  la build leggono va anche nell'`env` del job.
- **La versione di Node si cambia tutta insieme**: `.nvmrc`, che vale per la macchina e la CI;
  `engines.node` nella radice e nelle tre app; `target` in `apps/api/scripts/build-vercel.ts`;
  `@types/node`; `@astrojs/vercel`, che scrive il runtime delle funzioni del sito dal Node che
  costruisce, se lo conosce. Vercel legge `engines` dal `package.json` più vicino alla Root Directory,
  quindi quello della radice non arriva alle app, e lo fa vincere sull'impostazione del progetto. È
  fissato alla major (`26.x`): un intervallo aperto sale da solo alla major dopo.
- **Una variabile nuova** si aggiunge allo schema del suo `env.ts`, a `.env.example` con la sua
  ragione, alla tabella di questa guida e al progetto Vercel che la usa.
