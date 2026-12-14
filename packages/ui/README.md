# @monorepo/ui

Componenti React condivisi fra `apps/web` (isole in Astro) e `apps/backoffice` (SPA Vite).
È un pacchetto **shadcn/ui**: i componenti non arrivano da una dipendenza, li genera il CLI
come sorgente dentro `src/components/ui/`, e da lì sono codice nostro come tutto il resto —
formattato da Biome, coperto dai test, sotto gli stessi gate.

## Aggiungere un componente

Il CLI (`pnpm dlx shadcn@latest add <nome>`) si ferma prima di scrivere: vuole che gli alias
`lib`, `hooks` e `utils` di `components.json` si risolvano, e qui non esistono, perché `cn`
arriva dal pacchetto omonimo. Il sorgente si prende allora dal registro dello stile,
`https://ui.shadcn.com/r/styles/base-nova/<nome>.json`, e si scrive in `src/components/ui/`.
Poi vanno fatte due cose a mano: riesportarlo da `src/index.ts`, che è la porta del pacchetto, e
scrivergli un test — la soglia di copertura è globale e vale anche qui.

### Due import che il tema non ha ancora

`shadcn/tailwind.css` porta le custom variant (`data-open:`, `data-checked:`) e utility come
`scroll-fade` e `shimmer`; `tw-animate-css` porta `animate-in`. `Button`, `Input` e `Textarea`
non usano niente di tutto questo, quindi non sono installati. Il primo `dialog`, `accordion` o
`popover` li pretende: vanno aggiunti allora, come dipendenze e come `@import` in cima a
`globals.css`. Senza, quei componenti si montano ma non si animano — e non lo dice nessun errore.

**Un componente alla volta, quando serve.** Generarne dieci in previsione riempie il repo di
codice che nessuno importa, e `fallow` lo segnala a ragione.

## Base UI, non Radix

Lo stile è `base-nova`, il default del CLI, che poggia su `@base-ui/react` invece che su Radix.
La ragione è che è ciò che `shadcn add` produce senza flag: chi aggiunge un componente fra sei
mesi ottiene qualcosa di coerente con quello che c'è, senza doversi ricordare `--base radix`.

Una conseguenza si vede subito nel `Button`: Base UI gli dà `type="button"` di default, mentre
in HTML dentro un `<form>` varrebbe `submit`.

## Il tema

`src/styles/globals.css` porta le variabili di shadcn su Tailwind v4 — palette `neutral`,
`--radius: 0.625rem`, blocco `.dark` — e le app lo importano da `@monorepo/ui/globals.css`.
Il font non c'è di proposito: il CLI mette Geist, ma la scelta tipografica è una decisione di
prodotto e non appartiene a questo pacchetto. Senza dichiarazione vale il default di Tailwind.
