# Tennis Phone — continuazione del documento unico (25/12/2026)

Versione aggiornata al commit `2078bef` (25/12, 16:31; `npm test` 205/205). Riunisce il documento unico del 24/12 (archiviato in `docs/archivio/2026-12-24-documento-unico.md`) e il Master Plan del 24/12 (`docs/archivio/2026-12-24-master-plan-unificato.md`), riporta **tutto quello che resta da fare** (A3…F11) e aggiunge i **tre video di riferimento** del 24–25/12 (analisi completa in `docs/VIDEO-RIFERIMENTO.md`: il punto intero §1–§7, il trailer §8, i servizi a tempo di tamburo §9), perché il gioco deve diventare **praticamente così**. Quello che è già fatto è stato tolto e riassunto nella Parte 0. **Ordine dei report e coda operativa: `docs/FLUSSO-TASK.md`.**

## Regole (valgono per tutto il documento)

- Segui `AGENTS.md`. **Una tappa alla volta**, poi screenshot o video, e fermati.
- Regole di gioco in `src/sim/` (deterministica, niente `Math.random`); disegno e regia fuori. Costanti in `src/config.ts`.
- Non indebolire i test. `ball.ts` e `scoring.ts` si estendono, non si riscrivono.
- Solo materiale con licenza chiara, scritto in `assets/CREDITS.md`. Niente nomi, marchi, loghi o sosia di atleti veri. Il nome «Tennis Ultra» e i loghi del video **non** si usano.
- **Niente persone, racchette o pubblico disegnati dal codice o «da cartone»**: devono venire da modelli esterni realistici. Il codice resta solo come riserva se un file non si carica. (Teloni, recinzione e tabellone del circolo possono essere texture nostre.)
- Ogni tappa si confronta con **una foto o un video vero**: per le tappe V1–V7 i fotogrammi di riferimento sono quelli dei video descritti in `docs/VIDEO-RIFERIMENTO.md` (§1–§9, con i tempi). «Sembra bello» non basta.
- Ogni effetto ha il suo livello di qualità; misura fps, triangoli, draw call e MB prima e dopo.
- Dove serve un telefono o una TV veri, dillo: non dichiarare provato ciò che non lo è.
- **Una sola sessione**: tutto il lavoro si fa qui; non ci sono file riservati a un altro processo. Prima di iniziare guarda `git status` e `git log`; lavora sulla prima tappa non fatta di `docs/FLUSSO-TASK.md`, metti in commit solo i file della tappa e aggiorna lo stato alla fine.

## Obiettivo e limite

Obiettivo: a prima vista deve sembrare **una ripresa TV di una partita vera**, come il video di riferimento. In un browser il fotorealismo completo non è raggiungibile ovunque (volti in primo piano, folla vicina): sui dispositivi vecchi servono versioni ridotte. Il livello **«ultra»** per i PC buoni resta un obiettivo, oltre a bassa, media e alta.

**Decisione per chi possiede il progetto (ancora aperta):** `tests/diet.test.ts` impone GLB sotto 1,25 MB l'uno, 40–65 file e 10 MB in tutto. La venue «Club Open» (V5), i raccattapalle ragazzi e i completi tennis possono richiedere modelli nuovi: chiedi se si può passare a un budget **per stadio caricato a richiesta** prima di aggiungerli. Non cambiare il test di tua iniziativa.

---

# Parte 0 — Stato al 25/12/2026 (commit `2078bef`)

## Fatto (non rifarlo)

- **A1 Impugnatura e mani articolate**, **A2 Dita e presa più fine**, **A3 in gran parte fatto** (impugnature per colpo, mira IK con bevel, rovescio a due mani su palle alte, mira graduale all'apertura della finestra, salita senza salti di mano e gomiti, revisione della mira del 25/12: gomito destro 11,8 cm su 1,8/−0,1, discesa 6,9°). Restano tabella e regole A3 (Passo 7 del flusso) e confronto col video (V6). Dettagli e misure in `docs/PERSONAGGIO.md`. I 6 modelli Grab3D restano (il «giocatore realistico» MPFB2/Rocketbox dell'MD **non** è fatto: manca Blender e manca il budget).
- Tutto il resto del «già fatto» del 24/12: ombre a contatto, antialiasing temporale, scia leggera; suoni d'ambiente diversi per stadio (sintetizzati); gioco a rete anche per l'IA con passanti e pallonetti (F6); mira, potenza e tempismo da tastiera (F4) e da telefono (F7); stamina (F8); scivolate e appoggi per superficie con polvere e segni (F9); creatore del personaggio con 6 modelli reali e colore del telaio (F10); racchette GLB vere in campo e in anteprima; 4 venue (Grande catino, Arena antica, Club del giardino, Palazzetto notturno) con pubblico, cieli HDRI, texture PBR; telefono con QR, due giocatori, menu TV, viste Lontana/Media/Vicina/POV, replay automatico (1,8 s ×0,35).
- **Verifiche di oggi (25/12, commit `2078bef`)**: `npm test` 205/205 passati; `npm run build` pulito.
- **Prossima tappa**: Passo 1 di `docs/FLUSSO-TASK.md` — **V5 + G4 + G6** (Club Open, materiali, luce).

## Cosa si vede ancora di finto (dal 24/12, controllato nel codice)

| Cosa si vede | Causa trovata | Dove si risolve |
| --- | --- | --- |
| Racchetta tenuta molle o rovesciata, manico che attraversa il polso | scheletro senza dita; racchetta sull'osso del polso | A1 (fatto) |
| Giocatore da cartone, pantaloni cargo, zaino | modelli in abiti da strada | A2 (in forma ridotta) |
| La pallina non ruota | `ball.ts` in `render` imposta solo la posizione | A4 |
| Gioco a volte troppo veloce | misure in A5 | A5 |
| Poco spazio di lato e dietro | limiti del giocatore troppo stretti | A6 |
| Pubblico a coriandoli, tutti uguali | atlante `crowd/atlas.webp` con 4 persone × 3 angoli | A7 |
| Terra arancione con righe a raggi e puntini scuri | foto di fango tinta, 340 strisce, granelli 2–7 cm | G1 |
| Erba a bande lisce | ciuffi larghi e radi | G2 |
| Piramidi chiare e forme sospese dietro le tribune, alberi a cono | geometria elementare | G5 |
| Raccattapalle e giudici come statue | modelli fermi | A7 |
| Rete a quadretti neri spessi | corde troppo grosse | G4 |

## Cosa manca (riconciliato col video)

Dal 24/12: A4 rotazione palla; A5 velocità; A6 spazio; chiusura A3 + R1 footwork; A7 pubblico/arbitro/raccattapalle; G1 terra; G2 erba; G4 cemento/rete/palla; G5 esterno/orizzonte; G6 luce; R2 ritmo; R3 challenge; R4 telecamere; R5 suoni registrati; R6 segni sul campo; R7 POV; F1 menu e QR; F2 tipi di partita; F3 comandi e joystick; F5 servizio; F11 stile dei colpi; rifinitura «ultra».

**Aggiunto dal video (25/12)**: V1 nomi dei colpi e statistiche (km/h, giri/min, tacche); V2 HUD di trasmissione; V3 regia automatica larga/spalla; V4 ritmo del punto, stacco al nero, replay del punto intero, esultanza in primo piano; V5 venue «Club Open»; V6 numeri e colpi del video; V7 confronto finale. I video 2–3 (25/12) aggiungono: stile dei titoli e dei montaggi (dentro V2 e V4), camere in più (V3), dati del servizio — fasi, tempi, traiettorie, rimbalzi, velocità (V6 e F5).

---

# Ordine di lavoro (aggiornato il 25/12; priorità del proprietario: ambiente, regia, realtà)

**Priorità del proprietario (25/12):** oltre ai colpi (A3, quasi chiuso: vedi Parte A), contano prima di tutto **l'ambientazione**, la **telecamera non fissa** (regia automatica e camere diverse) e **tutta la realtà che esprimono i video** (luce, ombre, teloni, alberi, persone a bordo campo, footwork, suoni, palla che gira). HUD, ritmo e numeri vengono dopo. L'ordine sotto segue questa priorità. La coda operativa con sotto-task, file, prove e stato è in `docs/FLUSSO-TASK.md` (Passi 1–12).

