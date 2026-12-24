# Colpi e animazioni (Tappa 3)

> Nota (24/12, tappa F6): le volée ora si giocano. Vedi la sezione «Volée, schiacciata e gioco a rete» in fondo.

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
- **Niente carica**: la volée usa la stessa finestra di colpo degli altri colpi (impatto dolce a 0,13 s dalla pressione del tasto). La mira manuale e la carica arrivano con F4; per ora il bersaglio resta quello di sempre (vicino alle righe, con errore secondo la qualità).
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
