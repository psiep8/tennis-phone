# Tennis Phone — report in ordine e flusso dei task (25/12/2026)

Stato di partenza: commit `2078bef` (25/12, 16:31). `npm test` 205/205; `npm run build` pulito.

Questo documento è la porta d'ingresso unica: dice **in che ordine si programma** e **quali report valgono**. Le specifiche di dettaglio restano in `docs/PIANO-CONTINUAZIONE.md` (Parte V, tappe V1–V7; Parti A–D) e in `docs/VIDEO-RIFERIMENTO.md` (§1–§11).
C'è **una sola sessione**: le indicazioni vecchie su un «altro processo» non valgono più. Si lavora qui, una tappa alla volta.

## 1. Report in ordine (dal più vecchio al più recente)

| Data | Report | Cosa contiene | Vale? |
| --- | --- | --- | --- |
| 22–23/12 | `docs/ASSETS.md` | Asset 3D, superfici, spalti, pubblico, rete, arredi, misure fps | Consultazione |
| 24/12 | `docs/BASELINE.md` | Baseline grafica (tappa 0) e misure di riferimento | Consultazione |
| 24/12 | `docs/STADI-E-REPLAY.md` | Piano stadi, pubblico, replay, registrazione video | In parte superato da V5/V3/V4; resta per gli strumenti |
| 24/12 | `docs/QUALITA-E-SUONI.md` | Livelli di qualità, suoni sintetizzati, correzioni stadi | Fatto; i suoni veri sono in R5 |
| 24/12 | `docs/COLPI.md` | Colpi, volée (F6), mira/potenza/tempismo (F4, F7), stamina (F8) | Fatto |
| 24/12 | `docs/MOVIMENTO-E-VISTE.md` | Movimento, 4 viste, scivolate e superfici (F9) | Fatto |
| 24/12 | `docs/DUE-GIOCATORI.md` | Due giocatori con due telefoni, pausa automatica | Fatto |
| 24/12 | `docs/MENU-TV.md` | Menu TV, pausa, parametri | Fatto; i resti sono in F1 |
| 24/12 | `docs/PUBBLICAZIONE.md` | Sito pubblicato e come si aggiorna | Fatto (produzione da confermare) |
| 24/12 | `docs/PROVA-TELEFONO.md` | Lista di prova con telefono vero | Da usare per le prove |
| 24/12 → 25/12 | `docs/PERSONAGGIO.md` | A1, A2, A3: mani, presa, mira, rovescio a due mani, revisione della mira | Fatto fino a `2078bef`; resti A3 nel Passo 7 |
| 24/12 (archivio) | `docs/archivio/2026-12-24-master-plan-unificato.md` | Master plan funzioni + realismo: superfici, ambiente, persone, audio, criteri | Storico; riferimento per i dettagli realistici |
| 24/12 (archivio) | `docs/archivio/2026-12-24-documento-unico.md` | Documento unico delle cose da fare al commit `3778533` | Superato da `PIANO-CONTINUAZIONE.md` |
| 25/12 | `docs/VIDEO-RIFERIMENTO.md` | Analisi dei 3 video: tempi, colpi, HUD, regia, ambiente, audio, numeri | Attivo: riferimento per V1–V7 |
| 25/12 | `docs/PIANO-CONTINUAZIONE.md` | Piano completo: stato, ordine, specifiche V1–V7 e A–D | Attivo: specifiche |
| 25/12 | `docs/FLUSSO-TASK.md` | Questo documento: report in ordine e coda dei task | Attivo: ordine |

**In caso di dubbio**: per l'ordine vince questo documento; per il cosa fare vince `PIANO-CONTINUAZIONE.md`; per i fotogrammi e i numeri del riferimento vince `VIDEO-RIFERIMENTO.md`; per A1–A3 vince `PERSONAGGIO.md`.

## 2. Regole del flusso

1. **Una tappa alla volta**: parti dalla prima riga ⬜ della coda. Non aprire due passi insieme.
2. **Prima di scrivere**: elenca i file che tocchi e come verifichi. Carica la skill `tennis-*` giusta. Controlla `git status` e `git log`.
3. **Dopo**: `npm test`, poi `npm run build`; se serve, screenshot o video affiancati al riferimento; fps, triangoli, chiamate e MB prima/dopo.
4. **Non indebolire i test**: `ball.ts` e `scoring.ts` si estendono. Costanti in `src/config.ts`.
5. **Niente cartone**: persone, racchette e pubblico vengono da modelli esterni realistici; licenza in `assets/CREDITS.md`. Niente nome «Tennis Ultra» né loghi del video.
6. **Una sessione**: nessun file riservato a un altro processo. A fine tappa aggiorna lo stato qui (✅ e data) e, se cambia, in `PIANO-CONTINUAZIONE.md`.
7. **Se serve un telefono o una TV veri**, scrivi la lista di prova e di' in chiaro cosa non hai potuto verificare.
8. **Chiedi al proprietario solo per le decisioni elencate** (budget GLB, venue, HUD, regia, replay, trailer, asset con account o licenza incerta).

## 3. Coda in un colpo d'occhio

