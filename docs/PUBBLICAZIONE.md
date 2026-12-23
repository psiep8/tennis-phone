# Pubblicazione (Tappa 5, terzo passo)

Il gioco è un sito statico: si costruisce con `npm run build` (`dist/`) e si pubblica su **Freebuff Sites** (Cloudflare). Il progetto del sito si chiama `tennis-phone`, il suo id è in `sites.info.json`, il manifesto di pubblicazione è `sites.manifest.json` (worker `worker/index.js` che serve i file di `dist/`).

| Ambiente | Indirizzo | Stato (23/12) |
|---|---|---|
| Anteprima | https://tennis-phone-dicqqb-preview.freebuff.site | pubblicato, aggiornato il 23/12 con 4 viste, stadi pieni, audio corretto e rete nuova (`main-lsWhDT9d.js`) |
| Produzione | https://tennis-phone-dicqqb.freebuff.site | non pubblicato: il 23/12 l'utente ha scelto di tenere per ora solo l'anteprima |

## Cosa contiene il sito

- `index.html`: il gioco per il PC (tre.js, modelli, audio, font).
- `controller.html`: la pagina del telefono (telecomando). Sul sito `/controller.html?room=…` risponde con un redirect 307 a `/controller?room=…`, che funziona: il parametro `room` resta.
- `fonts/`, `models/`, `audio/`, `assets/`: 116 file in tutto, circa 94 MB; il file più grande è `models/arena/arena-net.glb` (8,3 MB). I 14 modelli `models/stands/*.glb`, `arena/arena-stands.glb`, `stadium/seats-sf-arena.glb`, `arena/arena-net.glb`, `net/net-3dassets.glb` e `net/net-mint.glb` sono ancora nel sito ma non vengono più caricati in partita (tribune e rete sono in codice: `src/render/bowl.ts`, `src/render/net.ts`).
- I parametri dell'indirizzo sono gli stessi del gioco in locale: `?giocatori=2`, `?difficolta=`, `?superficie=terra|erba|indoor|outdoor`, `?qualita=bassa|media|alta`, `?vista=lontana|media|vicina|pov`, `?avvio=1`, `?stadio=0`, `?nomi=`, `?racchetta=`, …
- **Telefono**: il QR mostra l'indirizzo pubblico del sito (`https://…/controller.html?room=…`), quindi il telefono lo apre da qualunque rete. Servono HTTPS per i sensori di movimento e WebRTC: sul sito pubblicato c'è. L'accoppiamento passa dal servizio pubblico PeerJS.

## Come si aggiorna

1. `npm test` e `npm run build`.
2. Distribuire `sites.manifest.json` nell'ambiente di anteprima (nuovo `requestId` a ogni pubblicazione).
3. Controllare che l'anteprima sia pubblicata e aprirla.
4. Solo dopo il via libera dell'utente, pubblicare l'ambiente di produzione (stesso manifesto). Il 23/12 l'utente ha scelto di no: resta online solo l'anteprima.
5. Un sito di prova in locale non serve: il worker è solo `env.ASSETS.fetch(request)`; non è stato provato con `wrangler dev` perché wrangler non è nel progetto.

## Prove fatte sul sito pubblicato (23/12)

- Build di oggi: `assets/main-lsWhDT9d.js` e `main-DQy-FVJR.css`; `/audio/tennis.ogg` → 200, `audio/ogg`, 139.807 byte (lo sprite corretto in millisecondi). La rete nuova è in codice: la pagina non chiede più `arena-net.glb` né `net-3dassets.glb` (0 richieste, verificato in Edge headless dopo l'aggiornamento). Subito dopo il deploy, per pochi secondi, la copia in cache dell'HTML puntava ancora al file JS vecchio (404); al secondo controllo l'HTML serviva il file nuovo e nessuna richiesta è fallita.
- `/controller.html?room=abc-123` → 307 → `/controller?room=abc-123` → 200.
- Anteprima aperta in Edge headless (1280×720, `?avvio=1&superficie=terra&qualita=media`): pulsanti **Lontana / Media / Vicina / POV occhi** (nessuna Bassa), «Lontana» attiva, tribune nuove piene visibili, riquadro Telefono con QR e indirizzo pubblico `https://tennis-phone-dicqqb-preview.freebuff.site/controller.html?room=tp-…`, `/audio/tennis.ogg` scaricato (200). Dopo un clic e **Spazio** la pallina parte e compare la velocità in km/h, quindi partita e audio sono sbloccati. Nessuna risposta ≥ 400 nella seconda apertura (solo il solito `favicon.ico` 404 nella prima).
- I file di sviluppo (`window.cam`, `window.match`, `window.audio`) non esistono nel sito pubblicato, come previsto.

## Non ancora provato

- Una partita vera con il telefono che inquadra il QR del sito pubblicato: vedi la lista passo per passo in `docs/PROVA-TELEFONO.md`.
- La pubblicazione in produzione (l'utente ha scelto di non farla per ora).

## File

- `sites.info.json`, `sites.manifest.json`, `worker/index.js`: configurazione del sito (già presenti dal 22/12).
- `docs/PUBBLICAZIONE.md` (questo file).
