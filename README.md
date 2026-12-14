# monorepo

Template per i progetti con un dominio da modellare, uso personale e freelance: un'API, un sito e un
back office in un repository solo. Per ogni progetto nuovo si riparte da qui invece di lavorare
dentro `monorepo` stesso. È il terzo template del sistema, con `vetrina` ed `ecommerce`, e non
scende da loro: nasce dalle Fondamenta di Ospitapp, senza il suo dominio.

**È specifico per Vercel, Neon e Vercel Blob**: tre progetti Vercel dallo stesso repository, la
produzione da `main`, Postgres su Neon e i file su Blob (`docs/guides/deploy-ops.md`).

Il metodo di lavoro — commit e PR, commenti, lingua, pianificazione, agenti verticali — non sta in
questo repository: è il plugin `metodo` e `metodo.md` del repository `Elia97/metodo`, che il sistema
di lavoro importa in ogni progetto. Questo file copre quello che succede *dentro* il repo.

## In locale

Con il Node di `.nvmrc` e Docker:

```bash
corepack enable && pnpm install
cp .env.example .env       # poi BETTER_AUTH_SECRET e SEED_PASSWORD, come dice il file
docker compose up -d --wait
pnpm run db:migrate && pnpm run storage:init && pnpm run db:seed
pnpm run dev               # API su :3000, sito su :4321, back office su :5174
```

`pnpm run worker`, in un altro terminale, svuota l'outbox: senza, gli eventi restano in coda. Nel
back office si entra con `autrice@example.test` e la password del seed. `pnpm run dev:stop` spegne il
compose. Gli script stanno in `package.json`, e `pnpm run ci` è il gate.

## Come nasce un progetto

Il flusso — cliente, brief, questioni, roadmap, offerta, cancello, trasferimento, milestone — è la
skill `nuovo-progetto` del sistema di lavoro, con il riferimento per stima e domande in
`risorse/conoscenza/avvio-progetto.md`. Qui ci sono solo i passi che avvengono dentro il repo, che la
skill richiama per nome. Il repo nasce **prima** dell'approvazione e non contiene niente di
commerciale: brief, decisioni, stima e verbali stanno nel sistema; qui si scrive solo
`docs/ROADMAP.md`, che arriva come impalcatura vuota di proposito.

### Alla creazione

1. Su GitHub, **«Use this template» → «Create a new repository»**, privato, sotto il tuo account e
   non nell'organizzazione del committente (non `git clone`, che si trascinerebbe dietro la storia
   di questo repo). L'account deve avere GitHub Pro prima del passo 8: con GitHub Free un repository
   privato non ha i ruleset, e senza quello su `main` la PR obbligatoria e il check `ci` restano una
   convenzione.
2. Clonalo nella cartella del progetto del sistema (`progetti/<id>/repo/`), poi `corepack enable &&
   pnpm install`: installa dipendenze e hook git (lefthook).
3. **Metti Dependabot in pausa.** Il primo giro è già partito: «Use this template» crea il commit
   iniziale con un push su `main`, e GitHub lancia subito Dependabot, un giro per voce di
   `.github/dependabot.yml`. La pausa è `open-pull-requests-limit: 0` sul gruppo `officina` e sulle
   due voci che non ne fanno parte (sulle voci del gruppo Dependabot lo rifiuta e scarta l'intero
   file). Poi **committa e pusha**, con release-please già sospeso (passo 4), perché GitHub legge quel
   file dal branch di default. Pushata la pausa, chiudi le PR del primo giro con `gh pr close <n>
   --delete-branch`. La Milestone 1 lo riattiva.
4. **Sospendi release-please prima del primo push**: `gh workflow disable release-please.yml`. Sul
   commit iniziale è già girato, perché il progetto non è un repository template, e non ha aperto
   niente solo perché «Initial commit» non ha un tipo rilasciabile. Si sospende lato GitHub e non
   nel file, così l'allineamento al template del passo 7 non trova una differenza spuria.