| Passo | Task | Stato | Decisione necessaria |
| --- | --- | --- | --- |
| 1 | V5 + G4 + G6 — Club Open, cemento/rete/righe/palla, luce e aspetto TV | ⬜ prossimo | Budget GLB; Grande catino o entrambi |
| 2 | V3 + R4 — regia automatica larga/spalla e camere | ⬜ | Regia automatica default |
| 3 | A7 — pubblico, raccattapalle, giudici, arbitro veri | ⬜ | Budget GLB |
| 4 | V1 + V2 — nomi dei colpi, statistiche e HUD di trasmissione | ⬜ | HUD TV |
| 5 | V4 + R2 — ritmo del punto, stacco al nero, replay, esultanza | ⬜ | Replay del punto intero |
| 6 | A4 + A5 + F5 — rotazione palla, velocità, servizio | ⬜ | — |
| 7 | A3 (chiusura) + R1 + A6 — colpi, footwork, spazio | ⬜ (A3 in parte fatto) | — |
| 8 | G5 → G1 → G2 — esterno, terra, erba | ⬜ | — |
| 9 | R5 → R6 → R7 → R3 — suoni, segni, POV, challenge | ⬜ | — |
| 10 | F1 → F2 → F3 → F11 — menu, formati, comandi, stile | ⬜ | — |
| 11 | V6 + V7 — numeri, confronto finale, prestazioni, dieta GLB | ⬜ | Trailer/filmati |
| 12 | Rifinitura «ultra» + resti A2 (volti, abiti) | ⬜ | Budget GLB/Blender |

## 4. Dettaglio dei passi

### Passo 1 — V5 + G4 + G6: Club Open, materiali, luce — ⬜ PROSSIMO

**Cosa fare, in ordine**
1. Chiedi al proprietario le due decisioni del Passo 1 (budget GLB e Grande catino/Club Open).
2. **V5**: nuova descrizione `CLUB` in `src/render/venues/hard.ts` con `venue.ts`, `bowl.ts`, `courtsideKit.ts`, `backdrop.ts`, `nature.ts`. Cemento blu con contorno verde scuro; teloni verdi alti con scritte bianche nostre («TENNIS PHONE», «FAIR PLAY», «CLUB»); recinzione alta a maglia con pali; pini e alberi alti dietro; casetta dal tetto verde; cielo azzurro con nuvole; sole pieno con ombre nette e macchie delle fronde sul campo; ombrelloni bianchi; panchine in legno con borse, frighetti, asciugamani; tabellone fisico su palo sincronizzato. Nessuna tribuna. Le persone (2 raccattapalle in ginocchio ai pali, raccattapalle al fondo, giudici seduti, 4–10 spettatori dietro il telone) arrivano con A7 (Passo 3).
3. **G4**: cemento acrilico con grana di sabbia fine (normal), ruvidità non uniforme, strisciate di gomma; indoor con riflessi morbidi; rete con corde sottili, texture con trasparenza e mipmap, nastro bianco con pieghe, cinghia centrale, pali veri; palla con feltro e cucitura da vicino, scia breve, opzione «Palla: reale 6,7 cm | grande 12 cm».
4. **G6**: sole allineato all'HDRI; ombre a cascata (CSM di three.js) più ombra a contatto; occlusione ambientale (N8AO), postprocessing e SMAA; tone mapping e correzione colore per stadio; bloom leggero; profondità di campo solo nei replay. Non duplicare quello che c'è già in `src/render/aaa.ts` (ombra a contatto, antialiasing temporale, scia).

