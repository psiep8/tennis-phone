# Colpi e animazioni (Tappa 3)

> Nota (24/12, tappa F6): le volée ora si giocano. Vedi la sezione «Volée, schiacciata e gioco a rete» in fondo.
> Nota (24/12, tappa F4): tieni premuto il tasto del colpo per caricare, mira con le frecce e rilascia per colpire. Vedi «Mira, potenza e tempismo» in fondo.

Dieci colpi, ognuno con preparazione, impatto e finale. Il tipo di colpo lo decide la simulazione quando parte lo swing (`src/sim/stroke.ts`, campo `swingStroke` / `aiStroke` in `match.ts`); il personaggio lo segue usando i punti chiave della racchetta in `src/render/strokes.ts`. Il nome resta fissato per tutta l'animazione, anche nel replay.

## Ordine di scelta (`chooseStroke`)
1. Servizio → `serve`
2. Palla sopra 1,80 m → `smash` (`STROKE.smashHeight`)
3. Palla senza rimbalzo → volée di diritto o di rovescio (`volleyFh`, `volleyBh`)
4. Palla oltre 0,85 m di lato → `recover` (`STROKE.recoverLateral`), dal lato della palla
5. Colpo `slice` o `drop` → diritto o rovescio slice (`forehandSlice`, `backhandSlice`)
6. Palla sul rovescio → `backhand1` o `backhand2` secondo `backhand`
7. Altrimenti → `forehand`

## Parametro
- `?rovescio=1` rovescio a una mano; `?rovescio=2` (predefinito) rovescio a due mani.

## Gambe
- Sotto 4 m/s passi laterali, sopra passi incrociati (`CROSS_STEP_SPEED` in `src/render/anim.ts`).
- Corsa in avanti e passi indietro (usa anche `vx`; attivi dal 23/12 con il movimento avanti/indietro: vedi `docs/MOVIMENTO-E-VISTE.md`).

## Screenshot
In `docs/screenshots/strokes/` ogni tavola mostra il colpo a preparazione, impatto (con la palla nelle corde) e finale; per il servizio ci sono anche la partenza e la trophy pose.

| Colpo | File |
|---|---|
| Diritto | `01-diritto.webp` |
| Diritto slice | `02-diritto-slice.webp` |
| Rovescio a una mano | `03-rovescio-una-mano.webp` |
| Rovescio a due mani | `04-rovescio-due-mani.webp` |
| Rovescio slice | `05-rovescio-slice.webp` |
| Schiantata | `06-schiantata.webp` |
| Volée di diritto | `07-volee-dritto.webp` |
| Volée di rovescio | `08-volee-rovescio.webp` |
| Recupero | `09-recupero.webp` |
| Servizio | `10-servizio.webp` |

## Volée, schiacciata e gioco a rete (F6, 24/12)

- **Dove arriva il giocatore**: con `↑` (o `W`) si arriva fino a **−1,0 m dalla rete** (`PLAYER.xMax` in `src/config.ts`); prima ci si fermava alla linea di servizio (−6,4 m).
- **Volée senza rimbalzo**: la racchetta colpisce anche una palla che non è ancora rimbalzata (`bounces === 0`), purché non sia un servizio (il servizio va lasciato rimbalzare) e purché la palla sia dalla propria parte del campo: non si colpisce oltre la rete. L'animazione è `volleyFh` o `volleyBh` (regola 3 di `chooseStroke`).
- **Schiacciata**: palla sopra 1,80 m all'inizio dello swing → `smash`, anche a rete in volée.
- **Carica e mira (F4)**: valgono anche per la volée. Tieni premuto il tasto del colpo, mira con le frecce e rilascia; l'impatto dolce resta a 0,13 s dal rilascio (vedi «Mira, potenza e tempismo» in fondo).
- **IA a rete** (`AI.net` in `src/config.ts`, logica in `src/sim/ai.ts`):
  - se una palla dell'umano rimbalza corta sul lato IA (entro 7,4 m dalla rete), l'IA sceglie di attaccare la rete;
  - sceglie il punto d'incontro più avanzato che riesce a raggiungere in tempo (volée in aria o colpo dopo il rimbalzo) e colpisce lì; quando la palla è andata via corre al posto di rete (2,2 m dalla rete);
  - se l'umano sta a rete (più vicino di −4,0 m), l'IA risponde con un **passante** sul lato libero (profondità 7,2–10,2 m, lato 2,4–3,9 m) oppure, nel 40% dei casi, con un **pallonetto** alto e profondo (10,2–11,2 m);
  - se il pallonetto la supera, l'IA arretra e lo va a riprendere; su un pallonetto abbastanza alto da superare i 2,35 m resta a rete e lo guarda passare.
  - L'IA continua a giocare topspin dal fondo come prima; il sorteggio dei colpi non cambia quando l'umano non è a rete.