5. Nessuna riga di codice applicativo e niente `bootstrap-github.sh`: lo scaffold resta com'è, e il
   ruleset che quello script installa rifiuterebbe i commit diretti su `main` della fase di piano.

### Al cancello

6. Se il committente è un'agenzia e la sua organizzazione ha i ruleset sui repository privati
   (GitHub Team o Enterprise Cloud), trasferisci il repo all'organizzazione, aggiorna `origin` e
   verifica che l'app Vercel sia installata sull'organizzazione di destinazione. Con
   un'organizzazione su GitHub Free il repo resta sul tuo account, che ha GitHub Pro dal passo 1.
7. Riallinea lo scaffold al template corrente, che nel frattempo è cambiato: `git remote add
   template https://github.com/Elia97/monorepo.git`, `git fetch template`, `git diff HEAD
   template/main -- ':!docs' ':!README.md' ':!.github/dependabot.yml'`. Le storie sono scorrelate:
   si legge il diff e si riportano a mano le differenze che contano, non si fa merge.
8. `bash scripts/bootstrap-github.sh` da dentro il clone (serve `gh` autenticato): label di
   Dependabot, merge solo in squash, permessi delle Actions per release-please, e il ruleset su
   `main` (PR obbligatoria, `ci` come check richiesto, nessun push diretto). Si rilancia quando si
   vuole: ogni passo è idempotente. Non ricorrere ad `ADMIN_BYPASS=1`: su un progetto cliente rimette
   `ci` al rango di suggerimento.
9. Il secret `RELEASE_PLEASE_TOKEN`, con `gh secret set RELEASE_PLEASE_TOKEN`: un PAT fine-grained
   con `contents:write` e `pull_requests:write` sul repository. La CI non gira sulle PR aperte con il
   `GITHUB_TOKEN` di default, e senza il PAT la release PR non riceve mai il check `ci`. Poi
   `gh workflow enable release-please.yml`.
10. I tre progetti Vercel, il database e lo store, come dice `docs/guides/deploy-ops.md` §
    Procedure. Il cron ogni minuto dell'outbox vuole il piano Pro di Vercel.
11. **La Milestone 1 si scrive a mano** nella roadmap mentre si scrive il piano: il blueprint
    `foundations` del plugin è quello di `vetrina`. Porta il rebranding (§ Cosa tocca il
    rebranding, sotto), il primo modulo vero al posto degli articoli e il primo deploy, e riattiva
    Dependabot. `/metodo:milestone 1` la semina e `/metodo:pr <numero-issue>` implementa ciascuna
    delle sue issue: il rebranding passa da PR e commit rilasciabili, non da un lavoro a mano prima.
12. `.release-please-manifest.json` parte da `{".": "0.0.0"}`, che release-please legge come «non è
    ancora stato rilasciato niente»: la prima release PR propone `1.0.0` e resta aperta,
    aggiornandosi, finché non la si unisce. Il manifest arriva a `0.0.0` perché il template non si
    rilascia: in `release-please.yml` il job salta dove il repository è un template. Le release
    danno versione e changelog; che cosa va online lo decide `main`.

## Cosa tocca il rebranding

- **Lo scope `@monorepo/`**: nomi dei pacchetti, import, riferimenti nei `tsconfig.json`, il filtro
  di `apps/api/scripts/build-vercel.ts` e i gruppi degli import di `biome.json`. Si cambia in un
  colpo solo, poi `pnpm install` aggiorna il lockfile:

  ```bash
  git grep -l '@monorepo/' | xargs sed -i 's#@monorepo/#@<progetto>/#g' && pnpm install
  ```
- **`package.json#name` della radice**: trapela nel changelog che release-please genera.
- **I nomi dello sviluppo**: il `name` del compose, utente, password e database di Postgres, le
  chiavi di RustFS e il bucket `monorepo-media`. Stanno in `docker-compose.yml`, nell'`env` e nei
  service di `.github/workflows/ci.yml` e in `.env.example`, e i tre restano allineati.
