# Kit di partenza: tennis con il telefono

## Cosa c'è
- `AGENTS.md`: le regole che Freebuff legge a ogni chat.
- `.agents/skills/`: 9 skill `tennis-*` scritte per questo progetto e 12 skill open source selezionate.
- `src/sim/`, `tests/`: fisica della palla e punteggio, con test automatici (`npm test`, serve Node 22.6 o successivo).
- `third-party-licenses/`: licenze delle skill di terzi.

Questo NON è ancora il gioco: è la base da cui farlo costruire.

## Avvio
1. Installa Node.js, poi `npm install -g freebuff`.
2. Scompatta il kit, apri il terminale nella cartella, esegui `npm test` e poi `freebuff`.
3. Scegli DeepSeek V4.1 Flash Fast e il livello di ragionamento più alto disponibile.

## Primi messaggi da copiare (uno per volta, chat nuova per ogni tappa)
1. `Leggi AGENTS.md e la skill tennis-architecture. Fai la tappa M0: progetto Vite + three.js, campo, palla con src/sim/ball.ts, colpo con la tastiera. Prima dimmi il piano.`
2. `Tappa M1: pagina controller, QR, PeerJS e riconoscimento dello swing (skill tennis-phone-link e tennis-swing-input). Dammi la lista delle prove da fare sul mio telefono.`
3. `Tappa M2: partita completa con punteggio, servizio e avversario IA (skill tennis-rules).`
4. `Tappa M3: personaggi animati e vestiti (skill tennis-characters).`
5. `Tappa M4: stadi, suoni e livelli di qualità (skill tennis-stadiums, tennis-audio, tennis-performance).`
6. `Tappa M5: due giocatori, menu per la TV, pubblicazione.`

Dopo ogni tappa: provala tu, descrivi cosa non va, e solo dopo passa alla successiva.

## Origine delle skill open source
- gamedev-skills/awesome-gamedev-agent-skills (Apache-2.0), commit 2edd54a2af72: threejs-scene-setup, threejs-gltf-loading, threejs-materials-lighting, web-game-playtest, game-feel, camera-systems, audio-design, performance-optimization, game-ai, game-ui-ux.
- CloudAI-X/threejs-skills (MIT), commit 208aaaf98346: threejs-animation, threejs-asset-pipeline.

Se una skill generica contraddice una `tennis-*` o AGENTS.md, vince quella del progetto.

## Asset 3D importati e documenti
- `assets/CREDITS.md`: crediti e licenze di tutti i modelli di terze parti.
- `docs/ASSETS.md`: palline, racchette, rete, sedia arbitro e stadio importati, con i parametri `?racchetta=`, `?avversaria=`, `?palla=`, `?sedia=sketchfab`, `?stadio=0`; e le superfici `?superficie=terra|erba|indoor|outdoor` con fisica, luci, ombre ed effetti.
- `docs/STADI-E-REPLAY.md`: piano per stadi e pubblico, slow motion, replay e registrazione video.
- `docs/QUALITA-E-SUONI.md`: Tappa 4 — livelli di qualità (bassa, media, alta, scelta automatica, tasto Q, `?qualita=`), suoni, correzioni agli stadi e consigli per la TV.
- `docs/DUE-GIOCATORI.md`: Tappa 5, primo passo — due giocatori con il proprio telefono (`?giocatori=2`, Posto 1 e Posto 2, pausa automatica se un telefono si scollega, come si gioca, prove da fare).
- `docs/MENU-TV.md`: Tappa 5, secondo passo — menu per la TV all'avvio e a fine partita (1 o 2 giocatori, difficoltà, superficie, qualità; tasti sul telefono per rigiocare senza toccare il computer; `?avvio=1`).
- `docs/MOVIMENTO-E-VISTE.md`: movimento avanti/indietro e con la sola tastiera (nessun autopilota senza telefono), le cinque viste (Lontana, Media, Bassa, Vicina, POV) con i riferimenti video, comandi e prove.
- `docs/PUBBLICAZIONE.md`: Tappa 5, pubblicazione — sito su Freebuff Sites (anteprima pubblicata, produzione da confermare), come si aggiorna, prove fatte sul sito.
- `docs/COLPI.md`: i dieci colpi della Tappa 3, l'ordine con cui vengono scelti, `?rovescio=1|2` e gli screenshot in `docs/screenshots/strokes/`.
- `docs/screenshots/17-punteggio.webp` e `18-punteggio-nomi.webp`: la placca del punteggio in stile TV (tempo, nomi, punti, colonne dei set con tie-break, riga del servizio); i nomi si scelgono con `?nomi=MURRAY,WANDER` (predefiniti TU e AVVERSARIO).