- **Telefono, movimento in profondità** (completamento F6, 24/12; `stepAutoMoveAll` in `src/sim/autoMove.ts`): con il solo telefono il personaggio **si avvicina da solo alle palle corte** (palla che rimbalza entro 6,6 m dalla rete, cioè dentro o subito dietro la linea di servizio; `PLAYER.auto.shortX`). Sceglie il punto d'incontro più avanzato dietro il rimbalzo che riesce a raggiungere in tempo (stessa idea dell'IA a rete), ci arriva di corsa e aspetta la palla lì; la mira laterale (0,7 m di lato) si calcola su quel punto. Dopo il colpo, o se la palla è fuori portata, **rientra a fondo campo** a 7,0 m/s; a ogni nuovo punto riparte da −12,35. Il servizio non lo fa avanzare (si risponde dal fondo). I tasti `↑`/`↓` vincono sempre sull'automatico. In due giocatori lo stesso automatico vale anche per il Posto 2.

### Prove fatte (24/12)
- `tests/netPlay.test.ts`, 9 test: volée di diritto e di rovescio prima del rimbalzo (e la palla atterra dentro), niente volée sul servizio, niente racchetta oltre la rete, schiacciata su palla alta, volée dell'IA a rete, IA che attacca la rete su palla corta e colpisce in avanzata (e si ferma al posto di rete), palla profonda che tiene l'IA al fondo, scelta passante/pallonetto e traiettoria sopra la rete, arretramento dell'IA sul pallonetto.
- `tests/autoDepth.test.ts`, 5 test (completamento F6): con il telefono su una palla corta il personaggio avanza e incontra la palla dentro il campo; con la sola tastiera resta in fondo; una palla profonda lo tiene in fondo e un servizio nel riquadro non lo tira avanti; dopo il colpo rientra a −12,35; i tasti vincono sull'automatico; prova diretta di `stepAutoMoveAll` (attesa, posizione d'incontro, ritorno).
- `tests/movement.test.ts` aggiornato: il limite in avanti ora è −1,0 m; la palla sintetica di quel test è corta, quindi con il telefono il personaggio avanza (lo dice il test stesso).
- `tests/match.test.ts`: il robot di prova ora prevede l'arrivo al piano della racchetta del giocatore (che con l'automatico può essere avanti) invece che alla linea di fondo fissa; la prova del rewinds usa `inReach` con la posizione reale del giocatore.
- `tests/match.test.ts`: lo scambio lungo con l'IA controlla la pallina in gioco a ogni passo (prima guardava solo l'ultimo istante, quando la palla morta può già rotolare fuori).

## Mira, potenza e tempismo (F4, 24/12)

Vale per chi gioca con la tastiera (Posto 1; in due giocatori anche il Posto 2 ha potenza e tempo, senza mira). Anche il telefono usa gli stessi campi: vedi «Telefono: potenza, mira e tempismo (F7)» in fondo. Il joystick arriverà con F3.

