# Colpi e animazioni (Tappa 3)

> Nota (24/12): le volée sono animate, ma la simulazione attuale accetta il colpo della racchetta solo dopo un rimbalzo (`src/sim/match.ts`). Quindi in partita la volée non si può ancora giocare: arriva con la tappa F6 (a rete).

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