- **I testi**: la prima riga di `CLAUDE.md`, il titolo del back office in
  `apps/backoffice/index.html`, il titolo e la descrizione del layout del sito, e questo README.
- **Il modulo d'esempio**: gli articoli si riscrivono nel primo modulo del progetto o si cancellano,
  con tutto ciò che li porta (`docs/guides/domain.md` § Un modulo nuovo). Finché nessun ambiente ha
  applicato le migrazioni, `apps/api/drizzle/` si rigenera da capo; dopo, ogni cambiamento è una
  migrazione nuova.

`git grep -n monorepo` dice che cosa resta.

## Cosa ti dà lo scaffold

- **L'API** (`apps/api`): Hono e Drizzle su Postgres, un monolite modulare con i confini verificati
  da Biome, dal compilatore e da fallow (`docs/ARCHITECTURE.md` § Le regole di confine). Better Auth
  con email e password, gli errori di dominio tradotti da un solo error handler, le variabili
  d'ambiente validate all'avvio, la porta dei file con RustFS in sviluppo e Blob in produzione.
- **L'outbox**: gli eventi scritti nella transazione che li genera, svuotati dal worker in sviluppo
  e da un cron su Vercel (`docs/ARCHITECTURE.md` § Eventi e outbox).
- **Il sito** (`apps/web`): Astro in SSR, con i dati dal client tipizzato e le isole React solo dove
  serve interattività.
- **Il back office** (`apps/backoffice`): React con TanStack Router e Query, accesso e registrazione
  con Better Auth, i componenti di `packages/ui`.
- **Il client tipizzato** (`packages/api-client`): i tipi delle route arrivano a sito e back office
  senza essere riscritti.
- **Il modulo d'esempio, gli articoli**: dal dominio alla pagina, passando per tutte le zone — chi
  scrive crea, modifica, pubblica e carica un'immagine dal back office, la pubblicazione è un evento
  nell'outbox, il sito mostra i pubblicati.
- **Il gate**: `pnpm run ci` con Biome, TypeScript, fallow, i controlli di officina e i test con la
  copertura al 90%; in CI con Postgres e RustFS come service. Commitlint e lefthook sui commit,
  Dependabot, release-please e `scripts/bootstrap-github.sh`.
- **I documenti**: `docs/ARCHITECTURE.md`, con la tabella dei domini che gli agenti del plugin
  leggono, una guida per dominio in `docs/guides/`, e `docs/ROADMAP.md` da riempire.

**Fuori, di proposito**: più tenant e ruoli, la verifica dell'email e il recupero della password,
l'invio di email, una seconda lingua, l'accesso social e i due fattori, il caricamento dei file
diretto dal browser. Li ha Ospitapp, e un progetto li aggiunge quando la sua roadmap li chiede.

## Strumenti di Claude Code

Questo repo non porta agenti, comandi né hook: li fornisce il plugin `metodo`, attivo a livello
utente in ogni cartella. Gli agenti del monorepo — dominio, persistenza, HTTP, eventi, sito, back
office, deploy — lavorano sui percorsi di `docs/ARCHITECTURE.md` § I domini e leggono la guida della
loro riga. Il `.claude/settings.json` tiene solo i permessi per chi apre la sessione qui dentro.

## Il lavoro di tutti i giorni

- Le issue di una milestone si seminano con `/metodo:milestone <N>`, e ognuna si implementa con
  `/metodo:pr <numero-issue>`: nessuno dei due committa, pusha o apre PR di sua iniziativa.
- Lo schema si cambia nei `schema.ts` dei moduli, poi `pnpm run db:generate`, si legge la
  migrazione, e `pnpm run db:migrate`.
- I test d'integrazione vogliono il compose acceso e migrato: `pnpm run test:integration` lancia
  solo quelli.

Le convenzioni `[HARD]` complete stanno in `metodo.md` del plugin; lo stack in `CLAUDE.md` e la
panoramica in `docs/ARCHITECTURE.md`.