- **Tieni premuto, mira, rilascia**: tieni premuto `Spazio` (topspin), `J` (slice), `K` (piatto), `L` (pallonetto) o `I` (palla corta). Mentre tieni premuto:
  - la barra di potenza in basso si riempie in 0,8 s (`SHOT.power.chargeTime`); a 0,8 s è al massimo;
  - le frecce (`← →` angolo, `↑ ↓` profondità) spostano il mirino invece del personaggio; il personaggio rallenta (45% della velocità, `PLAYER.chargeSlow`);
  - sul campo compare un anello giallo nel punto mirato (solo a difficoltà Facile e Normale; a Difficile niente anello).
  Quando lasci il tasto parte lo swing: il tempo tra rilascio e impatto decide il tempismo, la potenza e la mira restano quelli del momento del rilascio. Un clic breve (`Spazio` giù e su) è un colpo normale con potenza 0,5.
- **Mira** (`aimTarget` in `src/sim/matchShots.ts`): il mirino parte al centro; la profondità parte da quella naturale del colpo (la media tra profondità minima e massima del tipo di colpo) e si sposta di ±1,8 m con `↑ ↓` (da 1,2 a 11,0 m dalla rete); l'angolo si sposta di ±3,1 m con `← →`. Il bersaglio non è casuale: lo decide la mira.
- **Potenza**: da 0 (tocco) a 1 (0,8 s). A 0,5 la velocità è quella di sempre; a 1 è il 20% più veloce, a 0 il 20% più lento (`velocità × (1 + 0,4 × (potenza − 0,5))`). Più potenza = più veloce ma più errore; meno potenza = più sicura ma più attaccabile. La barra diventa arancione sopra l'80%.
- **Errore**: `errore = base(0,085) × difficoltà × (1 + tempismo² × 3) × (1 + potenza² × 0,8) × scomodità`. Difficoltà: Facile 0,85, Normale 1, Difficile 1,15. Scomodità: `1 + 0,5 × (1 − qualità in altezza) + 0,5 × (1 − qualità laterale)`. La stanchezza arriverà con F8 (per ora il fattore è 1). L'errore è una deviazione gaussiana attorno al punto mirato: con tempismo perfetto e stessa mira la palla cade entro 0,5 m dal punto mirato a ogni prova (misurato: al massimo 0,30 m a potenza 0,5, 0,41 m a potenza 0,8).
- **Tempismo** (`timingDev` in `src/sim/rules.ts`): `dev` va da −1 (rilascio al primo istante utile, 0,02 s) a +1 (rilascio a 0,24 s); 0 è l'impatto dolce (0,13 s).
  - `|dev| ≤ 0,3` → **Perfetto**: scritta «Perfetto!», lampo bianco sullo schermo, suono dedicato, velocità ×1,04 ed errore minimo.
  - `0,3 < |dev| < 0,45` → **Buono**: nessuna scritta, errore intermedio.
  - `|dev| ≥ 0,45` → **Debole** con scritta **«Presto!»** (rilascio anticipato) o **«Tardi!»** (ritardato); la palla viene tirata di lato dal lato del tempismo sbagliato.
  - `|dev| > 0,6` → l'angolo di lancio cambia: **presto** la palla scende (spesso in rete), **tardi** sale (spesso fuori). A `dev` −1 finisce in rete 30 volte su 30, a +1 fuori 30 volte su 30; a ±0,8 resta dentro quasi sempre, a ±0,4 sempre.
