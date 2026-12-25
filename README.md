# Tennis Phone

Gioco di tennis 3D nel browser: il PC (collegato alla TV) mostra la partita, il telefono aperto dal codice QR è la racchetta.

## Cosa c'è
- `AGENTS.md`: le regole che Freebuff legge a ogni chat.
- `.agents/skills/`: 9 skill `tennis-*` scritte per questo progetto e 12 skill open source selezionate.
- `src/sim/`, `tests/`: fisica della palla e punteggio, con test automatici (`npm test`, serve Node 22.6 o successivo).
- `third-party-licenses/`: licenze delle skill di terzi.

## Avvio
1. Installa Node.js, poi `npm install -g freebuff`.
2. Scompatta il kit, apri il terminale nella cartella, esegui `npm test` e poi `freebuff`.
3. Scegli DeepSeek V4.1 Flash Fast e il livello di ragionamento più alto disponibile.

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
- `docs/MOVIMENTO-E-VISTE.md`: movimento avanti/indietro e con la sola tastiera (nessun autopilota senza telefono), le quattro viste (Lontana, Media, Vicina, POV) con i riferimenti video, comandi e prove.
- `docs/PUBBLICAZIONE.md`: Tappa 5, pubblicazione — sito su Freebuff Sites (anteprima pubblicata, produzione da confermare), come si aggiorna, prove fatte sul sito.
- `docs/COLPI.md`: i dieci colpi della Tappa 3, l'ordine con cui vengono scelti, `?rovescio=1|2`, gli screenshot in `docs/screenshots/strokes/`, le volée (F6), mira, potenza e tempismo con tastiera (F4) e telefono (F7), la stamina (F8). Movimento, scivolate e superfici (F9) in `docs/MOVIMENTO-E-VISTE.md`; il personaggio personalizzabile (F10) in `docs/PERSONAGGIO.md`.
- `docs/screenshots/17-punteggio.webp` e `18-punteggio-nomi.webp`: la placca del punteggio in stile TV (tempo, nomi, punti, colonne dei set con tie-break, riga del servizio); i nomi si scelgono con `?nomi=Luca,Giulia` (predefiniti TU e AVVERSARIO).
- `docs/VIDEO-RIFERIMENTO.md`: analisi dei tre video di riferimento (24–25/12): il punto intero da 19 colpi con HUD, regia e tempi (§1–§7), il traileralpha (§8: titoli, vetrina di 8 colpi con km/h, tre servizi, punto condensato) e «Three serves» a tempo di tamburo (§9: fasi del servizio, 211/180/157 km/h, rimbalzi 0,9/1,0/1,2 m).
- `docs/FLUSSO-TASK.md`: report di ieri e di oggi in ordine, coda unica dei task (Passi 1–12, dal Club Open alla rifinitura «ultra») con stato, file, prove, «fatto quando» e decisioni per il proprietario. Da leggere per prima cosa.
- `docs/PIANO-CONTINUAZIONE.md`: piano completo (25/12, commit `2078bef`): stato, tappe V1–V7 dal video, ordine di lavoro aggiornato (priorità: ambiente «Club Open», regia con telecamera non fissa, realtà) e specifiche di tutto quello che resta da fare (A3…F11).
- `docs/archivio/`: i due report del 24/12 archiviati con data (`2026-12-24-master-plan-unificato.md`, `2026-12-24-documento-unico.md`).
