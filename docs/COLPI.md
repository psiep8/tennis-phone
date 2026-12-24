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

Vale per chi gioca con la tastiera (Posto 1; in due giocatori anche il Posto 2 ha potenza e tempo, senza mira). Anche il telefono usa gli stessi campi: vedi «Telefono: carica, mira e tempismo (F7)» in fondo. Il joystick arriverà con F3.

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
- **Non provato nel browser**: un telefono vero che usa potenza e mira (F7), il joystick (F3), una TV vera, la mira del Posto 2 in due giocatori (ha potenza e tempo, mira al centro).

## Telefono: carica, mira e tempismo (F7, 24/12)

La potenza, la mira e il tempismo del telefono arrivano agli stessi campi della tastiera (`power`, `aimX`, `aimY`, `dev`). Il personaggio si muove da solo (F6); il giocatore col telefono carica, mira e colpisce.

- **Tieni premuto un dito** sull'area di gioco del telefono: parte la carica, la barra si riempie in 0,8 s (come il tasto) e il PC mostra barra e anello giallo (Facile/Normale). Il puntino nel cerchio «mira» del telefono segue il dito e la riga dice «Carica …% · mira …».
- **Trascina il dito** tenendolo premuto: a destra/sinistra cambi l'angolo, in su/in giù la profondità (70 px da dove hai iniziato = tutto a destra/sinistra o profonda/corta; `PHONE.aimDragPx`).
- **Rilascia** il dito: colpo topspin con la potenza caricata e la mira scelta; l'istante del rilascio è il picco dello swing (come per il tasto). Un tocco leggerissimo dà un colpo debole.
- **Con i sensori**: puoi anche fare lo swing del braccio mentre tieni un dito premuto. Il gesto sceglie il tipo di colpo (topspin, slice, piatto, palloncino, palla corta), la potenza è quella della carica e la mira quella del dito; la carica si consuma e il dito va alzato (alzandolo non parte un secondo colpo). Senza dito premuto il gesto usa la potenza dello swing (quella calibrata con le 3 prove) e mira al centro.
- **Scivolate (senza sensori)**: una scivolata veloce (entro 250 ms, `PHONE.flickMaxMs`) resta il colpo dal gesto di prima (in alto topspin, in basso slice, dritto piatto…) e la mira viene dal trascinamento; una pressione più lunga è carica e rilascio.
- **Cosa viaggia**: la carica e la mira vanno al PC sul canale «live» (inaffidabile, ogni 50 ms; il PC le tiene per 300 ms, `PHONE.holdGraceMs`); lo swing va sul canale affidabile con potenza, mira e istante di picco (`t`). Il PC riavvolge al picco (al massimo 150 ms) e inserisce lo swing con quei valori; se il picco è nel futuro lo swing parte subito. Se il canale «live» perde dei messaggi, lo swing porta comunque i valori finali.
- **Posto 2 (due giocatori)**: anche il secondo telefono porta potenza, mira e tempo del proprio swing; la barra sul PC resta quella del Posto 1.
- **Tempismo col telefono**: al picco dello swing la racchetta è nel punto dolce; se la palla entra nel raggio di racchetta dopo il picco il contatto cade più avanti nello swing → «Tardi!» e palla tirata di lato (fuori se molto tardi). Il contatto non può cadere prima del picco, quindi col telefono non compare «Presto!»: quella scritta resta per la tastiera.

### Prove fatte (24/12)
- `tests/f7.test.ts`, 6 test: protocollo (swing e live con mira/tenuta, messaggi vecchi ancora validi, valori fuori scala tagliati, campi errati rifiutati); la tenuta del telefono muove il mirino in modo assoluto, rallenta il personaggio e lo swing fissa potenza e mira del telefono (le frecce restano invariate); potenza → velocità, mira → lato di caduta, tempismo → Perfetto/Presto/Tardi col feedback HUD; il riavvolgimento porta potenza e mira del telefono dentro il colpo (e senza quei dati resta il default 0,5 e centro); il secondo telefono in due giocatori; il modulo del tocco (trascinamento, carica, limiti).
- **Prova nel browser** (Chromium, 1280×720, dev server, telefono simulato con gli stessi ingressi del link): pagina di gioco, tenuta con mira −0,7 / +0,5 → barra al 66% e poi piena, anello giallo a (9,95; −2,17), mirino −0,7/+0,5, personaggio fermo. Colpo del telefono 0,85 di potenza, mira −0,7/+0,5, picco sulla palla → 113 km/h verso sinistra, «Perfetto!», lampo, barra all'85% arancione, anello nascosto. Colpo in ritardo (contatto a 0,216 s) → «Tardi!», tono debole, traiettoria alzata. Pagina del telecomando in modalità scivolate: dito tenuto 0,6 s e trascinato → barra 0,752, cerchio mira acceso, puntino a (19,6; −14) px, «Carica 75% · mira destra profonda»; al rilascio «Topspin · 100% · mira destra profonda»; scivolata veloce in basso → «Slice · 100% · mira centro corta»; in alto a destra → «Topspin · 100% · mira destra profonda»; tocco leggerissimo → «Topspin · 2% · mira centro media». Nessun errore in console, nessuna risorsa fallita.
- **Non provato**: un telefono vero collegato (canale «live» vero e sensori durante la tenuta), una TV vera. Checklist in `docs/PROVA-TELEFONO.md`.