**File**: `src/render/venues/hard.ts` (nuova `CLUB`), `venue.ts`, `bowl.ts`, `courtsideKit.ts`, `backdrop.ts`, `nature.ts`; texture nostre per teloni, maglia e tabellone; modelli nuovi solo CC0/CC BY e in `assets/CREDITS.md`; `src/config.ts`.
**Prove**: schermate `diretta` e `spalla` affiancate ai fotogrammi del video a 0,5 s, 8,5 s, 24,5 s; 60 fps in alta sul PC di prova; triangoli, chiamate e MB prima/dopo; `tests/venue.test.ts` aggiornato senza togliere copertura alle altre venue; `tests/diet.test.ts` non si cambia senza decisione; controllare `sky.test.ts` e `courtside.test.ts`.
**Fatto quando**: a colpo d'occhio il campo è quello del video (colori, teloni, alberi, ombre, arredi, tabellone); le persone arrivano con A7.
**Decisioni**: budget GLB (`tests/diet.test.ts`: 40–65 file, < 1,25 MB l'uno, < 10 MB in tutto) per Club Open/raccattapalle/completi; «Club Open» sostituisce il «Grande catino» o restano entrambi (`?stadio=catino`).

### Passo 2 — V3 + R4: regia automatica e camere — ⬜

**Cosa fare, in ordine**
1. **V3**: nuovo modulo puro `src/render/director.ts` con `chooseLiveCamera(state) → 'diretta' | 'spalla'` e isteresi (nessun cambio più spesso di ~0,8 s, valutazione su colpi ed eventi). `diretta`: servizio, palla alta (> ~2,1 m), giocatore a rete, punto morto/fine punto. `spalla`: scambio dal fondo. Regole tarabili in `config.ts` (`DIRECTOR`). Nel video: larga 0–7,0 s; spalla 7,0–21,1 s; larga 21,1–25,5 s; spalla 25,5–28,0 s; larga 28,0–30,4 s.
2. Calibrare le due camere sui fotogrammi: `diretta` ≈ posizione «media» attuale (−24; 7,5; 0, fov 36°) ma con base vicina in basso (~83% dell'altezza) e campo largo ~68% dello schermo; `spalla` ≈ «vicina» (dietro il giocatore, ~2 m di altezza, fov ~44–46°), giocatore grande ~1/3 del fotogramma.
3. La regia automatica è il default (`?regia=tv`); `?regia=manuale` e i tasti `1`–`4`/`C` riportano alle viste fisse; chip «Diretta TV» solo in `diretta`.
4. **R4**: inquadrature replay in `applyReplayCamera` (`src/render/cameras.ts`): `lato` (bassa a bordo campo, fuori dalla riga laterale, 1,2–1,6 m, segue l'azione), `dietro` (altezza occhi dietro l'avversario), `primoPiano` (davanti al vincitore, ~2,5–3 m, mezza figura, leggero avvicinamento). Ricalibrare `spalla`/`court`. Altre camere dei video 2–3: bassa dietro il servitore in controluce, lato con teleobiettivo (mezzo busto), dietro l'avversario a rete, larga alta dietro il fondo, aerea del circolo per i titoli.
5. Vista «Vicina» manuale: usare la misura di `PIANO-CONTINUAZIONE.md` R4 — posizione fissa (−32,6; 8,9; 0), guarda (−3; 0; 0), fov 18,9°, rotazione ±3,9°, zoom +4,5% ~2 m dietro la linea, bersaglio 0,25 s dopo il colpo avversario, tre filtri in cascata con costante 0,28 s. Media e lontana: ferme a metà campo, filtro più lento (0,45 s).

**File**: `src/render/director.ts` (nuovo), `src/render/cameras.ts`, `src/config.ts`, `src/main.ts`, `index.html`/`src/style.css` (chip).
**Prove**: nuovo `tests/director.test.ts` (servizio → diretta; scambio basso → spalla; pallonetto → diretta; volée/gioco a rete → diretta; punto → diretta; isteresi); test camere esistenti aggiornati solo per le nuove inquadrature; clip di 30 s e screenshot affiancati a 0,5 s, 8,5 s, 22,0 s, 24,5 s del video.
**Fatto quando**: i tagli cadono negli stessi momenti del video e le due camere inquadrano il campo come i fotogrammi di riferimento.
**Decisione**: regia automatica larga/spalla come default, con le viste manuali sui tasti `1`–`4`.

### Passo 3 — A7: persone a bordo campo — ⬜

**Cosa fare, in ordine**
1. Rigenera l'atlante con **tutte** le oltre 20 persone già presenti: 5 angoli, variazioni di colore degli abiti, posti vuoti, altezze diverse; atlante 2048 o 4096.
2. Modelli e animazioni esterni: Microsoft Rocketbox (MIT) per pubblico animato, arbitro e giudici (controllare quali clip ci sono per seduti e applausi); Free mocap pack 04 (licenza non indicata: controllare); Mocap Online solo se si compra. Per distanza: prime 3–5 file con scheletro (20–40 varianti: guardano la palla, applaudono, si alzano, bevono, telefono, ventaglio); file medie con animazione leggera o cotta in texture; lontano impostor con almeno 2 pose. Istanze animate con `@three.ez/instanced-mesh` (MIT). Nessuna fila perfetta.
3. Pubblico: segue la palla con la testa, tace al servizio, esplode sui punti importanti; stesso stato di R5.
4. Arbitro sul seggiolone (segue la palla, microfono, annuncia il punteggio, scende a controllare il segno); giudici di linea (mani sulle ginocchia, braccio teso per «fuori», palmi giù per «buona»); raccattapalle (2 in ginocchio ai pali a rete, 4 agli angoli; scattano, prendono, fanno rotolare, porgono, asciugamano); modelli proporzionati da ragazzo in divisa con scheletro (MPFB2 regola l'età). Prima per il Club Open, poi per le altre venue.

**File**: modelli/animazioni in `public/models/...`, `assets/CREDITS.md`, `src/render/venues/courtsideKit.ts`, atlante pubblico, eventuale modulo istanze, `tests/courtside.test.ts`, `tests/diet.test.ts` (solo dopo decisione).
**Prove**: fermo immagine senza due vicini identici, nessuno immobile come una statua, da lontano niente coriandoli; fps invariati; confronto con §5 del video.
**Fatto quando**: in un fermo immagine non si trovano due vicini identici, nessuno è fermo, e da lontano non sembrano coriandoli.
**Decisione**: budget GLB (stessa del Passo 1).

### Passo 4 — V1 + V2: nomi, statistiche, HUD di trasmissione — ⬜

**Cosa fare, in ordine**
1. **V1**: nuovo `src/sim/shotName.ts` puro con `shotName(ctx)`, `shotTag(ctx)`, `qualityBars(q)`, `spinRpm(w)`. `ctx`: stroke, shot, serve, side, opponentAtNet, movingSpeed, backhand (1|2), targetZ (per Lungolinea/Incrociato). Nomi completi e tipi brevi come in `PIANO-CONTINUAZIONE.md` V1; tacche 1–5 con soglie in `config.ts` (es. ≤0,2 / 0,4 / 0,6 / 0,8 / oltre).
2. Estendere l'evento `hit` di `MatchEvent` con i campi nuovi (`stroke`, `shot`, `name`, `tag`, `spinRpm`, `bars`) senza togliere quelli esistenti; aggiungere a `MatchState` l'ultimo colpo. `ball.ts` e `scoring.ts` non si riscrivono.
3. **V2** (seguire `DESIGN.md` e §3 del video):
   - placca (`#scoreboard`): due righe, pallino del servitore, tre colonne Set · Game · Punti, cella punti blu (`#2f6fc4`); togliere dalla TV orologio, barra stamina e riga «Servizio» (restano sul telefono; `scoreTexts`, `feedbackForMatchEvent`, `scoreboardNames` restano invariati per test e telefono);
   - chip «Diretta TV» in alto a destra, solo con la camera larga (V3);
   - scheda del colpo in basso a sinistra (`#shot-card`): numero (giallo-palla per Posto 0/vicino, carta chiara per Posto 1/lontano), titolo, sottotitolo «blu, vicino» / «bianco, lontano» (colore maglia e metà campo; «replay al rallentatore» nei replay); compare con lo swing, resta fino allo swing successivo, sparisce a punto deciso;
   - scheda statistiche in basso a destra (`#shot-stats`): km/h grande, giri/min col punto migliaia (`2.192`), «NOME · tipo», 5 tacche (1–5 piene); si aggiorna all'evento `hit`;
   - banner del punto in alto al centro (`#point-banner`): «Vincente» + pastiglia blu «Punto NOME»; tempi in V4;
   - barra comandi (`#bottombar`), suggerimenti e riquadro QR nascosti in partita (tasto `H` o `?comandi=1` per mostrarli; QR solo in collegamento e in pausa telefono). I messaggi «Perfetto!/Presto!/Tardi!» non compaiono più al centro TV (restano sul telefono); la barra potenza si mostra solo mentre si carica un colpo da tastiera, in basso. Fuori partita si può usare lo stile dei titoli del trailer (§8).

**Decisione**: confermare placca a 3 colonne senza orologio/stamina/servizio sulla TV e barra comandi nascosta in partita (tasto `H`).
**File**: `src/sim/shotName.ts` (nuovo), `src/sim/matchTypes.ts`, `src/sim/match.ts` (solo aggiunte), `src/sim/matchShots.ts`/`ai.ts` se serve il contesto, `src/ui/hud.ts`, `index.html`, `src/style.css`, `DESIGN.md`, `src/main.ts` (collegamenti), `src/config.ts`.
**Prove**: nuovo `tests/shotName.test.ts` (tutti i nomi e i tipi; tacche ai confini; giri/min da `ball.w`: topspin 260 rad/s ≈ 2.483, piatto 60 ≈ 573, pallonetto 120 ≈ 1.146; l'evento `hit` porta nome, tipo, giri/min e tacche; determinismo); `tests/hud.test.ts` esteso con le funzioni pure nuove; schermate 1280×720 confrontate con il video a 0,5 s, 24,5 s, 28,6 s; nessun test tolto o indebolito.
**Fatto quando**: in partita la TV mostra solo placca, chip, scheda colpo, scheda statistiche e banner, nelle stesse posizioni e con gli stessi pesi del video.

### Passo 5 — V4 + R2: ritmo del punto, stacco al nero, replay, esultanza — ⬜

**Cosa fare, in ordine**
1. **Anello storia**: da 1200 passi (5 s) a ~36 s (8640 passi a 240 Hz) in array tipizzati, con i dati già registrati (`Rec`) più `shot`/`stroke` e i riferimenti agli eventi `hit`; memoria < 3 MB; registrare elenco colpi (`t`, giocatore, indice passo, dati scheda), indice del colpo decisivo, punteggio prima/dopo.
2. **Timeline pura** (`src/ui/pointShow.ts` o `src/sim/pointShow.ts`): `buildPointShow(pointEndT, lastContactT)` con i tempi del video: scheda colpo nascosta e camera `diretta` a +1,1 s dal contatto decisivo; «Vincente» e punteggio a +1,5 s per 2,0 s; stacco al nero 0,2 s; replay di 2–3 colpi scelti (il decisivo più i più spettacolari) da 3,7–4,6 s a 0,35× (finestra registrata ~1,3–1,6 s: da −0,5 s prima del contatto a +0,8 s dopo), inquadrature `lato`, `dietro`, `diretta`, scheda colpo con «replay al rallentatore»; punti brevi (< 4 colpi): una sola clip; esultanza in primo piano 1,8 s (`primoPiano`, `Mood = 'celebrate'`), dissolvenza finale 0,5 s; salto con qualsiasi swing o tasto (`Spazio`/`Invio`/`Esc`), poi il punto dopo riparte.
3. Sostituire `autoReplay` in `main.ts`; tasto `R` e replay manuale restano; `MATCH.pointPause` e menu coerenti. Esultanza non rigida (braccio alzato, pugno, sorriso se il modello lo permette). Striscia diagonale blu/giallo-verde (~0,3 s) come transizione di fine punto/replay; il supercut «ONE POINT. 19 SHOTS.» è per i nostri video, non per la partita.
4. **R2**: oggi `MATCH.pointPause` ~1,7 s. Un regista tiene ferma la simulazione finché la sequenza non è finita; tempi del video (palla morta 1–2 s; reazione 2–3 s; challenge 4–6 s solo con R3; replay 4–10 s; ritorno 3–5 s; punteggio 2 s; silenzio e palleggi 2–4 s). Tasto per saltare la parte in corso; impostazione «Ritmo: TV | Rapido»; cambi campo con panchine; punti banali più corti.

**Decisione**: confermare replay del punto intero (~12–15 s) dopo ogni punto, saltabile con uno swing o un tasto; punti brevi con una sola clip.
**File**: `src/main.ts`, `src/render/cameras.ts`, `src/ui/pointShow.ts` (nuovo), `src/config.ts`, `index.html`/`src/style.css` (scheda replay, nero), `src/audio/game-audio.ts`.
**Prove**: nuovo `tests/pointShow.test.ts` (timeline e durate, scelta colpi, punto corto, salto; anello con avvolgimento e lettura); browser: registrazione di un punto intero, tempi misurati, memoria, nessun errore in console, fps invariati.
**Fatto quando**: un video di ~45 s del nostro gioco ha la struttura del riferimento (punto → Vincente → nero → replay → esultanza → nero).

### Passo 6 — A4 + A5 + F5: palla che gira, velocità, servizio — ⬜

**Cosa fare, in ordine**
1. **A4**: `BallView.update(x, y, z, w, dt)` ruota la mesh con un quaternione attorno a `w`; mostra la rotazione rallentata (0,15–0,25 di quella vera, al massimo 8 giri al secondo) mantenendo l'asse giusto; sopra soglia la cucitura sfuma in strisce (texture mossa); cucitura leggibile; dopo il rimbalzo si usa il nuovo `w`. Effetti per colpo: topspin avanti veloce, slice indietro, piatto lento, pallonetto avanti arco alto, palla corta indietro quasi ferma, servizio slice/kick con asse inclinato. Scia breve solo sui colpi forti, lanugine all'impatto, deformazione minima al rimbalzo. Opzione «Palla: reale 6,7 cm | grande 12 cm».
2. **A5**: prima cosa la scala del tempo per il «Ritmo di gioco» sul `dt` (Realistico 1,0 · Comodo 0,88 · Facile 0,78). Poi distinguere i colpi in `SHOT_TABLE` con angoli di lancio (Piatto 95–110 km/h, 0,4–0,6 m sopra il nastro; Topspin 85–95, 0,9–1,4 m; Slice 62–70, 0,3–0,6 m; Pallonetto 60–70, picco 8–11 m; Palla corta 40–50, 0,3–0,5 m), superfici più diverse dopo il rimbalzo, `tools/shot-report.mjs` e test sugli intervalli. I numeri del video (servizio compreso) sono in V6.
3. **F5**: servizio con palleggio a terra, lancio (primo tasto) con fisica vera, colpo (secondo tasto) migliore al punto più alto, barra potenza. Tre tipi: piatto (K/X) veloce con poco margine, slice (J/B) curva laterale e rimbalzo basso, kick (Spazio/A) rimbalzo alto verso l'esterno. Mira nel riquadro durante il lancio. Telefono: tocco «Lancia», poi swing; il tipo viene dal gesto. Bersagli del §9: piatto 211 km/h, 1.300 giri/min, rimbalzo 0,9 m; slice 180 km/h, 2.500, 1,0 m; kick 157 km/h, 3.500, 1,2 m; lancio 1,66 m; contatto verso 2,7 m; animazione a 240 pose (120 al secondo) con fasi TOSS/LOAD/DRIVE/WHIP/IMPACT/LANDING. F5 propone 140/120/105: si alzano in V6.

**File**: `src/render/ball.ts`, `src/config.ts`, `src/sim/shot.ts`, `src/sim/ball.ts` (solo estensioni), `src/render/poses.ts`/`anim.ts`/`strokes.ts`, `tools/shot-report.mjs` (nuovo), test.
**Prove**: test su intervalli di velocità e giri/min per colpo e superficie; `tools/shot-report.mjs`; `npm run build`; confronto a rallentatore con i fotogrammi del video; test del segno dell'asse per topspin e slice (A4).
**Fatto quando**: chi gioca distingue i cinque colpi senza leggere; a «Comodo» non sente fretta; i tre servizi si distinguono a occhio; falli e doppi falli funzionano.

### Passo 7 — A3 (chiusura) + R1 + A6: colpi, footwork, spazio — ⬜ (A3 in parte fatto)

**Stato A3**: fatte presa, mira, rovescio a due mani alto, salita senza salti e revisione della mira (`2078bef`, dettagli in `docs/PERSONAGGIO.md`). Restano:
1. **A3**: tabelle e regole per tutti i colpi — varianti per altezza della palla e distanza (comoda, stretta, in allungo, in corsa); testa ferma sul contatto per almeno 0,1 s; braccio libero sempre attivo; fusione corsa+colpo di almeno 0,15 s; recupero senza scatto; preparazione appena si conosce il lato. Registrazioni: Tennis-MoCap già in uso; 3DTennisDS chiede di citare la fonte e di scrivere agli autori prima di ridistribuire; KIT controllare i termini. Ogni riga della tabella A3 con video al rallentatore di lato e da dietro, approvato.
2. **R1**: nuovo `src/render/footwork.ts` puro con test. Ogni piede è in appoggio o in volo: in appoggio resta fermo nel mondo, in volo va al punto dopo con un arco; gambe con IK a due ossa; bacino segue la simulazione. Fasi: attesa, split step 5–10 cm, primo passo, passo accostato fino a ~2 m, incrociato/scatto oltre 2 m, passetti ultimi 0,8 m, appoggio open/neutral, recupero, indietro (smash/lob) a passi incrociati, avanti a rete; usa `predictArrival`. Busto: unit turn 80–100° (spalle) e 45° (anche) prima del braccio; torsione che si carica e si scarica; inclinazione legata all'accelerazione; palla bassa = ginocchia; testa sulla palla fino al contatto; respiro; rotazione distribuita su Spine02/Spine01/Spine. Tempi del video in `PIANO-CONTINUAZIONE.md` R1. Registrare un tennista vero (o video con permesso); i video TV servono solo per i tempi.
3. **A6**: `INNER` per stadio (Arena antica 21,6×11,9; Club del giardino 20,1×12,0; Grande catino 20,9×11,3; Palazzetto 20,1×10,05); dietro/di lato secondo tabella (9,75/6,4; 8,23/6,5; 9,0/5,8; 8,23/4,6); `PLAYER.xMin` ~ −18 (terra −19), `PLAYER.zLimit` ~7,5, almeno 0,8 m dal telone; `COURT.runBack`/`runSide` per stadio; il movimento automatico usa lo spazio (arretra sul kick e sulle palle profonde, esce oltre la riga del doppio sugli angoli); IA e limite ±5,2 m del bersaglio; arredi fuori dalle corsie (entro 1 m dal telone), telecamere/fioriere negli angoli o dietro i teloni; giudici e raccattapalle si spostano; controllare tutte le viste, soprattutto Vicina.

**File**: `src/render/footwork.ts` (nuovo), `src/render/poses.ts`/`anim.ts`/`strokes.ts`/`mocap*`, `src/config.ts`, `src/render/courtsideLayouts.ts`, venue, test.
**Prove**: test piedi in appoggio < 2 cm, nessun giunto > 5 cm per passo, split step entro ±80 ms dal colpo avversario, spalle girate all'inizio dello swing; video di 20 s approvato; test palla profonda e angolata senza muro invisibile; nessun oggetto nell'area di corsa; video al rallentatore per ogni riga A3.
**Fatto quando**: ogni riga della tabella A3 ha il video approvato; footwork e spazio rispettano i punti sopra.

### Passo 8 — G5 → G1 → G2: esterno, terra, erba — ⬜

**Cosa fare, in ordine**
1. **G5 — esterno e orizzonte**: dentro stadio seggiolini con schienale, braccioli e numeri di fila, scale, corrimano, uscite, balaustre; panchine con ombrellone, frigo, bottiglie, asciugamani, borsoni, racchette di riserva, orologio, rilevatore di velocità, microfoni, telecamere con operatori, buca dei fotografi; fioriere vere; tabellone col punteggio vero. Fuori in 4 anelli (0–80 m; 80–400 m; 0,4–2 km; orizzonte e cielo) con i contenuti per stadio della tabella in `PIANO-CONTINUAZIONE.md` G5. Alberi EZ-Tree (MIT, controllare LICENSE), piante/rocce/arredi/HDRI Poly Haven CC0, facciate ambientCG CC0. HDRI con paesaggio o GroundedSkybox; sole dove sta nell'HDRI; togliere le montagne a piramide.
2. **G1 — terra battuta**: velo di 1–2 mm di mattone tritato su calcare compatto, superficie fine e compatta, polvere sopra, niente sassi. Sostituire `Red Dirt Mud` e la tinta 2,3× con sabbia/terra finissima CC0 ricolorata da foto vera; togliere i 560 granelli 3D e le 340 strisce a raggi; due scale (dettaglio ogni 0,5 m; chiazze chiare/scure ogni 5–10 m); segni della rete paralleli e appena visibili; pochi puntini di calcare millimetrici; righe a nastro bianco in rilievo con polvere ai bordi; umidità più scura e lucida che poi asciuga. Mappa di stato dinamica (R polvere, G impronta, B umidità, A usura) letta in `onBeforeCompile` su MeshStandardMaterial; suola/orme, scivolate con due scie, ovale della palla; spazzata a fine set; polvere in particelle; calzini, scarpe e palla sporchi. Sprite CC0.
3. **G2 — erba (stile Wimbledon)**: loglio tagliato a 8 mm. Tre livelli: fondo PBR con bande che cambiano luminosità con l'angolo di vista; «shell texturing» 6–10 strati entro ~20 m; fili veri istanziati (3 triangoli) entro ~6 m da camera/piedi/replay/POV, a blocchi con LOD. 2.000–4.000 fili/m² nel livello 3 (~150–450 mila triangoli in vista), «ultra» di più, «bassa» solo livello 1. Variazione di altezza 6–9 mm, tinta, inclinazione, punta chiara e base scura. I fili si piegano sotto i piedi (mappa di stato) e si rialzano. Usura del fondo campo (verde-giallo poi terra chiara): scelta «primo giorno» o «finale». Scivolata: erba schiacciata e scura; zolletta sui colpi forti; sbuffo di gesso sulla riga; togliere i ciuffi alti fuori (contorno rasato). Grassworks è a pagamento: non usarlo.

**Prove**: 360° senza bordi, vuoti, forme elementari o oggetti sospesi; vicina della terra simile a una foto TV vera (colore e grana), dopo 10 scambi si leggono impronte e scivolate; erba: fili nel primo piano del replay, bande e usura in vicina, 60 fps in alta; `sky.test.ts`, `venue.test.ts`, misure fps e triangoli.
**Fatto quando**: valgono i tre «fatto quando» di G5, G1 e G2 in `PIANO-CONTINUAZIONE.md`.

### Passo 9 — R5 → R6 → R7 → R3: suoni, segni, POV, challenge — ⬜

**Cosa fare, in ordine**
1. **R5 — suoni veri e pubblico**: sostituire i suoni sintetizzati con registrazioni (fonti e licenze in `PIANO-CONTINUAZIONE.md` R5; Freesound si scarica con account utente in `assets/audio-raw/`; non ridistribuire file Sonniss/Pixabay; registrare 10 colpi per tipo forte/piano, scivolate, 3 urli di sforzo, arbitro). `tools/build-audio.mjs` (ffmpeg: taglia, normalizza, sprite); almeno 6 varianti mai due uguali di fila; posizione stereo e volume per distanza; riverbero per stadio (`ConvolverNode`). Pubblico con stati: brusio → silenzio al palleggio/servizio → «ohh» → mormorio oltre 8 colpi → applauso/boato secondo l'importanza → brusio ai cambi campo; audio e animazione degli spalti usano lo stesso stato.
2. **R6 — segni sul campo**: una texture di stato (canvas) che copre il campo, usata dal materiale del terreno, per terra, erba, cemento e indoor (tabella in `PIANO-CONTINUAZIONE.md` R6). I segni nascono dagli appoggi veri di R1; si aggiorna solo il riquadro cambiato; dopo un set si vede dove si è giocato e gli fps restano uguali.
3. **R7 — POV**: occhi agganciati alla testa con movimento filtrato; sguardo sulla palla filtrato; vicino al contatto lo sguardo si aggancia alla posa del corpo; racchetta e braccia visibili con dissolvenze di ~0,25 s; FOV 70–80°, piccolo movimento della testa a ogni appoggio (disattivabile), inclinazione nelle corse laterali, mai vedere l'interno del modello, indicatore del punto di rimbalzo ai livelli facili. Col telefono: il telefono resta la racchetta, la TV mostra il POV; una modalità con POV sul telefono e comandi a tocco è una tappa a parte. Non copiare codice senza licenza.
4. **R3 — replay e challenge**: replay con 2–3 inquadrature (lato rete, dietro, primo piano), 0,35× solo attorno ai colpi, dissolvenze in entrata e uscita, piedi inquadrati. Challenge: margine esatto tra impronta e bordo esterno della riga con la stessa geometria della chiamata; se entro 8 cm, scena con campo pulito, camera che segue la traiettoria e plana sul punto, impronta ovale; scritta «FUORI di 14 mm» o «BUONA», attesa del pubblico, 3 richieste per set; sulla terra si può mostrare il segno vero. Non usare il nome «Hawk-Eye». Test a ±1 mm dalla riga, scena e punteggio sempre coerenti.

**File**: `tools/build-audio.mjs`, `src/audio/*`, `assets/audio-raw/`, `public/audio/*`, `src/render/effects.ts`/terreno, `src/render/cameras.ts`, `src/main.ts`, `src/config.ts`, test.
**Fatto quando**: nessun suono sintetizzato in partita e a occhi chiusi si distingue un punto normale da un match point; dopo un set si vedono i segni e gli fps restano uguali; POV senza nausea e senza interno del modello; challenge coerente a ±1 mm.

### Passo 10 — F1 → F2 → F3 → F11: menu, formati, comandi, stile — ⬜

**Cosa fare, in ordine**
1. **F1 — menu e QR**: schermate Home (Gioca · Impostazioni · Comandi), Gioca (Dispositivo Tastiera|Joystick|Telefono → Giocatori 1|2 → Tipo di partita → Stadio → Difficoltà → [solo Telefono] Collega il telefono con QR → Partita), Impostazioni (Personaggio · Stile dei colpi · Qualità · Audio · Vista), Pausa su Esc/Start (Riprendi · Comandi · Impostazioni · Esci al menu). Il QR esiste solo nel collegamento e nella pausa per telefono scollegato; `#pair` nascosto del tutto in partita. Con tastiera o joystick non si apre PeerJS. Menu usabile con tastiera, mouse, joystick e telefono. Cambiare stadio non ricarica la pagina (libera la scena vecchia e costruisce la nuova). Scelte in `localStorage` con `try/catch`; parametri dell'indirizzo validi.
2. **F2 — tipi di partita**: Tie-break (7 punti, scarto 2), Super tie-break (10, scarto 2), Partita lampo (meglio di 3 game), Set corto (4 game, tie-break sul 3-3), Un set (6 game, come oggi), Meglio di 3 set. Aggiungi `format` a `newMatch`, il default lascia il comportamento attuale; tabellone e servizio si adattano; un test per formato.
3. **F3 — comandi e joystick**: nuovo `src/input/actions.ts`; tastiera, joystick e telefono producono le stesse azioni (`muovi`, `mira`, `caricaColpo`, `colpisci`, `lancia`, `pausa`); joystick con Gamepad API (nessuna libreria, avviso «Premi un tasto del joystick»); tabella comandi di `PIANO-CONTINUAZIONE.md` F3; icone Kenney Input Prompts (CC0).
4. **F11 — stile dei colpi**: in Impostazioni si sceglie un preset per colpo con anteprima animata; nomi inventati, mai atleti veri; registrazioni Tennis-MoCap (tabella candidati in `PIANO-CONTINUAZIONE.md` F11); guardare `/mocap-preview.html` e tenere 3 preset distinguibili per colpo; per il personaggio femminile usare le giocatrici donne; lo stile cambia solo l'aspetto, non la forza. Licenza CC BY-SA 3.0.

**Prove**: da tastiera si arriva in partita senza mai vedere un QR; col telefono il QR sparisce dopo il collegamento; cambio stadio senza ricollegare; test per ogni formato; azioni uguali da tastiera/joystick/telefono; 3 preset distinguibili in anteprima.
**Fatto quando**: valgono i «fatto quando» di F1, F2, F3, F11 in `PIANO-CONTINUAZIONE.md`.

### Passo 11 — V6 + V7: numeri, confronto finale, prestazioni e dieta — ⬜

**Cosa fare, in ordine**
1. **V6 — numeri e colpi come nel video**: allineare `SHOT_TABLE`, servizio e test agli intervalli del video: servizio slice 143 km/h e 2.192 giri/min; piatto 98–106 e 339–420; topspin 90–110 e 2.099–2.533; tagliato 68 e 1.980; pallonetto 68–69 e 1.081–1.300; palla corta 41–45 e 1.870–1.990; passanti 100–101; vetrina 101 / 79 / 41 / 60 / 87–90 / 97–101 / 73 / 124; servizi §9 211 / 180 / 157 km/h con rimbalzi 0,9 / 1,0 / 1,2 m. Animazione del servizio: 240 pose a 120 al secondo, lancio 1,66 m, fasi TOSS −0,8 → LANDING +0,2…+0,4 s, ginocchia ~75°, spalle vs anche ~48°, testa della racchetta 41→129 (piatto), 26→46 (slice), 27→75 (kick). Colpi e footwork da imitare e `tools/shot-report.mjs` (A5); `src/sim/ball.ts` solo estensioni.
2. **V7 — confronto finale**: clip di ~45,8 s dal nostro gioco (punto intero + replay + esultanza) e checklist dei 20 punti di `PIANO-CONTINUAZIONE.md` V7 (placca, chip, schede, tagli di camera, tempi, nero, 3 replay, esultanza, 60 fps in alta, nessun errore in console, docs e crediti). Dieta GLB e decisione sul budget.
3. Facoltativo, su decisione del proprietario: trailer con lo schema del §8 (parole, vetrina di 8 colpi, tre servizi, punto condensato) e filmato dei tre servizi come §9.

**Prove**: test sugli intervalli di velocità e giri/min per colpo e superficie; HUD con valori negli intervalli; un osservatore riconosce il colpo senza leggere la scheda; clip affiancato al video; 60 fps in alta; nessun errore in console; `assets/CREDITS.md` e `docs/` aggiornati.
**Fatto quando**: i 20 punti della checklist V7 sono spuntati con screenshot e tempi misurati, e il clip è approvato dal proprietario.
**Decisione**: trailer e filmati (§8–§9).

### Passo 12 — Rifinitura «ultra» e resti A2 — ⬜

**Cosa fare, in ordine**
1. **Resti A2**: carnagione, capelli e vestiti a scelta; il «giocatore realistico» MPFB2/Rocketbox richiede Blender e budget (decisione); volti in primo piano per l'esultanza (V4).
2. **Rifinitura «ultra»** (oltre il livello «alta»): CSM per le ombre, N8AO, SMAA, bloom, profondità di campo nei replay, texture KTX2, caricamento di ogni stadio solo quando serve con barra di avanzamento, obiettivo < 60 MB per stadio, 60 fps in «alta» su PC medio, 30 fps in «bassa» su dispositivi vecchi, accessibilità.
3. Misure con il livello «ultra» e prova su un dispositivo vero.

**Fatto quando**: V7 punto 19 (60 fps in alta) e criteri del Master Plan; prova su telefono/TV veri con lista di prova.
**Decisione**: budget GLB/Blender per modelli nuovi.

## 5. Decisioni per il proprietario (riassunto)

| Quando | Decisione |
| --- | --- |
| Passo 1 e 3 | Budget GLB (`tests/diet.test.ts`: 40–65 file, < 1,25 MB l'uno, < 10 MB in tutto) per Club Open, raccattapalle ragazzi e completi tennis; proposta: budget per stadio caricato a richiesta |
| Passo 1 | «Club Open» sostituisce il «Grande catino» o restano entrambi (`?stadio=catino`)? |
| Passo 2 | Regia automatica larga/spalla come default, con le viste manuali sui tasti `1`–`4` |
| Passo 4 | HUD TV: placca a 3 colonne senza orologio/stamina/servizio sulla TV, barra comandi nascosta in partita (tasto `H`) |
| Passo 5 | Replay del punto intero (~12–15 s) dopo ogni punto, saltabile; punti brevi con una sola clip |
| Passo 11 | Trailer e filmati (§8–§9), quando il gioco è pronto |
| Sempre | Asset con account, pagamento o licenza incerta: chiedere prima |

## 6. Non ancora verificato (da tenere presente)

- Nessuna prova su telefono o TV veri.
- Qualità, abiti e dita dei modelli MPFB2 e Rocketbox: da controllare aprendoli.
- Licenze di 3DTennisDS, KIT e del pacchetto mocap di Rohr.
- Misure laterali dei grandi stadi: fonti indirette.
- Velocità e margini proposti sono punti di partenza, da regolare giocando.
- I tempi del video sono letti a ±0,1–0,2 s; il rallentatore delle clip è stimato ~0,35×.
- Il sottotitolo «blu, vicino» / «bianco, lontano» è dedotto.
- I numeri del servizio variano tra trailer (204/176/153) e video 3 (211/180/157): si prende il §9 con tolleranza.
- I crediti del riferimento citano CMU Motion Capture Database e 100STYLE: non verificati né usati.