- **HUD** (`src/ui/hud.ts`, `index.html`, `src/style.css`): barra di potenza `#power`/`#power-fill` (visibile mentre tieni premuto e fino a 0,2 s dopo l'impatto), lampo `#flash`, messaggi «Presto!», «Tardi!», «Perfetto!» dal feedback dei colpi (solo per chi colpisce).
- **Tastiera** (`src/input/keyboard.ts`): lo swing parte al rilascio del tasto (prima partiva alla pressione); un solo tasto di colpo per volta; se la finestra perde il fuoco la carica si annulla senza colpire. `holdMs` misura quanto è durata la pressione.

### Prove fatte (24/12)
- `tests/f4.test.ts`, 5 test: con tempismo perfetto e stessa mira la palla cade entro 0,5 m dal punto mirato a ogni prova (270 prove); la difficoltà scala l'errore e ogni tipo di colpo tiene la sua profondità; la potenza aumenta velocità ed errore e il tempo di pressione la imposta attraverso `stepMatch`; uno swing vero attraverso `stepMatch` dà Presto/Tardi, sposta la palla di lato e con tempismo molto sbagliato trova rete o fuori; il feedback HUD legge Presto/Tardi/Perfetto solo per chi colpisce.
- Prova nel browser (Chromium, 1280×720, dev server, tastiera vera con eventi `keydown`/`keyup`): partita senza telefono, palla in arrivo, `Spazio` tenuto 0,53 s con `←` e `↑` → barra al 66%, mirino giallo a fondo campo sinistro, personaggio fermo sulla mira; al rilascio destro a 104 km/h con «Perfetto!», lampo e mirino nascosto. Con rilascio anticipato (0,16 s di carica): «Presto!» e palla in rete. A difficoltà Difficile la barra si riempie ma il mirino resta nascosto.
- **Non provato nel browser**: un telefono vero che usa potenza e mira (F7), il joystick (F3), una TV vera.

## Telefono: potenza, mira e tempismo (F7, 24/12; rifatto come da piano MD)

Il telefono è la racchetta: si gioca muovendo il braccio con il telefono in mano verso la TV; il personaggio si muove da solo (F6). Niente dito sullo schermo: il dito serve solo per il «Menu TV» e per le scivolate di ripiego.

- **Potenza dallo swing**: la velocità del gesto rispetto alle 3 prove di calibrazione (`SwingDetector.powerReference`) dà `power` (0..1), come la carica del tasto: più forte = più veloce ma più errore.
- **Tipo di colpo dal gesto** (`classifyShot` in `src/controller/swing.ts`, tabella del piano F7): basso → alto topspin; alto → basso slice; dritto veloce piatto; dal basso lento pallonetto; breve e leggero palla corta. Il **servizio** arriva quando tocca servire; la **schiacciata** quando la palla è alta all'inizio dello swing (sopra 1,80 m); la **volée** quando si colpisce prima del rimbalzo (F6). Diritto o rovescio lo decide il lato della palla.
- **Mira col tempismo, come Wii Sports** (piano F7): in anticipo = incrociata (a sinistra per un destro), al momento giusto = centro, in ritardo = lungolinea (a destra). Nel codice: `dev` (`timingDev`) × `SHOT.aim.timingAim` (1,6) si somma alla mira del colpo, quindi |dev| 0,3 dà ±0,5 di lato e da 0,62 in poi tutto il lato (±3,1 m). `swingTimingAim` (`MatchInput` / `SwingSpec`) accende la mira a tempo solo per i colpi del telefono: la tastiera resta col mirino. I colpi molto sbagliati restano come in F4: «Presto!» abbassa la traiettoria, «Tardi!» la alza.
- **Correzione del 24/12: prima il telefono mirava solo a destra o al centro.** Il riavvolgimento faceva partire lo swing dal picco, con il punto dolce sul picco (`swingT = contactSweet` già al passo del picco): il contatto cadeva sempre dopo il picco (`dev ≥ 0`) e la palla andava solo a destra o al centro. Ora `applySwingAt` in `src/sim/rewind.ts` fa ripartire lo swing da `contactSweet` (0,13 s) **prima** del picco, cioè dal passo registrato che copre l'inizio dello swing (almeno il passo 1; se la storia è più corta di 0,13 s + 0,15 s lo swing parte già iniziato dal passo più vecchio, con lo stesso timer che arriva a `contactSweet` esattamente al picco). Così la palla può essere colpita **prima del picco** (contatto in anticipo nello swing, `dev` negativo → «Presto!», palla a sinistra) oppure **dopo il picco** (`dev` positivo → «Tardi!», palla a destra); picco sull'ingresso della palla nel riquadro → «Perfetto!», al centro. Se il picco è nel futuro o la storia è troppo corta (`pending` in `main.ts`) lo swing parte al passo dopo con `lead = contactSweet − quanto manca al picco` (mai sotto 0): anche lì l'anticipo può ancora colpire prima del picco.
- **Direzione del gesto, al massimo 30%**: la calibrazione è di 3 swing guidati — a sinistra, al centro, a destra (`CALIB_PROMPTS`). `calibrateDirection` usa il valore grezzo di `direction` dei tre swing: sinistra = estremo sinistro, destra = estremo destro, centro = zero; se sinistra e destra differiscono meno di 2 × 0,12 la calibrazione si spegne (nessuna correzione). A ogni swing `directionOffset` dà −1..1 (zona morta 0,15) e il PC lo moltiplica per `SHOT.aim.dirAim` = 0,3: al massimo il 30% del lato.
- **Cosa viaggia**: la potenza live va ogni 50 ms sul canale inaffidabile (barra sul telefono; il PC non ne ha bisogno); lo swing va sul canale affidabile con picco `t`, potenza, direzione calibrata e tipo di colpo. Il PC riavvolge al picco (al massimo 150 ms) con `{ shot, power, aimX: direzione × 0,3, aimY: 0, timingAim: true }` e rigioca dal passo dell'inizio dello swing (0,13 s prima del picco, dentro la storia di 200 ms); se il picco è nel futuro lo swing parte subito, con l'anticipo che resta fino al picco.
- **Posto 2 (due giocatori)**: il secondo telefono usa lo stesso percorso (`p2Power`, `p2AimX`, `p2.timingAim`).
- **Scivolate (senza sensori)**: scivola il dito in alto (topspin), in basso (slice), di lato (la componente orizzontale dà la direzione, fino al 30%); la velocità della scivolata dà la potenza. Anche qui la mira principale è il tempismo.
- **Cosa è stato tolto**: la tenuta del dito con carica e cerchio «mira» della prima versione F7 non c'è più. Anche il conflitto tra potenza live dei sensori e tenuta sparisce: la tenuta non esiste. `holdAimX/Y` restano nel sim per compatibilità, nessuno li manda.

### Prove fatte (24/12)
- `tests/f7.test.ts`, 7 test: protocollo (messaggi vecchi ancora validi, campi opzionali mira/tenuta, valori tagliati, tipi errati rifiutati); calibrazione direzione (sinistra = −1, centro = 0, destra = +1, metà = 0,5, limiti, spenta se i tre swing si somigliano); mira col tempismo (anticipo → sinistra, ritardo → destra, dolce → centro; tastiera invariata; etichette Perfetto/Presto/Tardi); potenza → velocità, direzione ≤ 30%, tipo di colpo (palla corta corta, topspin profondo); riavvolgimento che porta potenza, direzione e mira a tempo nel colpo (e default del vecchio comando); **riavvolgimento con palla in arrivo: picco 55 ms dopo l'ingresso nel riquadro → «Presto!», palla a sinistra; picco 55 ms prima → «Tardi!», palla a destra; picco sull'ingresso → «Perfetto!», al centro (tutti in campo)**; secondo telefono con potenza e mira a tempo.
- **Prova nel browser** (Chromium, 1280×720, dev server, telefono simulato con gli stessi ingressi del link): pagina di gioco, colpo dolce con direzione +0,3 → `aimX` 0,09, 113 km/h, «Perfetto!», palla a destra (vz +0,19); direzione −0,3 → vz −0,32; colpo slice → tipo `slice`, 80 km/h. **Prova della correzione (palla in arrivo a 4 m/s, picco 50 ms prima del messaggio): palla che entra nel riquadro prima del picco → «Presto!», debole, vz −3,65, atterra a z −3,14 (sinistra, in campo); palla che entra dopo il picco → «Tardi!», debole, vz +2,79, atterra a z +2,38 (destra, in campo); palla che entra sul picco → «Perfetto!», vz −0,22, atterra a z −0,12 (centro), 103 km/h.** Pagina telecomando in modalità scivolate: niente cerchio mira né puntino nel DOM, nuovo suggerimento; scivolata in alto a destra → «Topspin · 93% · verso destra»; in basso a sinistra → «Slice · 77% · verso sinistra»; in alto corta → «Palla corta · 60%»; barra a zero dopo il rilascio.
- **Non provato**: un telefono vero (sensori, calibrazione sinistra/centro/destra col braccio, direzione reale, mira a tempo in partita), una TV vera. Checklist in `docs/PROVA-TELEFONO.md`.

## Stamina (F8, 24/12)

Valore 0–100 per entrambi i giocatori (`src/sim/stamina.ts`, costanti `STAMINA` in `src/config.ts`). Lo stato è in `match.stamina[0]` (tu) e `match.stamina[1]` (avversario o Posto 2); il riavvolgimento lo salva e lo ripristina con il resto dello stato.

- **Cala**:
  - **metri corsi**: 0,7 per metro (`drainRun` in `stepMatch`, per il giocatore e per l'IA/Posto 2); **scatto** sopra 5 m/s = il doppio per metro;
  - **colpi a piena potenza**: potenza ≥ 0,9 → 1,5 (`drainSwing` in `hitBall`; l'IA non ha potenza);
  - **allunghi**: qualità laterale del contatto < 0,45 → 1,5 (umano e IA);
  - **scambi oltre 8 colpi**: ogni colpo dal 9° in poi → 0,6;
  - **scivolate**: 1,2 (`drainSlide`; dal 24/12 usata da F9, vedi `docs/MOVIMENTO-E-VISTE.md`);
  - **superficie**: terra ×1,25, cemento/indoor ×1, erba ×0,80 su ogni costo.
- **Recupera**: tra un punto e l'altro +15, ai cambi campo +35 (fine game con totale game dispari, in `awardPoint`), a ogni set tutto pieno; a inizio partita e dopo «Rigioca» 100. Il recupero vale per entrambi.
- **Effetti sotto 60** (`fatigue = (60 − valore) / 60`):
  - velocità di movimento fino a −20% e partenza più lenta (accelerazione −20%): `speedMul` passata a `stepAutoMoveAll` (nuovo parametro `vig`) e alla corsa manuale; IA: `stepAi(..., speedMul)` scala velocità e accelerazione;
  - errore di mira fino a +60% (`errorMul` in `hitBall`, umano e IA);
  - potenza massima fino a −12%: `powerCap` taglia `swingPower` e `p2Power` al momento dello swing.
- **Sotto 30**: il giocatore si piega in avanti con le mani vicino alle ginocchia e respira tra i punti (`Mood = 'tired'` in `anim.ts`, posa in `poses.ts` con oscillazione del busto; `tiredMood` in `main.ts` la mostra nelle fasi `dead` e `serve`).
- **HUD**: barra piccola sotto ogni nome nella placca (`#sb-stam-0/1` in `index.html`, `.sb-stam` in `style.css`, aggiornata in `hud.ts`); sotto 30 diventa arancione (`.low`).

### Prove fatte (24/12)
- `tests/f8.test.ts`, 6 test: effetti sotto 60 (velocità −20%, partenza, errore +60%, potenza −12%, superfici); costi (metri, scatto doppio, piena potenza, allungo, colpi oltre l'8°, scivolata) e recuperi (+15, +35, set pieno, tetto 100); partita: scambio duro di 20 colpi → entrambi sotto 60 (umano più stanco dell'IA), punto +15, cambio campo +35, set a 100; effetti in partita: potenza tagliata e palla più lenta, errore più largo sotto 60 e identico a 60/100; corsa all'80% a stanchezza 0 e IA più lenta con `speedMul`; posa «stanco» piegata e con respiro, altre pose invariate.
- **Prova nel browser** (Chromium, 1280×720, dev server): la scheda era in secondo piano (niente frame automatici), quindi la placca è stata aggiornata chiamando `hud.update` e la posa disegnata con `views.player.update` più un render manuale. Barra di TU a 22% con classe `low` (arancione sotto 30), AVVERSARIO a 48% senza `low`; schermata con il giocatore piegato in avanti, racchetta bassa vicino al ginocchio. Nessun errore in console.
- **Non provato**: una partita giocata in diretta con lo scambio da 20 colpi (la scheda non era visibile: il ciclo del gioco non girava), il respiro in movimento, una TV vera.
