# Pubblicazione (Tappa 5, terzo passo)

Il gioco è un sito statico: si costruisce con `npm run build` (`dist/`) e si pubblica su **Freebuff Sites** (Cloudflare). Il progetto del sito si chiama `tennis-phone`, il suo id è in `sites.info.json`, il manifesto di pubblicazione è `sites.manifest.json` (worker `worker/index.js` che serve i file di `dist/`).

| Ambiente | Indirizzo | Stato (23/12) |
|---|---|---|
| Anteprima | https://tennis-phone-dicqqb-preview.freebuff.site | pubblicato, aggiornato il 23/12 con movimento e nuove viste |
| Produzione | https://tennis-phone-dicqqb.freebuff.site | non pubblicato: il 23/12 l'utente ha scelto di tenere per ora solo l'anteprima |

## Cosa contiene il sito

- `index.html`: il gioco per il PC (tre.js, modelli, audio, font).
- `controller.html`: la pagina del telefono (telecomando). Sul sito `/controller.html?room=…` risponde con un redirect 307 a `/controller?room=…`, che funziona: il parametro `room` resta.
- `fonts/`, `models/`, `audio/`, `assets/`: 116 file in tutto, circa 94 MB; il file più grande è `models/arena/arena-net.glb` (8,3 MB).
- I parametri dell'indirizzo sono gli stessi del gioco in locale: `?giocatori=2`, `?difficolta=`, `?superficie=terra|erba|indoor|outdoor`, `?qualita=bassa|media|alta`, `?vista=lontana|media|bassa|vicina|pov`, `?avvio=1`, `?stadio=0`, `?nomi=`, `?racchetta=`, …
- **Telefono**: il QR mostra l'indirizzo pubblico del sito (`https://…/controller.html?room=…`), quindi il telefono lo apre da qualunque rete. Servono HTTPS per i sensori di movimento e WebRTC: sul sito pubblicato c'è. L'accoppiamento passa dal servizio pubblico PeerJS.

## Come si aggiorna

1. `npm test` e `npm run build`.
2. Distribuire `sites.manifest.json` nell'ambiente di anteprima (nuovo `requestId` a ogni pubblicazione).
3. Controllare che l'anteprima sia pubblicata e aprirla.
4. Solo dopo il via libera dell'utente, pubblicare l'ambiente di produzione (stesso manifesto). Il 23/12 l'utente ha scelto di no: resta online solo l'anteprima.
5. Un sito di prova in locale non serve: il worker è solo `env.ASSETS.fetch(request)`; non è stato provato con `wrangler dev` perché wrangler non è nel progetto.

## Prove fatte sul sito pubblicato (23/12)

- `GET /` → 200 (la pagina carica `assets/main-B4DB4cpT.js` e `main-DQy-FVJR.css` del build di oggi); `/fonts/anybody-latin.woff2` → 200; `/models/stands/stands-racetrack.glb` → 200; pagina inesistente → 404.
- `/controller.html?room=abc-123` → 307 → `/controller?room=abc-123` → 200.
- Anteprima aperta in Chromium headless (1280×720, `?avvio=1&superficie=terra&vista=vicina&qualita=bassa`): font Anybody caricato, HUD e punteggio, pulsanti Lontana / Media / Bassa / Vicina / POV occhi / Replay / Qualità: bassa con «Vicina» attiva, riquadro Telefono con QR e indirizzo pubblico `…/controller.html?room=tp-jt6pmv7e`, nessun errore di rete (solo il solito `favicon.ico` 404).
- Pagina telefono aperta senza `room`: mostra il messaggio «Senza stanza», font caricati, nessun errore.
- I file di sviluppo (`window.cam`, `window.match`) non esistono nel sito pubblicato, come previsto.

## Non ancora provato

- Una partita vera con il telefono che inquadra il QR del sito pubblicato (telefono e PC su reti diverse): è la prova da fare appena la produzione è online.
- La pubblicazione in produzione (l'utente ha scelto di non farla per ora).

## File

- `sites.info.json`, `sites.manifest.json`, `worker/index.js`: configurazione del sito (già presenti dal 22/12).
- `docs/PUBBLICAZIONE.md` (questo file).