0. **A3 — mira e movimenti dei colpi** (mira, presa e rovescio a due mani fatti in `2078bef`; restano tabella e regole, Passo 7 del flusso).
1. **V5 + G4 + G6** Ambiente «Club Open» (cemento blu diurno di circolo, teloni, alberi, sole e ombre delle fronde, ombrelloni, panchine, tabellone fisico), rete, righe, palla; luce e «aspetto TV».
2. **V3 + R4** Regia TV automatica larga/spalla (telecamera non fissa) e camere: replay (lato, dietro l'avversario, primo piano) e le altre camere dei video 2–3.
3. **A7** Pubblico, raccattapalle, giudici e arbitro veri attorno al campo (prima per il Club Open, poi per le altre venue).
4. **V1 + V2** Nomi dei colpi, statistiche complete e HUD di trasmissione (placca, schede, banner).
5. **V4 + R2** Ritmo del punto, stacco al nero, replay del punto intero, esultanza, striscia diagonale.
6. **A4 + A5 + F5** Rotazione della palla, velocità per colpo, servizio con lancio e tre tipi (bersagli del §9).
7. **A3 (chiusura) + R1 + A6** Movimenti dei colpi, footwork a passi, spazio dietro e di lato.
8. **G5 → G1 → G2** Esterno e orizzonte delle altre venue, terra battuta, erba.
9. **R5 → R6 → R7 → R3** Suoni veri e pubblico, segni sul campo, POV, challenge.
10. **F1 → F2 → F3 → F11** Menu e QR, tipi di partita, comandi e joystick, stile dei colpi.
11. **V6 + V7** Verifica dei numeri dei colpi, confronto finale «praticamente così», prestazioni e dieta GLB; poi l'eventuale trailer.

---

# Parte V — Il video di riferimento

Analisi completa: **`docs/VIDEO-RIFERIMENTO.md`** (video 1: tempi, tabella dei 19 colpi con km/h e giri/min, HUD, regia, replay, ambiente, audio — §1–§7; video 2: trailer con titoli, vetrina di 8 colpi, tre servizi, punto condensato — §8; video 3: i tre servizi al rallentatore con fasi, misure, traiettorie e rimbalzi — §9; cosa prendere e cosa no — §10; distanza dal gioco attuale — §11).

**Priorità (25/12):** oltre ai colpi, il proprietario chiede prima di tutto **l'ambientazione** (§5, e §8–§9 per lo stesso circolo negli altri due video), la **telecamera non fissa** — regia automatica e camere diverse (§4, §8) — e **tutta la realtà che esprimono i video** (§5–§7, §9): luce e ombre delle fronde, teloni, alberi, persone a bordo campo, footwork, suoni, palla che gira e rimbalza. HUD, tempi e numeri vengono dopo.

Il video (X, @AltrudaGoran, 24/12/2026; 45,78 s, 1280×720, 60 fps) mostra un punto intero in un circolo diurno in cemento blu, con HUD italiano da trasmissione: placca a 3 colonne, chip «Diretta TV», scheda del colpo (numero, nome, «blu, vicino»), scheda statistiche (km/h, giri/min, «NOME · tipo», 5 tacche), banner «Vincente | Punto ROSSI», camera larga e camera spalla con tagli automatici, stacco al nero, tre replay al rallentatore con scheda «replay al rallentatore» e primo piano del vincitore che esulta.

I sette pilastri da imitare:

1. **HUD di trasmissione** (§3 del documento video): solo quattro elementi in partita (placca, chip Diretta TV, scheda colpo, scheda statistiche) più il banner del punto. Niente barre di comandi a schermo.
2. **Nomi dei colpi e statistiche**: nomi italiani completi («Passante di rovescio in corsa», «Recupero di rovescio, di lato»), tipo breve («Piatto», «Topspin», «Tagliato», «Pallonetto», «Palla corta», «Passante», «Lungolinea», «Servizio slice»), velocità, giri/min, tacche di qualità.
3. **Regia**: camera larga = servizio, palla alta, giocatore a rete, punto deciso; camera spalla = scambio dal fondo. Tagli secchi, nessuna transizione morbida.
4. **Tempo del punto**: «Vincente» e punteggio ≈1,5 s dopo il colpo decisivo, 2,0 s di pausa, stacco al nero 0,2 s; replay del punto intero (3 clip da ~4 s a 0,35×, inquadrature diverse); esultanza in primo piano ~2 s; dissolvenza finale.
5. **Colpi e numeri del video**: servizio slice 143 km/h; diritto/rovescio 90–110; piatto 98–106 (339–420 giri/min); topspin 90–110 (2.099–2.533); tagliato 68 (1.980); pallonetto 68–69 (1.081–1.300); palla corta 41–45 (1.870–1.990); passanti 100–101. Recuperi in corsa e scivolate sul cemento compresi.
6. **Ambiente «Club Open»**: cemento blu, teloni verdi con scritte nostre, recinzione, pini e alberi alti, sole pieno con ombre delle fronde sul campo, ombrelloni bianchi, panchine con borse, tabellone fisico sincronizzato, raccattapalle in ginocchio ai pali e in piedi al fondo, giudici seduti, pochi spettatori dietro il telone, casetta dal tetto verde.
7. **Audio**: impatti secchi, ambiente basso, applausi all'inizio del replay e alla fine, nessuna voce. Il trailer e il video dei servizi hanno invece un sottofondo continuo (il video 3 è montato a tempo di tamburo, colpi di racchetta come percussione).

**Gli altri due video (25/12, §8–§9)** completano il quadro:

- **Video 2 — trailer «alpha» (61,85 s)**: quattro parole in apertura (FOOTWORK, SPEED, TOUCH, FOCUS), titolo con timbro «ALPHA», **vetrina di 8 colpi** con km/h (topspin 101, slice 79, palla corta 41, pallonetto 60, volée 90, passante 97, scivolata 73, schiacciata 124), **tre servizi** con scie (204/176/153 km/h), **«ONE POINT. 19 SHOTS.»** (lo stesso punto rimontato in 10,6 s con numero del colpo), passante del colpo 19 in diretta, primo piano, crediti. Stile: maiuscolo corsivo bianco + giallo-palla, timbri, strisce diagonali.
- **Video 3 — «Three serves» (50,62 s)**: ogni servizio al rallentatore con didascalie: **240 pose a 120 al secondo**, lancio **1,66 m**, ginocchia ~75°, spalle vs anche ~48°, testa della racchetta 41→129 km/h (piatto), 26→46 (slice), 27→75 (kick); **FLAT 211 km/h, 1.300 giri/min** (poco spin); **SLICE 180 km/h, 2.500** (quasi tutto sidespin, contatto 12 cm a destra); **KICK 157 km/h, 3.500** (topspin + sidespin, contatto 13 cm a sinistra); volo ≈ 0,39 s; rimbalzo alla linea di fondo **0,9 / 1,0 / 1,2 m**; tempi delle fasi: TOSS −0,8 s, LOAD −0,5 s, DRIVE −0,2 s, WHIP −0,1 s, IMPACT 0, LANDING +0,2…+0,4 s.

---

# Tappe dal video (V1–V7)

## V1 — Nomi dei colpi e statistiche complete

**Perché:** senza nomi e numeri non esistono le due schede del video. Va fatto nella simulazione (puro TS) e arriva a HUD, telefono e replay.

**Cosa fare**
- Nuovo `src/sim/shotName.ts` (puro, testabile): `shotName(ctx)` → nome completo; `shotTag(ctx)` → tipo breve; `qualityBars(q)` → 1–5; `spinRpm(w)` → giri/min (|w| rad/s × 60 / 2π, arrotondato).
  - `ctx`: `stroke` (`StrokeName`), `shot` (`SwingType`), `serve`, `side` (diritto/rovescio), `opponentAtNet`, `movingSpeed`, `backhand` (1|2), `targetZ` (per Lungolinea/Incrociato).
  - Nomi completi (come nel video): «Servizio slice|piatto|kick»; «Diritto|Rovescio in topspin»; «Diritto|Rovescio piatto»; «Slice di diritto|rovescio»; «Palla corta di diritto|rovescio»; «Pallonetto di diritto|rovescio»; «Volée di diritto|rovescio»; «Schiacciata»; «Recupero di diritto|rovescio, di lato|in avanti»; «Passante di diritto|rovescio» (+ « in corsa» se corre).
  - Tipi brevi: «Piatto», «Topspin», «Tagliato», «Pallonetto», «Palla corta», «Volée», «Schiacciata», «Servizio slice|piatto|kick», «Passante» / «Lungolinea» / «Incrociato» (regola da tarare: passante sul lato del colpitore = lungolinea, al centro = passante).
  - Tacche: 1–5 da `quality` (soglie in `config.ts`, es. ≤0,2 / 0,4 / 0,6 / 0,8 / oltre).
- Estendere l'evento `hit` di `MatchEvent` con i campi nuovi (`stroke`, `shot`, `name`, `tag`, `spinRpm`, `bars`), **senza togliere** quelli esistenti; aggiungere a `MatchState` l'ultimo colpo (per la scheda statistiche). `ball.ts` e `scoring.ts` non si riscrivono.
- `src/ui/hud.ts`: esporre i dati delle schede (niente ancora di grafica, quella è V2).
- **Dal trailer (§8):** la HUD resta in italiano («giri/min», «NOME · tipo»); i nomi inglesi (FOREHAND TOPSPIN, BACKHAND SLICE, DROP SHOT, LOB, VOLLEY, PASSING, STRETCH, SMASH) sono solo i titoli del trailer. Servono anche i tipi «Slice», «Volée», «Schiacciata» e i numeri della vetrina (101, 79, 41, 60, 90, 97, 73, 124 km/h).

**File:** `src/sim/shotName.ts` (nuovo), `src/sim/matchTypes.ts`, `src/sim/match.ts` (solo aggiunte), `src/sim/matchShots.ts`/`ai.ts` se serve il contesto (avversario a rete, velocità), `src/config.ts` (soglie), `src/ui/hud.ts`.

**Prove:** nuovo `tests/shotName.test.ts` (tutti i nomi e i tipi; tacche ai confini; giri/min da `ball.w`: topspin 260 rad/s ≈ 2.483, piatto 60 ≈ 573, pallonetto 120 ≈ 1.146; l'evento `hit` porta nome, tipo, giri/min e tacche; determinismo). `npm test` e `npm run build`.

**Fatto quando:** ogni colpo del simulatore produce un nome italiano coerente con la tabella del video e la HUD ha tutti i dati per le due schede.

## V2 — HUD di trasmissione (TV)

**Perché:** è la parte più visibile del video.

**Cosa fare** (seguire `DESIGN.md`, sezione «HUD di trasmissione», e `docs/VIDEO-RIFERIMENTO.md` §3)
- **Placca** (`#scoreboard`): due righe, pallino del servitore, **tre colonne Set · Game · Punti**, cella punti blu (`#2f6fc4`). Togliere dalla TV orologio, barra stamina e riga «Servizio» (stamina e feedback restano sul telefono; `scoreTexts`, `feedbackForMatchEvent`, `scoreboardNames` restano invariati per i test e il telefono).
- **Chip «Diretta TV»** in alto a destra, visibile solo con la camera larga (V3).
- **Scheda del colpo** in basso a sinistra (`#shot-card`): riquadro numero (giallo-palla per il Posto 0/vicino, carta chiara per il Posto 1/lontano), titolo e sottotitolo («blu, vicino» / «bianco, lontano» = colore maglia e metà campo; «replay al rallentatore» nei replay). Compare quando parte lo swing (la sim blocca già `swingStroke`/`swingShot`/`aiStroke`/`aiShot`), resta fino allo swing successivo, si nasconde quando il punto è deciso.
- **Scheda statistiche** in basso a destra (`#shot-stats`): km/h grande, giri/min con il punto migliaia (`2.192`), «NOME · tipo», 5 tacche (1–5 piene). Si aggiorna all'evento `hit`.
- **Banner del punto** in alto al centro (`#point-banner`): «Vincente» + pastiglia blu «Punto NOME». Tempi in V4.
- **Barra comandi** (`#bottombar`), suggerimenti e riquadro QR: **nascosti in partita** (tasto `H` o `?comandi=1` per mostrarli; QR solo in collegamento e in pausa telefono). Le scorciatoie da tastiera restano.
- I messaggi «Perfetto!/Presto!/Tardi!» non compaiono più al centro della TV (restano sul telefono); la barra potenza si mostra solo mentre si carica un colpo da tastiera, in basso, discreta.
- **Fuori partita** (menu, nostri video) si può usare lo stile dei titoli del trailer (§8 e `DESIGN.md`, «Titoli e sovrimpressioni»): maiuscolo corsivo, bianco + giallo-palla, timbri, strisce diagonali. In partita resta solo la HUD del §3.

**File:** `index.html`, `src/style.css`, `src/ui/hud.ts`, `DESIGN.md`, `src/main.ts` solo per i collegamenti.

**Prove:** estendere `tests/hud.test.ts` con le funzioni pure nuove (formato migliaia, tacche, testo scheda, stato nascosto/visibile); nessun test tolto o indebolito. Schermate 1280×720 in partita confrontate con i fotogrammi del video a 0,5 s (schede a posto, statistiche vuote), 24,5 s (scheda #18 + statistiche #17), 28,6 s («Vincente», punteggio 15, scheda colpo nascosta).

**Fatto quando:** in partita la TV mostra solo placca, chip, scheda colpo, scheda statistiche e banner, nelle stesse posizioni e con gli stessi pesi del video.

## V3 — Regia TV automatica e camere (con R4)

**Perché:** il video taglia da solo tra camera larga e camera spalla; noi oggi abbiamo 4 viste fisse scelte a mano e una barra comandi. **Priorità:** seconda tappa dell'Ordine di lavoro (la telecamera non fissa).

**Cosa fare**
- Nuovo modulo puro `src/render/director.ts`: `chooseLiveCamera(state) → 'diretta' | 'spalla'` con isteresi (nessun cambio più spesso di ~0,8 s, valutazione sui colpi e sugli eventi).
  - `diretta`: servizio, palla alta (> ~2,1 m: pallonetto/schiacciata), giocatore a rete, punto morto/fine punto.
  - `spalla`: scambio dal fondo.
  - Regola tarabile in `config.ts` (`DIRECTOR`). Nel video: larga 0–7,0 s; spalla 7,0–21,1 s; larga 21,1–25,5 s; spalla 25,5–28,0 s; larga 28,0–30,4 s.
- Calibrare le due camere sui fotogrammi del video: `diretta` ≈ posizione «media» attuale (`-24; 7,5; 0`, fov 36°) ma con base vicina in basso (~83% dell'altezza) e campo largo ~68% dello schermo; `spalla` ≈ «vicina» attuale (dietro il giocatore, ~2 m di altezza, fov ~44–46°), con il giocatore grande ~1/3 del fotogramma.
- La regia automatica è il **default** (`?regia=tv`); `?regia=manuale` e i tasti `1`–`4`/`C` riportano alle viste fisse (Lontana, Media, Vicina, POV). Chip «Diretta TV» solo in `diretta`.
- Nuove inquadrature di replay in `applyReplayCamera` (`src/render/cameras.ts`): `lato` (bassa a bordo campo, fuori dalla riga laterale, ~1,2–1,6 m di altezza, segue l'azione), `dietro` (altezza occhi dietro l'avversario), `primoPiano` (davanti al vincitore, ~2,5–3 m, mezza figura, leggero avvicinamento). Ricalibrare `spalla`/`court` esistenti.
- **Altre camere viste nei video 2–3** (per replay, trailer e R4): bassa dietro il servitore in controluce (verso il cielo), lato a bordo campo con teleobiettivo (mezzo busto), dietro l'avversario a rete, larga alta dietro la linea di fondo, aerea del circolo per i titoli.

**File:** `src/render/director.ts` (nuovo), `src/render/cameras.ts`, `src/config.ts`, `src/main.ts`, `index.html`/`src/style.css` (chip).

**Prove:** nuovo `tests/director.test.ts` (servizio → diretta; scambio basso → spalla; pallonetto → diretta; volée/gioco a rete → diretta; punto → diretta; isteresi); test camere esistenti aggiornati solo per le nuove inquadrature. Clip di 30 s di scambio e screenshot affiancati a 0,5 s, 8,5 s, 22,0 s, 24,5 s del video.

**Fatto quando:** i tagli cadono negli stessi momenti del video e le due camere inquadrano il campo come i fotogrammi di riferimento.

## V4 — Ritmo del punto, stacco al nero, replay del punto intero, esultanza (con R2)

**Perché:** oggi il replay mostra solo gli ultimi 1,8 s e parte subito; il video fa vedere il punto intero con 3 clip, scheda replay, esultanza in primo piano e dissolvenza.

**Cosa fare**
- **Anello storia**: da 1200 passi (5 s) a ~36 s (8640 passi a 240 Hz) in array tipizzati, con i dati già registrati (`Rec`) più `shot`/`stroke` e i riferimenti agli eventi `hit`; memoria misurata (obiettivo < 3 MB). Registrare: elenco colpi (`t`, giocatore, indice passo, dati scheda), indice del colpo decisivo, punteggio prima/dopo.
- **Timeline pura** (`src/ui/pointShow.ts` o `src/sim/pointShow.ts`): `buildPointShow(pointEndT, lastContactT)` che restituisce le fasi con i tempi del video:
  - scheda colpo nascosta e camera `diretta` a **+1,1 s** dal contatto decisivo;
  - **«Vincente» + punteggio a +1,5 s**; tiene **2,0 s**;
  - **stacco al nero 0,2 s**;
  - **replay**: 2–3 colpi scelti (il colpo decisivo + i più spettacolari: pallonetto, palla corta, passante, recupero in scivolata, volée) ognuno **3,7–4,6 s** a 0,35× (finestra registrata ~1,3–1,6 s: da −0,5 s prima del contatto a +0,8 s dopo), inquadrature `lato`, `dietro`, `diretta`, scheda colpo con «replay al rallentatore»; punti brevi (< 4 colpi): una sola clip;
  - **esultanza in primo piano 1,8 s** (camera `primoPiano`, posa `celebrate`), **dissolvenza finale 0,5 s**.
  - Salto: qualsiasi swing o tasto (`Spazio`/`Invio`/`Esc`), il punto dopo riparte normalmente.
- Sostituire il replay automatico attuale (`autoReplay` in `main.ts`) con questa sequenza; il tasto `R` e il replay manuale restano. `MATCH.pointPause` e i menu restano coerenti.
- Esultanza: usare `Mood = 'celebrate'` già esistente; in primo piano la posa non deve sembrare rigida (braccio alzato, pugno, sorriso se il modello lo permette; altrimenti posa A3 dedicata).
- **Dal trailer (§8):** il punto è montato anche in versione condensata «ONE POINT. 19 SHOTS.» (10,6 s, ~12 stacchi, numero grande del colpo in alto a destra, scheda statistiche) e i blocchi sono aperti/chiusi da una **striscia diagonale** blu/giallo-verde (~0,3 s). Usare la striscia come transizione di fine punto/replay; il supercut è per i nostri video, non per la partita.

**File:** `src/main.ts`, `src/render/cameras.ts`, `src/ui/pointShow.ts` (nuovo), `src/config.ts`, `index.html`/`src/style.css` (scheda replay, nero), `src/audio/game-audio.ts` (applausi all'inizio del replay e alla fine).

**Prove:** nuovo `tests/pointShow.test.ts` (timeline e durate, scelta colpi, punto corto, salto; anello con avvolgimento e lettura); browser: registrazione di un punto intero, tempi misurati, memoria, nessun errore in console, fps invariati.

**Fatto quando:** un video di ~45 s del nostro gioco ha la stessa struttura del video di riferimento (punto → Vincente → nero → 3 replay → esultanza → nero).

## V5 — Venue «Club Open» (cemento blu diurno di circolo) (con G4)

**Perché:** il video è ambientato in un circolo diurno in cemento, non nel «Grande catino» serale. Anche il trailer (§8) e il video dei servizi (§9) sono girati nello stesso circolo. **Priorità:** prima tappa dell'Ordine di lavoro (l'ambientazione).

**Cosa fare** (dettagli in `docs/VIDEO-RIFERIMENTO.md` §5)
- Rendere il cemento outdoor **«Club Open»**: campo blu con contorno verde scuro, teloni verdi alti con scritte bianche **nostre** («TENNIS PHONE», «FAIR PLAY», «CLUB»), recinzione alta a maglia con pali, pini e alberi alti dietro, casetta dal tetto verde, cielo azzurro con nuvole, **sole pieno** con ombre nette e **macchie d'ombra delle fronde** sul campo, ombrelloni bianchi, panchine in legno con borse/frighetti/asciugamani, **tabellone fisico** su palo sincronizzato col punteggio, **2 raccattapalle in ginocchio** ai pali + raccattapalle in piedi al fondo, **giudici di linea seduti**, 4–10 spettatori dietro il telone. Nessuna tribuna.
- Dove: `src/render/venues/hard.ts` (nuova descrizione `CLUB`) con `venue.ts`/`bowl.ts`/`courtsideKit.ts`/`backdrop.ts`/`nature.ts`; texture nostre per teloni, maglia e tabellone; modelli nuovi solo CC0/CC BY e registrati in `assets/CREDITS.md`, dentro la dieta GLB (decisione del proprietario se serve ampliarla).
- Il «Grande catino» può restare come variante (`?stadio=catino`) o essere sostituito: proponilo al proprietario prima.
- Aggiornare `tests/venue.test.ts` per la nuova venue `hard` **senza togliere copertura** alle altre venue e ai controlli generali; `tests/diet.test.ts` resta com'è finché il proprietario non decide; controllare `tests/sky.test.ts` e `tests/courtside.test.ts`.

**Prove:** schermate `diretta` e `spalla` affiancate ai fotogrammi del video a 0,5 s, 8,5 s e 24,5 s; 60 fps in alta sul PC di prova; triangoli, chiamate e MB prima/dopo.

**Fatto quando:** a colpo d'occhio il campo è quello del video (colori, teloni, alberi, ombre, arredi, tabellone, raccattapalle).

## V6 — Colpi, velocità, rotazioni e footwork come nel video (con A4, A5, F5, A3, R1)

**Perché:** il video dà i numeri giusti e i colpi da mostrare.

**Cosa fare**
- **Numeri** (tabella completa in `docs/VIDEO-RIFERIMENTO.md` §2): servizio slice **143 km/h, 2.192 giri/min**; piatto **98–106, 339–420**; topspin **90–110, 2.099–2.533**; tagliato **68, 1.980**; pallonetto **68–69, 1.081–1.300**; palla corta **41–45, 1.870–1.990**; passanti **100–101**. Rivedere `SHOT_TABLE` e il servizio (F5: piatto 140, slice 120, kick 105, contatto più alto) e lo script `tools/shot-report.mjs` di A5; intervalli fissati nei test.
- **Servizi** (§9): piatto **211 km/h, 1.300 giri/min** (poco spin); slice **180 km/h, 2.500** (quasi tutto sidespin); kick **157 km/h, 3.500** (topspin + sidespin). Rimbalzo alla linea di fondo: **0,9 / 1,0 / 1,2 m**. Nel trailer (§8) gli stessi servizi danno 204/1.260, 176/2.400, 153/3.380: differenze piccole, prendere il §9 come riferimento e lasciare tolleranza nei test. Oggi il nostro servizio è 61–85 km/h: è il colpo da rifare (F5).
- **Vetrina dei colpi** (§8): topspin **101**; slice **79**; palla corta **41**; pallonetto **60**; volée **87–90**; passante **97–101**; colpo in scivolata («stretch») **73**; schiacciata **124**.
- **Animazione del servizio** (§9): 240 pose riprodotte a 120 al secondo (metà velocità); lancio fino a **1,66 m**; fasi con i tempi del §9 (TOSS −0,8 s, LOAD −0,5 s, DRIVE −0,2 s, WHIP −0,1 s, IMPACT 0, LANDING +0,2…+0,4 s); ginocchia ~75°, spalle vs anche ~48°; testa della racchetta 41→129 km/h (piatto), 26→46 (slice), 27→75 (kick). Per il nostro replay a 0,35× servono passi fitti registrati (la sim gira a 240 Hz).
- **A4** rotazione visibile della palla + giri/min veri in HUD (V1).
- **Colpi da imitare** (A3/R1): servizio slice; rovescio a due mani; recupero di rovescio in scivolata sul cemento (#11); palla corta; pallonetto con arretramento; volée e palla corta di volo (#17); recupero in avanti tagliato (#18); passante di rovescio in corsa con finale sopra la spalla (#19); esultanza a pugno.
- **Footwork** (R1): split step, primi passi, passi accostati/incrociati, scivolate sul cemento, recupero al centro.

**File:** `src/config.ts`, `src/sim/shot.ts`, `src/sim/ball.ts` (solo estensioni), `src/render/ball.ts`, `src/sim/ai.ts`, `tools/shot-report.mjs` (nuovo), `src/render/poses.ts`/`anim.ts`/`strokes.ts`, test.

**Prove:** test sugli intervalli di velocità e giri/min per colpo e superficie; `npm run build`; confronto a rallentatore dei colpi con i fotogrammi del video.

**Fatto quando:** la HUD mostra per ogni colpo valori negli intervalli del video e un osservatore riconosce il colpo senza leggere la scheda.

## V7 — Confronto finale «praticamente così»

**Cosa fare:** registrare un clip di ~45,8 s dal nostro gioco (punto intero + replay + esultanza) e affiancarlo al video. Checklist:

1. Placca a 3 colonne in alto a sinistra, pallino del servitore, cella punti blu; niente orologio/stamina/servizio sulla TV.
2. Chip «Diretta TV» solo con la camera larga.
3. Scheda colpo in basso a sinistra: numero colorato per giocatore, nome italiano, sottotitolo «colore, vicino|lontano»; appare con lo swing, sparisce a punto deciso.
4. Scheda statistiche in basso a destra: km/h, giri/min, «NOME · tipo», 5 tacche; aggiornata al contatto.
5. Tagli di camera negli stessi momenti (larga → spalla → larga → spalla → larga).
6. «Vincente | Punto NOME» a ~1,5 s dal colpo decisivo, punteggio aggiornato, 2,0 s di pausa.
7. Stacco al nero ~0,2 s.
8. Tre clip di replay (lato, dietro l'avversario, larga) con scheda «replay al rallentatore», ~4 s l'una.
9. Primo piano del vincitore che esulta, ~2 s, poi dissolvenza.
10. Nessuna barra comandi o suggerimento a schermo in partita.
11. Cemento blu diurno con teloni verdi, alberi, ombre delle fronde, ombrelloni, panchine, tabellone fisico.
12. Raccattapalle in ginocchio ai pali e in piedi al fondo, giudici seduti, pochi spettatori dietro il telone.
13. Servizio slice ~143 km/h; diritto/rovescio 90–110; tagliato ~68; pallonetto ~68; palla corta ~41–45; passanti ~100.
14. Giri/min coerenti in HUD; palla che ruota.
15. Colpi visibili: recupero in scivolata, palla corta, pallonetto, volée, passante in corsa, rovescio a due mani, esultanza.
16. Footwork: passi e recuperi credibili, senza scatti.
17. Nessun elemento finto da cartone in campo, a bordo campo o dietro i teloni.
18. Audio: impatti secchi, applausi all'inizio del replay e alla fine, nessuna voce.
19. 60 fps in alta sul PC di prova; nessun errore in console.
20. Tutto quello che è cambiato è documentato in `docs/` e `assets/CREDITS.md`, con i test aggiornati.

**Fatto quando:** i 20 punti sono spuntati con screenshot/tempi misurati e il clip è approvato dal proprietario.

**In più (dai video 2–3, facoltativo per il trailer):** un nostro video di presentazione con lo schema del §8 (parole in apertura, vetrina di 8 colpi con km/h, tre servizi con scie e rimbalzi 0,9/1,0/1,2 m, punto condensato, stile dei titoli di `DESIGN.md`) e un filmato dei tre servizi nello schema del §9 (fasi, numeri, grafico «ball height»).

---

# Parte A — Le richieste nuove (restanti: A3–A7)

## A3 — Movimenti dei colpi

> **Stato al 25/12 (commit `2078bef`).** A1 e A2 sono fatti (dettagli in `docs/PERSONAGGIO.md`). A3 ha fatti impugnature, dita, presa, rovescio a due mani sulle palle alte, mira graduale, salita senza salti e la revisione della mira (gomito destro 11,8 cm su 1,8/−0,1, gomito sinistro ≤ 7,0 cm, discesa 6,9°). Restano da chiudere le regole e la tabella qui sotto (varianti per altezza e distanza, testa ferma 0,1 s, braccio libero, fusione con la corsa, recupero) e il confronto col video (tappa V6): sono nel Passo 7 di `docs/FLUSSO-TASK.md`.

Ogni colpo è una catena: **gambe → anche → spalle → braccio → polso → racchetta**. Se le parti partono insieme sembra un burattino.

| Colpo | Preparazione | Contatto | Finale |
|---|---|---|---|
| Diritto topspin | spalle girate, sinistra tesa di lato, racchetta alta, gambe piegate | davanti all'anca sinistra, braccio quasi disteso, piatto verticale, traiettoria dal basso in alto | sopra la spalla sinistra o attorno al busto |
| Diritto piatto | uguale, anello più piccolo | più avanti, traiettoria quasi orizzontale | lungo verso il bersaglio |
| Rovescio due mani | due mani, spalla destra verso la rete | davanti all'anca destra, braccia vicine al corpo | sopra la spalla destra |
| Rovescio una mano | sinistra sul cuore della racchetta, spalle oltre 90° | braccio teso, davanti al piede destro; sinistra va indietro | alto, petto di lato |
| Slice | racchetta alta sopra la spalla, piatto aperto | dall'alto in basso, piatto appena aperto | lungo in avanti, basso |
| Volée | split step, preparazione cortissima, racchetta davanti | pugno davanti al corpo, polso fermo | quasi nessuno |
| Pallonetto | come il colpo di partenza | piatto più aperto, da sotto | molto alto |
| Palla corta | finge lo stesso colpo | tocco morbido, piatto aperto | corto |
| Smash | di fianco, sinistra che indica la palla | più in alto possibile, davanti | diagonale verso il basso |

**Servizio**, secondo il modello in 3 fasi e 8 momenti di [Kovacs ed Ellenbecker](https://pmc.ncbi.nlm.nih.gov/articles/PMC3445225): preparazione (partenza, rilascio della palla, carico, caricamento della racchetta), accelerazione (spinta e contatto), seguito (decelerazione e chiusura). Valori di controllo medi da una [revisione di studi](https://frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2024.1432030/pdf): al punto più basso della racchetta spalla ruotata indietro di circa 130°; al contatto spalla alzata di circa 110° e gomito piegato di circa 30°.

**Regole per tutti**
- Il punto di contatto è quello della simulazione: il corpo si adatta (IK), la palla non salta.
- Varianti per altezza della palla (bassa, media, alta) e per distanza (comoda, stretta, in allungo, in corsa).
- Testa ferma sul punto di contatto per almeno 0,1 s dopo l'impatto.
- Braccio libero sempre attivo per l'equilibrio.
- Fusione tra corsa e colpo di almeno 0,15 s; dopo il finale si torna in attesa passando dal recupero, mai di scatto.
- La preparazione inizia appena si conosce il lato (vedi R1).

**Registrazioni**
| Fonte | Contenuto | Licenza |
|---|---|---|
| Tennis-MoCap (già in uso) | tutti i colpi | CC BY-SA 3.0 |
| [3DTennisDS](https://tennisdb.cs.pollub.pl) | diritto, rovescio, volée di professionisti in movimento, file C3D | nessuna licenza nominata: chiede di citare la fonte. **Scrivi agli autori prima di ridistribuire i file** |
| [KIT Motion Database](https://motion-database.humanoids.kit.edu/list/motions/?page=112) | diritto e smash | controllare i termini; parte dei file è protetta |

Nessuna di queste è stata verificata per i movimenti delle dita: le dita si animano con pose fatte a mano.
**Fatto quando:** per ogni riga della tabella c'è un video al rallentatore, di lato e da dietro, approvato.

## A4 — Rotazione visiva della palla

> **Dal video (25/12):** la scheda statistiche mostra i giri/min di ogni colpo (piatto 339–420, topspin 2.099–2.533, pallonetto 1.081–1.300, palla corta 1.870–1.990, tagliato 1.980, servizio slice 2.192). Oltre alla rotazione visibile serve il dato in HUD: vedi tappe V1 e V6.

La fisica ha già il vettore di rotazione `ball.w`. Il disegno lo ignora.

1. `BallView.update(x, y, z, w, dt)`: ruota la mesh con un quaternione attorno all'asse di `w`.
2. Nel gioco la topspin gira a circa 2500 giri al minuto, cioè circa 40 al secondo: a 60 fps la palla sembrerebbe ferma o girare al contrario. Mostra la rotazione **rallentata** (circa 0,15–0,25 di quella vera, al massimo 8 giri al secondo), mantenendo l'asse giusto.
3. Sopra una soglia sfuma la cucitura in strisce (texture mossa) per dare l'idea di velocità.
4. La cucitura deve essere ben leggibile: controlla la GLB scelta.
5. Dopo il rimbalzo si usa la nuova `w`: si deve vedere il cambio.

| Colpo | Cosa si deve vedere |
|---|---|
| Topspin | ruota in avanti, veloce; curva che scende; salta dopo il rimbalzo |
| Slice | ruota all'indietro; galleggia, resta bassa e frena |
| Piatto | rotazione lenta, traiettoria tesa |
| Pallonetto | in avanti, arco alto |
| Palla corta | all'indietro, quasi si ferma |
| Servizio slice / kick | asse inclinato: curva di lato / salto alto verso l'esterno |

In più: scia breve solo sui colpi forti, lanugine all'impatto, deformazione minima al rimbalzo. Opzione «Palla: reale (6,7 cm) | grande (12 cm, di oggi)».
**Fatto quando:** al rallentatore si riconosce il colpo guardando solo la palla. Test: segno dell'asse per topspin e slice.

## A5 — Velocità per tipo di colpo

> **Dal video (25/12):** servizio slice 143 km/h; diritto/rovescio 90–110; piatto 94–106; tagliato 68; pallonetto 68–69; palla corta 41–45; passanti 100–101. Confermano la tabella qui sotto; il servizio è il più lontano dal nostro gioco (oggi 61–85). Vedi V6 e F5.

### Misure nel gioco di oggi (contatto a x = −12 m, altezza 1 m, qualità e profondità medie)
| Colpo | Partenza | Altezza sulla rete | Rimbalzo dopo | Dopo il rimbalzo | Rotazione |
|---|---|---|---|---|---|
| Piatto | 93 km/h | 1,92 m | 1,03 s | 46 km/h | 573 giri/min |
| Topspin | 86 km/h | 2,46 m | 1,12 s | 50 km/h | 2483 |
| Slice | 69 km/h | 2,25 m | 1,36 s | 29 km/h | 1623 |
| Pallonetto | 70 km/h | 11,4 m (punto massimo) | 2,89 s | 42 km/h | 1146 |
| Palla corta | 49 km/h | 1,36 m | 1,35 s | 25 km/h | 1146 |
| Servizio | circa 61–85 km/h (dalle costanti) | | | | |

### Riferimenti dei professionisti uomini
| Dato | Valore | Fonte |
|---|---|---|
| Diritto, media ATP | circa 121 km/h, 2713 giri/min | [ATP](https://www.atptour.com/en/news/forehand) |
| Rovescio, media ATP 2024 | circa 109 km/h, 1775 giri/min | [ATP](https://www.atptour.com/en/news/medvedev-infosys-atp-beyond-the-numbers-september-2024) |
| Rovescio sopra la rete, media | 0,73 m sopra il nastro | stessa fonte |
| Servizio piatto / slice / kick | circa 187 / 167 / 146 km/h e 1200 / 2200 / 3200 giri/min | [studio Yandell](https://old.tennisplayer.net/members/mystheavyball/john_yandell/spin_rates_axis_of_rotation/) |

Per slice, pallonetto e palla corta non ho trovato medie affidabili.

### Cosa vuol dire
I colpi da fondo del gioco sono **già più lenti** di quelli veri. La sensazione di fretta quindi non viene solo dalla velocità di partenza. Cause probabili, da verificare: camera vicina e bassa (R4), poche pause (R2), passi e preparazione che scattano (R1, A3), piatto poco teso e superfici che si distinguono poco.

### Cosa fare
1. **Scala del tempo** per il «Ritmo di gioco»: moltiplica il `dt` che alimenta il passo fisso (Realistico 1,0 · Comodo 0,88 · Facile 0,78). Rallenta tutto insieme senza cambiare traiettorie, fisica né test. È la prima cosa da fare.
2. **Distinguere di più i colpi** in `SHOT_TABLE` e tarare l'angolo di lancio (valori di partenza proposti da me, da regolare giocando):

| Colpo | Partenza | Sopra il nastro | Sensazione |
|---|---|---|---|
| Piatto | 95–110 km/h | 0,4–0,6 m | teso, poco margine |
| Topspin | 85–95 km/h | 0,9–1,4 m | alto, poi accelera e salta |
| Slice | 62–70 km/h | 0,3–0,6 m | lento, basso, scivola |
| Pallonetto | 60–70 km/h | punto massimo 8–11 m | tempo per recuperare |
| Palla corta | 40–50 km/h | 0,3–0,5 m | muore vicino alla rete |

3. **Servizio** oggi è molto lento rispetto al vero: con F5, proporre piatto 140, slice 120, kick 105 km/h, scalati dalla difficoltà. Serve alzare il contatto da 2,3 m verso 2,7 m (stima da verificare), altrimenti la palla non può partire tesa.
4. **Superfici più diverse**: oggi dopo il rimbalzo erba e cemento danno quasi gli stessi numeri. Erba bassa e veloce, terra alta e frenata, cemento in mezzo.
5. Uno script `tools/shot-report.mjs` stampa la tabella sopra per ogni colpo e superficie; i test fissano gli intervalli.

**Fatto quando:** chi gioca distingue i cinque colpi senza leggere la scritta e a «Comodo» non sente fretta.

## A6 — Spazio attorno al campo

> **Dal video (25/12):** i recuperi in corsa e la scivolata sul cemento (#11, #18, #19) mostrano che lo spazio dietro e di lato serve davvero: vedi V5 (Club Open) e V6.

### Il problema
- Il giocatore si ferma a `xMin = −14,5`: solo **2,6 m** dietro la linea di fondo.
- `zLimit = 4,6`: 4,6 m dal centro. La linea del singolo è a 4,1 m e quella del doppio a 5,5 m: di lato resta mezzo metro.
- Panchine, ombrelloni, fioriere e telecamere di `courtsideLayouts.ts` occupano il contorno.

### I campi veri
| Campo | Dietro la linea di fondo | Di lato (dalla linea del doppio) | Fonte |
|---|---|---|---|
| Minimo ITF internazionale | 6,40 m | 3,66 m | [ITF](https://www.itftennis.com/media/9026/court-size-org-requirements.pdf) |
| Stadio (ATP, finali a squadre) | 8,23 m | 4,57 m | [Swiss Tennis](https://www.swisstennis.ch/media/12802/tennisplaetze_erforderliche_distanzen_f.pdf) |
| Rod Laver Arena | 10,05 m | non trovato | [SuperTennis](https://www.supertennis.tv/News/Eventi-internazionali/US-Open-Arthur-Ashe-Stadium-dimensioni-fuori-righe) |
| Philippe-Chatrier | 9,75 m | circa 6,4 m | SuperTennis; [confronto](https://www.menstennisforums.com/threads/why-is-philippe-chatrier-bigger-than-all-the-other-clay-courts-or-is-it.996788/) |
| Wimbledon Centre Court | 8,23 m | circa 6,7 m | stesse fonti |
| Arthur Ashe | 8,23 m | circa 5,2 e 6,4 m | stesse fonti |

Le misure laterali dei grandi stadi vengono da una discussione che riporta un articolo: trattale come indicative.

### Valori da usare
| Stadio del gioco | Dietro | Di lato | `INNER.x` | `INNER.z` |
|---|---|---|---|---|
| Arena antica (terra) | 9,75 m | 6,4 m | 21,6 | 11,9 |
| Club del giardino (erba) | 8,23 m | 6,5 m | 20,1 | 12,0 |
| Grande catino (cemento) | 9,0 m | 5,8 m | 20,9 | 11,3 |
| Palazzetto (indoor) | 8,23 m | 4,6 m | 20,1 | 10,05 |

Oggi `INNER` è uno solo (18,5 × 10,05): rendilo **per stadio**.

- `PLAYER.xMin`: circa −18 (terra −19); `PLAYER.zLimit`: circa 7,5. Lasciare sempre almeno 0,8 m dal telone.
- `COURT.runBack` e `runSide`: per stadio, coerenti con la tabella.
- Il movimento automatico deve **usare** lo spazio: sul kick e sulle palle profonde arretra, sugli angoli stretti esce oltre la riga del doppio.
- L'IA: aggiorna i limiti e il taglio a ±5,2 m del bersaglio solo se si vuole mirare più largo (resta dentro il campo).
- Arredi: panchine e sedia arbitro ai lati della rete ma **fuori dalla corsia di corsa** (entro 1 m dal telone); telecamere e fioriere negli angoli o dietro i teloni.
- Tribune, teloni, giudici e raccattapalle si spostano di conseguenza; controlla tutte le viste, soprattutto «Vicina».

**Fatto quando:** test che il giocatore raggiunge una palla profonda e una molto angolata senza fermarsi contro un muro invisibile; nessun oggetto entra nell'area di corsa.

## A7 — Pubblico, arbitro, raccattapalle veri

> **Dal video (25/12):** il «Club Open» è un circolo: pochi spettatori dietro il telone, due raccattapalle in ginocchio ai pali, raccattapalle in piedi al fondo, giudici di linea seduti, tabellone fisico sincronizzato. Modelli e proporzioni nel dettaglio in V5.

### Cosa c'è già
Persone scansionate restore50 e Renderpeople (CC BY 4.0), ottime, ma quasi tutte ferme; in lontananza cartoncini ricavati da **4 sole persone**.

### Primo passo, senza scaricare nulla
Rigenera l'atlante con **tutte** le oltre 20 persone già presenti: 5 angoli, variazioni di colore degli abiti, posti vuoti, altezze diverse. Atlante 2048 o 4096.

### Animazioni e modelli esterni
| Fonte | Cosa | Licenza |
|---|---|---|
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | adulti con scheletro e animazioni | MIT. Prima scelta per pubblico animato, arbitro e giudici; controlla quali clip ci sono per seduti e applausi |
| [Free mocap pack 04, Anderson Rohr](https://andersonrohr.gumroad.com/l/mocap_pack4) | 22 clip di applausi, esultanze, telefono | licenza **non indicata** nella pagina che ho letto: controllare prima dell'uso |
| [Mocap Online, Stadium Crowd](https://mocaponline.itch.io/crowd-anims) | 108 animazioni, sedute e in piedi | **a pagamento**; di norma non si possono mettere i file in un repository pubblico. Solo se si decide di comprare |

### Per distanza
| Distanza | Cosa | Movimento |
|---|---|---|
| Prime 3–5 file | personaggi con scheletro, 20–40 varianti | guardano la palla, applaudono, si alzano, bevono, telefono, ventaglio |
| File medie | istanze con animazione leggera o animazione cotta in texture | testa e braccia, sfasati |
| Lontano | impostor fotografati dai modelli veri | ondeggiamento, almeno 2 pose |

- Nessuna fila perfetta: posti vuoti, gente sulle scale, altezze, posture, vestiti, cappelli, occhiali diversi.
- Per le istanze animate: [`@three.ez/instanced-mesh`](https://github.com/agargaro/instanced-mesh) (MIT).
- Il pubblico segue la palla con la testa, tace al servizio, esplode sui punti importanti (R5).

**Arbitro:** sul seggiolone, segue la palla, microfono, annuncia il punteggio, scende a controllare il segno sulla terra.
**Giudici di linea:** piegati con le mani sulle ginocchia durante il punto; braccio teso per «fuori», palmi giù per «buona».
**Raccattapalle:** due a rete inginocchiati, quattro agli angoli; scattano a prendere la palla, la fanno rotolare, la porgono, portano l'asciugamano. Oggi sono due scansioni adulte o ferme: servono modelli proporzionati da ragazzo in divisa, con scheletro (MPFB2 permette di regolare l'età).

**Fatto quando:** in un fermo immagine non si trovano due vicini identici, nessuno è immobile come una statua, e da lontano non sembrano coriandoli.

---

# Parte B — Terra, erba, cemento, ambiente, luce

## G1 — Terra battuta
In cima a un campo vero c'è solo un velo di mattone tritato: circa 1–2 mm a Roland Garros, sopra calcare compatto. Quindi: **superficie finissima e compatta, polvere sopra, niente sassi**.

**Base**
- Sostituisci `Red Dirt Mud` e la tinta 2,3× con una sabbia o terra **finissima** CC0 ([ambientCG](https://ambientcg.com), [Poly Haven](https://polyhaven.com)), ricolorata a mattone partendo da un campione di una foto vera.
- Togli i 560 granelli 3D e le 340 strisce a raggi.
- Due scale insieme: dettaglio ogni 0,5 m (grana, normal map) e variazione larga ogni 5–10 m (chiazze chiare e scure) per non vedere la ripetizione.
- Segni della rete da trascinare: linee parallele sottili, leggermente curve, appena visibili.
- Pochi puntini chiari di calcare, millimetrici, solo da vicino.
- Righe: nastro bianco appena in rilievo, un po' sporco di polvere rossa ai bordi.
- Umidità: dopo l'annaffiatura più scura e un poco lucida, poi asciuga e schiarisce.

**Mappa di stato del campo** (texture dinamica, una per partita)
| Canale | Significato | Effetto |
|---|---|---|
| R | polvere smossa | più chiara, grana grossa |
| G | impronta / compressione | avvallamento nella normal map |
| B | umidità | colore scuro, meno ruvida |
| A | usura fino al calcare | chiazze chiare |

Ogni appoggio stampa la **suola** (forma e spina di pesce), la scivolata lascia due scie con un bordino di polvere accumulata, la palla un ovale allungato secondo velocità e angolo. Si legge nel materiale del terreno (`onBeforeCompile` su `MeshStandardMaterial`). Spazzata a fine set con animazione.

**Polvere**
- Nuvole di particelle morbide color mattone a scivolate, partenze e rimbalzi forti: crescono, derivano col vento, si depositano in 1–2 s.
- Calzini e scarpe si sporcano di rosso durante la partita; la palla diventa rossiccia.
- Sprite di fumo o polvere: cerca pacchetti CC0 (es. Kenney Particle Pack) e controlla la licenza.

**Fatto quando:** un fotogramma dalla vista Vicina, accanto a una foto TV vera, ha colore e grana simili; dopo dieci scambi si leggono impronte e scivolate.

## G2 — Erba (stile Wimbledon)
L'erba di Wimbledon è loglio perenne tagliata a **8 mm**. A 20–30 metri i singoli fili **non si distinguono**: si vedono le bande del rullo, la terra dove è consumata e il gesso delle righe. I fili servono da vicino. Tre livelli:

| Livello | Dove | Tecnica |
|---|---|---|
| 1. Fondo | tutto il campo, sempre | PBR verde; le bande **cambiano luminosità con l'angolo di vista** (secondo la direzione in cui l'erba è piegata) |
| 2. Spessore | entro circa 20 m | «shell texturing»: 6–10 strati trasparenti sovrapposti per 8 mm totali |
| 3. Fili veri | entro circa 6 m dalla camera o dai piedi, replay, POV | fili istanziati (3 triangoli), a blocchi con LOD |

- Densità di partenza, da regolare misurando: 2.000–4.000 fili/m² nel livello 3 (circa 150–450 mila triangoli in vista); «ultra» di più, «bassa» solo livello 1.
- Ogni filo varia per altezza (6–9 mm), tinta, inclinazione; punta più chiara, base in ombra.
- I fili si **piegano sotto i piedi** (mappa di stato) e si rialzano lentamente.
- Usura: fondo campo che vira a verde-giallo e poi terra battuta chiara. Scelta a inizio partita: «primo giorno» o «finale».
- Scivolata: erba schiacciata e scura; colpo forte: zolletta e qualche filo in volo.
- Palla sulla riga: piccolo sbuffo di gesso.
- Togli i ciuffi alti fuori dal campo: anche il contorno è prato rasato.
- Riferimenti tecnici: [fili istanziati](https://al-ro.github.io/projects/grass), [erba con alpha](https://tympanus.net/codrops/2025/02/04/how-to-make-the-fluffiest-grass-with-three-js/). Si prendono le idee; controlla la licenza prima di copiare codice. Grassworks è a pagamento: non usarlo.

**Fatto quando:** nel primo piano di un replay si vedono i fili; in vista Vicina si leggono bande e usura; 60 fps sul PC di prova in «alta».

## G4 — Cemento, indoor, righe, rete, palla

> **Dal video (25/12):** il cemento outdoor del video è blu, diurno, con teloni verdi, alberi e ombre delle fronde sul campo: la venue si chiama «Club Open» ed è descritta nella tappa V5 (sostituisce o affianca il «Grande catino»; decisione al proprietario).

- **Cemento:** acrilico con grana di sabbia fine (normal), ruvidità non uniforme, strisciate di gomma dove si frena, lanugine.
- **Indoor:** riflessi morbidi delle luci, lucido ma non specchio.
- **Rete:** corde molto più sottili, texture con trasparenza e mipmap, nastro bianco con pieghe, cinghia centrale, pali veri.
- **Palla:** feltro e cucitura da vicino, scia di movimento breve. Oggi è di 12 cm contro circa 6,7 veri: offri «Palla: reale | grande». Rotazione: vedi A4.

## G5 — Stadio, attrezzature, esterno, orizzonte

**Dentro lo stadio**
- Seggiolini con schienale, braccioli, numeri di fila; scale, corrimano, uscite, balaustre.
- Panchine con ombrellone, frigo, bottiglie, asciugamani, borsoni, racchette di riserva, orologio, rilevatore di velocità, microfoni, telecamere con operatori, buca dei fotografi.
- Fioriere vere (per l'erba fiori viola e bianchi, edera e siepi), tabellone che mostra il punteggio vero.

**Fuori, in quattro anelli**
| Anello | Distanza | Contenuto | Tecnica |
|---|---|---|---|
| 1 | 0–80 m oltre le tribune | viali, chioschi, persone, auto, lampioni, aiuole, sassi, siepi | modelli 3D istanziati |
| 2 | 80–400 m | case, palazzi, alberi, strade | LOD e [impostor](https://github.com/agargaro/octahedral-impostor) (licenza da controllare) |
| 3 | 0,4–2 km | profilo della città, grattacieli, colline | volumi semplici con facciate fotografiche, foschia |
| 4 | orizzonte e cielo | paesaggio e nuvole veri | HDRI completo |

| Stadio | Cosa c'è fuori |
|---|---|
| Arena antica (terra) | città mediterranea: tetti in cotto, pini e cipressi, rovine, colline |
| Club del giardino (erba) | periferia inglese: case in mattoni, campanile, grandi alberi, altri campi |
| Grande catino (cemento) | metropoli: grattacieli, finestre accese al tramonto, ponti |
| Palazzetto (indoor) | niente fuori; solo un'inquadratura esterna notturna per la presentazione |

**Fonti**
- Alberi: [EZ-Tree](https://github.com/dgreenheck/ez-tree), generatore per three.js (licenza MIT secondo la pagina del repository: controlla il file `LICENSE`).
- Piante, rocce, arredi, HDRI: [Poly Haven](https://polyhaven.com), CC0.
- Facciate, mattoni, asfalto, tetti: [ambientCG](https://ambientcg.com), CC0.
- Case e grattacieli: volumi costruiti nel codice con facciate CC0. Evita edifici riconoscibili.

**Orizzonte.** I cieli di oggi sono «Pure Sky», solo cielo. Usa HDRI **con paesaggio**, coerenti con lo stadio, oppure `GroundedSkybox` di three.js; poi togli le montagne a piramide. Il sole della scena deve stare dove sta il sole nella foto.

**Fatto quando:** ruotando la camera a 360° non si vedono bordi, vuoti, forme elementari o oggetti sospesi.

## G6 — Luce e «aspetto TV»
*Già fatto: ombra a contatto, antialiasing temporale, scia. Resta il resto; non duplicare ciò che c'è in `src/render/aaa.ts`.*
- Sole allineato all'HDRI, ombre a cascata (addon CSM di three.js), ombra a contatto sotto piedi e palla.
- Occlusione ambientale: [N8AO](https://github.com/N8python/n8ao) con [postprocessing](https://github.com/pmndrs/postprocessing) e antialiasing SMAA.
- Tone mapping e correzione colore per stadio; bloom leggero; profondità di campo solo nei replay.

## Budget e caricamento
- Oggi `public/` pesa 27 MB. Carica ogni stadio solo quando serve, con barra di avanzamento; obiettivo sotto 60 MB per stadio.
- Texture in KTX2 (Basis) per occupare meno memoria video.
- Obiettivi: «alta» 60 fps su PC medio; «bassa» 30 fps su dispositivi vecchi. Prova su un dispositivo vero.

---

# Parte C — Movimento, punto, replay, telecamere, suoni, POV

# R1 — Footwork, spostamenti, busto

> **Dal video (25/12):** anche il video ha «ancora molto footwork da fare» (lo dice il post): i passi e i recuperi restano la tappa R1 + V6. La scivolata sul cemento del #11 è un modello da imitare.

## Perché oggi non sembra vero
In `gait.json` il passo laterale registrato va a **1,52 m/s**, la corsa indietro a **1,06 m/s**. `mocapRun.ts` lascia il posto al passo procedurale oltre 2,6 volte quella velocità: sopra circa **4 m/s di lato** e **2,8 m/s all'indietro** il mocap ha peso zero. Il gioco va fino a 7 m/s, quindi negli scambi si vede soprattutto `movePose` (`poses.ts`): gambe mosse da un seno, busto quasi fermo.

Ho controllato anche le registrazioni Tennis-MoCap: i giocatori restano in circa 1–2 metri. Contengono bene gambe e busto **dentro il colpo**, non le corse per il campo. Non ho trovato un archivio libero di footwork da tennis. Quindi il footwork va **costruito**: non accelerare i clip lenti.

## Soluzione: passi pianificati + piedi bloccati a terra
Nuovo `src/render/footwork.ts` (puro, con test). Ogni piede è in **appoggio** o in **volo**. In appoggio resta fermo nel mondo; in volo va al prossimo punto con un arco. Gambe risolte con IK a due ossa. Il bacino segue la posizione della simulazione.

| Fase | Quando | Cosa si vede |
|---|---|---|
| Attesa | palla lontana | base larga, ginocchia piegate, peso sugli avampiedi, piccoli rimbalzi |
| Split step | mentre l'avversario colpisce | saltello di 5–10 cm, atterraggio largo proprio al contatto |
| Primo passo | subito dopo | passo d'apertura verso la palla, il busto parte prima |
| Passo accostato | fino a circa 2 m | piedi che non si incrociano, busto verso la rete |
| Incrociato / scatto | oltre 2 m | un incrocio, poi corsa vera con anche verso la direzione |
| Passetti | ultimi 0,8 m | 2–4 passi brevi per mettersi alla distanza giusta |
| Appoggio | prima del colpo | piede esterno piantato (open stance) o passo dentro (neutral) |
| Recupero | dopo il colpo | incrociato e poi accostato verso il centro |
| Indietro (smash, lob) | palla alta | gira di fianco e va a passi incrociati, mai camminando all'indietro di fronte |
| Avanti, a rete | palla corta | corsa, split step prima della volée |

La scelta usa distanza, direzione e tempo disponibile, che la simulazione conosce (`predictArrival`).

## Busto (stesso peso delle gambe)
- **Unit turn:** appena si sa il lato, spalle ruotate di 80–100° e anche di 45°, **prima** che parta il braccio.
- Torsione anche/spalle che si carica in preparazione e si scarica nel colpo.
- Inclinazione legata all'**accelerazione**: in partenza si piega verso la palla, in frenata indietro.
- Palla bassa: si piegano le ginocchia, non solo la schiena.
- Testa sulla palla fino al contatto.
- Respiro e spalle più basse quando è stanco.
- Distribuisci la rotazione su `Spine02`, `Spine01`, `Spine` (oggi la posa procedurale tiene la schiena rigida).

## Riferimenti
- Registra un tennista vero (tuo video o con permesso): split step, accostati, incrociati, recupero, scivolata. 60 fps o più, camera ferma, figura intera. Converti con gli strumenti di `MOVIMENTI-E-STADI.md` 1.8.
- I video di partite in TV servono solo a guardare i tempi, non a estrarne animazioni.

## Tempi misurati sul video di riferimento
Uno scambio completo del giocatore vicino, in secondi dal colpo dell'avversario (stime a occhio, ±0,1 s):

| Tempo | Gambe | Busto e racchetta |
|---|---|---|
| 0,0 | split step: base larga, ginocchia piegate | frontale, due mani sulla racchetta |
| +0,3 | spinta e primo passo, anche che si girano | si inclina verso la palla |
| +0,35 → +0,9 | corsa vera | racchetta già portata indietro circa 0,45 s prima del contatto |
| +1,0 | appoggio molto largo (open stance), basso | spalle cariche |
| +1,15 | contatto, piedi fermi | ruota il busto, le gambe no |
| +1,3 → +1,9 | resta piantato, poi spinge con la gamba esterna | chiude il colpo, torna frontale |
| +1,9 → +2,2 | passi accostati e incrociati verso il centro | sempre rivolto alla rete |
| +2,3 | nuovo split step | |

Nel rovescio basso il ginocchio posteriore scende quasi a terra e il busto si piega in avanti; il finale passa sopra la spalla. Velocità di punta osservata: circa 7 m/s.

## Fatto quando
1. In appoggio il piede si sposta meno di 2 cm (test automatico).
2. Nessuna posa salta: ogni giunto meno di 5 cm per passo di simulazione.
3. Split step entro ±80 ms dal colpo avversario.
4. Le spalle sono già girate quando inizia lo swing.
5. Video di 20 secondi di scambio, ripreso di lato e da dietro, approvato da chi gioca.

---

# R2 — Ritmo del punto (nessuna fretta)

> **Dal video (25/12):** tempi concreti misurati: scheda colpo via e camera larga a +1,1 s dal colpo decisivo; «Vincente» e punteggio a +1,5 s; 2,0 s di pausa; stacco al nero 0,2 s; 12,7 s di replay (3 clip); 2 s di esultanza in primo piano; dissolvenza. Vedi V4.

Oggi dopo il punto passano circa 1,7 s (ancora così) (`MATCH.pointPause`). Serve un **regista** (`src/ui/director.ts`) che tiene ferma la simulazione finché la sequenza non è finita.

| Momento | Durata | Cosa succede |
|---|---|---|
| Palla morta | 1–2 s | la palla continua a rotolare, i giocatori rallentano |
| Reazione | 2–3 s | pugno, testa bassa, sguardo al segno; il pubblico reagisce |
| Challenge | 4–6 s | solo se la palla era vicina alla riga (R3) |
| Replay | 4–10 s | solo per punti belli o importanti |
| Ritorno | 3–5 s | camminano alla posizione, asciugamano, corde |
| Punteggio | 2 s | voce dell'arbitro |
| Silenzio e palleggi | 2–4 s | il pubblico tace, poi il servizio |

- Un tasto salta la parte in corso. Impostazione «Ritmo: TV | Rapido».
- Cambi campo con panchine. Punti banali: sequenza più corta.
- **Fatto quando:** un game intero scorre senza tagli bruschi e il salto funziona sempre.

---

# R3 — Replay e challenge

**Replay:** 2–3 inquadrature (lato rete, dietro, primo piano), rallentatore 0,35× solo attorno ai colpi, dissolvenze in entrata e uscita, piedi compresi nell'inquadratura.

**Challenge:** la simulazione conosce il punto esatto del rimbalzo.
1. Calcola il margine tra l'impronta della palla e il bordo esterno della riga, con la stessa geometria che decide la chiamata.
2. Se è entro 8 cm, parte la scena: campo disegnato pulito, la camera segue la traiettoria, plana sul punto, l'impronta ovale si stampa.
3. Scritta «FUORI di 14 mm» oppure «BUONA», con attesa del pubblico (battimani ritmato, poi boato o «ohh»).
4. Opzionale: 3 richieste per set, chi sbaglia ne perde una.

Sulla terra si può mostrare anche il segno vero a terra. Non usare il nome «Hawk-Eye».
**Fatto quando:** test su palle a ±1 mm dalla riga, scena e punteggio sempre coerenti.

---

# R4 — Telecamere

> **Dal video (25/12):** in partita il video usa due camere con tagli automatici (larga «Diretta TV» e spalla ad altezza occhi) e tre inquadrature nei replay (lato basso, dietro l'avversario, primo piano). Vedi V3 e V4; le misure della «Vicina» qui sotto restano il riferimento per la vista manuale.

## Vista «Vicina»: misurata sul video di riferimento
Registrazione dello schermo di 30 s di uno scambio in Top Spin 4 (terra). Posizione ricavata dalle righe del campo (errore 1,7 px su 992×558). **La camera non si sposta: ruota soltanto** a destra e sinistra.

Nelle coordinate del gioco (x = lunghezza del campo, z = larghezza, giocatore a x negativa):

| Valore | Misura |
|---|---|
| Posizione | `(-32.6, 8.9, 0)`, fissa |
| Punto guardato a riposo | `(-3.0, 0, 0)` (inclinazione 16,7° verso il basso) |
| `fov` verticale | 18.9° |
| Rotazione laterale | al massimo ±3,9° (circa ±2 m sul punto guardato) |
| Zoom | si allarga di circa 4,5% quando il giocatore va circa 2 m dietro la linea di fondo |

**Quando si muove.** Il bersaglio cambia circa 0,25 s dopo il colpo **dell'avversario**, verso il lato dove arriva la palla. Poi resta lì, anche mentre colpisci e recuperi, fino al colpo avversario successivo. (Regola dedotta dai tempi del video, da confermare giocando.)

**Come si muove.** Curva a S: parte piano, accelera fino a circa 7°/s, rallenta a lungo arrivando. Tre filtri in cascata con costante 0,28 s riproducono la curva misurata con errore di circa 0,2°:
```ts
const TAU = 0.28, MAX_YAW = 3.9 * Math.PI / 180;
const stage = [0, 0, 0]; // kept between frames, reset only on scene cuts

/** targetZ: lateral arrival point of the incoming ball (from the sim), updated 0.25 s after the opponent's hit */
export function broadcastCamera(cam: PerspectiveCamera, targetZ: number, dt: number) {
  let goal = MathUtils.clamp(targetZ / 3, -1, 1) * MAX_YAW; // full turn from 3 m off centre (to tune)
  const a = 1 - Math.exp(-dt / TAU);
  for (let i = 0; i < 3; i++) { stage[i] += (goal - stage[i]) * a; goal = stage[i]; }
  cam.position.set(-32.6, 8.9, 0);
  cam.lookAt(-3, 0, 29.6 * Math.tan(stage[2]));
  // TODO zoom-out: smoothly widen fov by ~4.5% when the player is ~2 m behind the baseline
  if (cam.fov !== 18.9) { cam.fov = 18.9; cam.updateProjectionMatrix(); }
}
```
Sostituisce l'attuale «vicina» (3,3 m dietro il giocatore). Con i nuovi margini di A6 ricontrolla che la camera resti davanti al muro o passi sopra. Controlla il segno di z a schermo: la camera deve girare **verso** il lato della palla.

## Media e lontana
Ferme a metà campo; se il giocatore esce oltre la riga laterale ruotano un poco, con lo stesso filtro ma più lente (0,45 s). Mai scatti, mai attraversare spalti o teli.

**Fatto quando:** un video del gioco messo accanto a quello di riferimento mostra le stesse righe nello stesso punto dello schermo e la stessa frenata.

---

# R5 — Suoni veri e pubblico

> **Dal video (25/12):** impatti secchi, ambiente basso, applausi forti all'inizio del replay e alla fine, nessuna voce. Il pubblico è di circolo, non da stadio.

*Parziale: ogni stadio ha già un ambiente diverso, ma sintetizzato. Vanno messe le registrazioni.*

Oggi **tutti** i suoni sono sintetizzati (`tools/make-audio.mjs`). Vanno sostituiti con registrazioni.

## Fonti
| Cosa | Fonte | Licenza |
|---|---|---|
| Colpi | [pacchetto «Tennis» di jamesdrake89](https://freesound.org/people/jamesdrake89/sounds/662263/) | CC0 (verificato su questo file) |
| Colpi di un professionista | [jacklilley](https://freesound.org/people/jacklilley/sounds/338122/) | CC0 |
| Colpo singolo | [kletton97](https://freesound.org/people/kletton97/sounds/710041/) | CC0 |
| Serie di colpi | [rasskot](https://freesound.org/people/rasskot/sounds/245428/) | CC0 |
| Passi con scarpe da tennis (su piastrelle) | [SpliceSound](https://freesound.org/people/SpliceSound/sounds/170500/) | CC0 |
| Esultanza di folla (partita sportiva) | [FoolBoyMedia](https://freesound.org/people/FoolBoyMedia/sounds/397434/) | da controllare sulla pagina |

Da Freesound si scarica con un account gratuito: li scarica l'utente in `assets/audio-raw/`.
**Non mettere in un repository pubblico** file di Sonniss GDC o Pixabay: le licenze permettono l'uso dentro un'opera ma limitano la ridistribuzione dei file singoli.

## Da registrare di persona
Non ho trovato archivi liberi con colpi distinti per topspin, slice e piatto, né urli di sforzo con licenza verificata. Basta un telefono in un campo vero:
- 10 colpi per tipo: piatto, topspin, slice, volée, smash, servizio; forte e piano;
- scivolata sulla terra, stridio sul cemento, passi sull'erba;
- 3 voci per gli urli di sforzo, e l'arbitro («fuori», «fallo», punteggi).

## Motore audio
- `tools/build-audio.mjs`: taglia, normalizza e crea lo sprite dai file veri (ffmpeg).
- Almeno 6 varianti per tipo, mai due uguali di fila. Scelta per colpo, potenza e superficie.
- Posizione stereo e volume secondo distanza dalla camera; riverbero diverso per stadio (`ConvolverNode`).

## Pubblico legato alla partita
Stati: brusio → **silenzio** (dal palleggio al servizio) → «ohh» (palla vicina) → mormorio crescente oltre 8 colpi → applauso o boato secondo l'importanza (break, set, match point) → brusio ai cambi campo.
Audio e animazione degli spalti usano lo stesso stato. Il silenzio è parte del suono.
**Fatto quando:** nessun suono sintetizzato nella partita e a occhi chiusi si capisce se è stato un punto normale o un match point.

---

# R6 — Segni sul campo

> **Dal video (25/12):** sul cemento blu si vedono scivolate e segni leggeri (#11): la mappa di stato qui sotto vale anche per la venue «Club Open».

*Parziale: polvere e segni di scivolata esistono in `effects.ts`. Resta la mappa di stato persistente (come in G1).*

Una texture dinamica (canvas) che copre il campo, usata dal materiale del terreno.

| Superficie | Segni |
|---|---|
| Terra | strisce di scivolata con bordo di polvere, impronte, segno ovale della palla allungato secondo velocità e angolo; spazzata a fine set |
| Erba | usura progressiva sulla riga di fondo, erba schiacciata dopo la scivolata, piccola zolla sui colpi forti |
| Cemento / indoor | strisciate di gomma leggere, lanugine della palla |

I segni nascono dagli appoggi veri di R1, non a caso. Aggiorna solo il riquadro cambiato.
**Fatto quando:** dopo un set si vede dove si è giocato e gli fps restano uguali.

---

# R7 — POV
[`kevinz917/pov-tennis`](https://github.com/kevinz917/pov-tennis) non è un gioco: trasforma un video di partita in un replay in prima persona dentro Unreal (prototipo per Windows). Non ho visto un file di licenza: **non copiarne il codice**. Le idee utili:
- occhi agganciati alla testa, con il movimento filtrato;
- sguardo sulla palla, anch'esso filtrato;
- vicino al contatto lo sguardo si aggancia alla posa del corpo;
- racchetta e braccia in vista, passaggi sfumati di circa 0,25 s.

In più: campo visivo 70–80°, piccolo movimento della testa a ogni appoggio (disattivabile, per la nausea), inclinazione nelle corse laterali, mai vedere l'interno del modello, indicatore del punto di rimbalzo ai livelli facili.

**Col telefono:** il telefono resta la racchetta e la TV mostra il POV. Fare da schermo e da racchetta insieme non funziona: mentre fai lo swing non puoi guardarlo. Una modalità con POV sul telefono e comandi a tocco è una tappa a parte.

---

# Parte D — Funzioni di gioco ancora da fare

## Resti di funzioni già fatte
- **Telefono (ex F7):** prova con un telefono vero: su 20 colpi mirati almeno 15 vanno dalla parte voluta. Va fatta da una persona. La TV scrive il colpo riconosciuto e la rotazione si vede sulla palla (A4).
- **Scivolate (ex F9):** la fisica c'è; controlla che si **veda** la posa (affondo, IK sui piedi) e non un corpo che trasla rigido. Vedi R1.
- **Personaggio (ex F10):** mancano carnagione, capelli e vestiti a scelta. Vedi A2.

## F1 — Menu iniziale e QR

> **Dal video (25/12):** il video non mostra né menu né QR; nel nostro gioco restano, ma in partita la TV non mostra barre di comandi (vedi V2).

Schermate:
```
Home:  Gioca · Impostazioni · Comandi
Gioca: Dispositivo (Tastiera | Joystick | Telefono)
       → Giocatori (1 | 2) → Tipo di partita → Stadio → Difficoltà
       → [solo Telefono] Collega il telefono (QR) → Partita
Impostazioni: Personaggio · Stile dei colpi · Qualità · Audio · Vista
Pausa (Esc / Start): Riprendi · Comandi · Impostazioni · Esci al menu
```
- Il QR esiste **solo** nella schermata di collegamento e nella pausa per telefono scollegato. In partita il riquadro `#pair` è nascosto del tutto, non ridotto a icona.
- Con Tastiera o Joystick non si apre nemmeno la connessione PeerJS.
- Il menu si usa per intero con tastiera, mouse, joystick e telefono.
- Cambiare stadio **non** deve ricaricare la pagina: libera la scena vecchia e costruisci la nuova.
- Scelte salvate in `localStorage` (con `try/catch`). I parametri nell'indirizzo restano validi.

**Fatto quando:** da tastiera si arriva in partita senza mai vedere un QR; col telefono, dopo il collegamento il QR sparisce; si cambia stadio senza ricollegare.

## F2 — Tipi di partita
| Nome | Regola |
|---|---|
| Tie-break | Ai 7 punti, scarto di 2 |
| Super tie-break | Ai 10 punti, scarto di 2 |
| Partita lampo | Al meglio di 3 game |
| Set corto | Ai 4 game, tie-break sul 3-3 |
| Un set | Ai 6 game (quello di oggi) |
| Al meglio di 3 set | Classica |

Aggiungi un `format` a `newMatch`; il valore predefinito lascia il comportamento attuale. Tabellone e servizio si adattano al formato.
**Fatto quando:** un test per formato arriva alla vittoria con il punteggio giusto.

## F3 — Comandi e joystick
Crea `src/input/actions.ts`: tastiera, joystick e telefono producono le stesse azioni (`muovi`, `mira`, `caricaColpo`, `colpisci`, `lancia`, `pausa`).
Joystick con la [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API) del browser: nessuna libreria. Il browser lo vede dopo la prima pressione di un tasto: scrivilo nel menu («Premi un tasto del joystick»).

| Azione | Tastiera | Joystick |
|---|---|---|
| Muovi / mira | WASD o frecce | levetta sinistra |
| Topspin | Spazio | A |
| Slice | J | B |
| Piatto | K | X |
| Pallonetto | L | Y |
| Palla corta | I | RB |
| Scatto | Shift | RT |
| Pausa | Esc | Start |

Mostra le icone dei tasti del dispositivo usato ([Kenney Input Prompts](https://kenney.nl/assets/input-prompts), CC0).

## F5 — Servizio

> **Dal video (25/12):** il servizio del video è uno slice a 143 km/h e 2.192 giri/min, con la palla lanciata in alto: conferma i tre tipi e il lancio di questa tappa. Il video 3 (§9) dà i bersagli: piatto **211 km/h, 1.300 giri/min**, rimbalzo 0,9 m alla linea di fondo; slice **180 km/h, 2.500**, 1,0 m; kick **157 km/h, 3.500**, 1,2 m; lancio a 1,66 m; fasi e tempi del servizio (TOSS −0,8 s → LANDING +0,2…+0,4 s). I valori della tabella sotto (140 / 120 / 105) si alzano in V6.

1. **Rimbalzi:** il giocatore palleggia a terra finché non parti.
2. **Lancio** (primo tasto): la mano alza la palla, che sale e scende con fisica vera.
3. **Colpo** (secondo tasto): il momento migliore è al punto più alto raggiungibile. La barra lo mostra.

| Tipo | Tasto | Effetto |
|---|---|---|
| Piatto | K / X | Il più veloce, poco margine sulla rete |
| Slice | J / B | Curva laterale, rimbalzo basso |
| Kick | Spazio / A | Rimbalzo alto verso l'esterno, il più sicuro |

La mira si sceglie dentro il riquadro di servizio durante il lancio. Col telefono: tocco su «Lancia», poi swing; il tipo viene dal gesto.
**Fatto quando:** i tre servizi si distinguono a occhio per traiettoria e rimbalzo; falli e doppi falli funzionano.

## F11 — Stile dei colpi
In Impostazioni si sceglie un preset per colpo, con anteprima animata. Nomi inventati, mai di atleti veri.
Registrazioni in Tennis-MoCap con swing puliti (da aggiungere alla tabella `STROKES` di `build_clips.py`):

| Colpo | Candidati |
|---|---|
| Diritto | `jgacosta`, `jarua_Derecha_18seg`, `cferrero`, `adorozco` |
| Rovescio a una mano | `astrejos`, `jsguevara_Reves_10seg` |
| Rovescio a due mani | `jarua`, `jgacosta`, `secheverri`, `mrios` |
| Servizio | `jgacosta`, `secheverri`, `jsgiraldo`, `jdescobar` |
| Smash | `jarua`, `jpcardona`, `lvargas` |
| Volée | da scegliere insieme (diritto e rovescio della stessa persona) |

Ho controllato solo che il programma trovi swing puliti, **non** che gli stili si vedano diversi. Genera i clip, guardali in `/mocap-preview.html` e tieni 3 preset per colpo, quelli davvero distinguibili. `astrejos`, `jangel`, `lvargas` e `mrios` sono donne: utili per il personaggio femminile.
Lo stile cambia solo l'aspetto, non la forza del colpo. Licenza CC BY-SA 3.0 (già in uso).

---

---

# Prompt da dare all'AI insieme a questo file

> Leggi `AGENTS.md`, `docs/FLUSSO-TASK.md`, questo documento e `docs/VIDEO-RIFERIMENTO.md`. Il codice è al commit `2078bef` o successivo: controlla `git status` e `git log`. C'è una sola sessione di lavoro: non esistono file di un altro processo. Lavora **solo sulla prima tappa non fatta del flusso** (oggi Passo 1: V5 + G4 + G6; poi Passo 2: V3 + R4) e aggiorna lo stato in `docs/FLUSSO-TASK.md` a fine tappa. Scrivi un piano breve, implementa, esegui `npm test` e `npm run build`, mostra screenshot o video affiancati al riferimento vero (per V1–V7 i fotogrammi del video descritti in `docs/VIDEO-RIFERIMENTO.md`), aggiorna `assets/CREDITS.md` se aggiungi asset, metti in commit solo i tuoi file, poi fermati. Non disegnare persone, racchette o pubblico con geometria fatta a mano. Se un asset richiede un account, un pagamento o ha licenza dubbia, chiedimelo. Non usare il nome «Tennis Ultra» né i loghi del video.

## Decisioni per chi possiede il progetto

- **Budget GLB** (`tests/diet.test.ts`: 40–65 file, < 1,25 MB l'uno, < 10 MB in tutto): serve ampliarlo per la venue «Club Open», i raccattapalle ragazzi e i completi tennis? Proposta: budget per stadio caricato a richiesta.
- **Venue del cemento**: sostituire il «Grande catino» con «Club Open» (come il video) o tenere entrambi (`?stadio=catino`)?
- **HUD TV**: confermare placca a 3 colonne senza orologio/stamina/servizio sulla TV (stamina e feedback restano sul telefono) e barra comandi nascosta in partita (tasto `H` per mostrarla).
- **Regia**: confermare regia automatica larga/spalla come default, con le viste manuali sui tasti `1`–`4`.
- **Replay**: confermare replay del punto intero (~12–15 s) dopo ogni punto, saltabile con uno swing o un tasto; punti brevi con una sola clip.
- **Trailer e filmati**: quando il gioco è pronto, vuoi anche un nostro trailer con lo schema del §8 (4 parole, vetrina 8 colpi, tre servizi, punto condensato, titoli nostri) e un filmato dei tre servizi come §9? Si preparano in V7; non sono tappe di gioco.

## Non verificato

- Nessuna prova su telefono o TV veri.
- Qualità, abiti e dita dei modelli MPFB2 e Rocketbox: da controllare aprendoli.
- Licenze di 3DTennisDS, KIT e del pacchetto mocap di Rohr.
- Misure laterali dei grandi stadi: fonti indirette.
- Velocità e margini proposti per il gioco sono punti di partenza, da regolare giocando.
- I tempi del video (contatti dei 19 colpi, tagli di camera) sono misurati a ±0,1–0,2 s da fotogrammi a 10 fps; il rallentatore delle clip è stimato a ~0,35×.
- Il significato del sottotitolo «blu, vicino» / «bianco, lontano» è dedotto (colore maglia + metà campo).
- Nei due video più recenti i numeri del servizio cambiano (trailer 204/176/153 km/h; video 3 211/180/157 km/h) e salgono frame per frame: sono letture del simulatore in momenti o build diversi. I tempi di §8–§9 sono letti a 0,5–1 fotogramma al secondo (±0,1–0,2 s). Le velocità della testa della racchetta e i gradi delle didascalie sono del video, non misure nostre.
- I crediti del riferimento citano CMU Motion Capture Database e 100STYLE (Mason et al., CC BY 4.0): non verificati né usati da noi.
