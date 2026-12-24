# Movimento e viste (23/12)

Il giocatore ora si muove anche in avanti e indietro, e le telecamere sono quattro (la vecchia «Bassa» è stata tolta: era una copia della «Lontana», più vicina e più alta).

## Comandi

| Tasto | Azione |
|---|---|
| `←` `→` o `A` `D` | laterale (destra/sinistra) |
| `↑` o `W` | avanti, verso la rete |
| `↓` o `S` | indietro, verso il fondo campo |
| `Spazio`, `J`, `K`, `L`, `I` | colpi: tieni premuto per caricare, mira con le frecce, rilascia per colpire (F4: vedi `docs/COLPI.md`) |
| `1`–`4` o `C` | vista: Lontana, Media, Vicina, POV occhi |
| `R` | replay slow motion on/off |
| mouse / dito | pulsanti in basso: viste, Replay, qualità, pausa |

Tastiera e telefono si possono usare insieme: i tasti vincono sempre sul movimento automatico.

## Come si muove il personaggio

- **Con il telefono sul Posto 1** (o in due giocatori con il telefono del Posto 1): movimento automatico in stile Wii. Senza tasti il personaggio segue la riga della palla che arriva, **si avvicina da solo alle palle corte** (palla che rimbalza entro 6,6 m dalla rete: sceglie il punto d'incontro più avanzato che riesce a raggiungere in tempo e lo aspetta lì) e, dopo il colpo o se la palla è fuori portata, **rientra a fondo campo** fino a −12,35; a fine scambio è già sul punto di battuta. Il servizio non lo fa avanzare. I tasti (frecce/WASD) lo spostano lo stesso e vincono sempre sull'automatico.
- **Con la sola tastiera** (nessun telefono sul Posto 1): **nessun movimento automatico**. Il personaggio sta fermo dove lo lasci; lo muovi tu con `← →` e `↑ ↓` (o `A D` e `W S`).
- **Due giocatori**: il Posto 2 (secondo telefono) ha lo stesso movimento automatico (laterale e in profondità sulle palle corte). Il Posto 1 segue la regola qui sopra: con il telefono è automatico, con la tastiera è manuale.
- **Velocità e limiti** (`PLAYER` in `src/config.ts`): 7,0 m/s su tutti e due gli assi; laterale fino a ±4,6 m; indietro fino a −14,5 m (poco più di 2 m dietro la linea di fondo, x = −11,885); avanti fino a −1,0 m, cioè a un metro dalla rete (dal 24/12, tappa F6: volée e gioco a rete).
- **Ogni punto riparte dalla battuta**: il giocatore torna a x = −12,35 (subito dietro la linea di fondo).
- **Colpire da dentro il campo**: la racchetta colpisce dove si trova il personaggio. Avanzando si prendono le palle corte, si colpisce prima e vicino alla rete si gioca la volée (senza rimbalzo) e la schiacciata; anche la linea della «palla persa» segue il giocatore (1,2 m dietro di lui, `FEED.behind`). Dettagli in `docs/COLPI.md`, sezione «Volée, schiacciata e gioco a rete».
- Il colpo, la qualità e il timing non cambiano con il movimento: restano quelli di `docs/COLPI.md`. Mentre tieni premuto un tasto di colpo il personaggio rallenta (45% della velocità) e le frecce mirano invece di spostarlo (F4).

## Le quattro viste

Le posizioni e le ottiche sono in `RENDER.views` (`src/config.ts`), il codice in `src/render/cameras.ts`. Si scelgono con i tasti `1`–`4`, con il tasto `C` (gira in tondo), con i pulsanti in basso o con `?vista=lontana|media|vicina|pov`.

| Tasto | Vista | Da dove guarda | Ottica | Riferimento |
|---|---|---|---|---|
| `1` | **Lontana** | (−45; 17; 0), guarda (−4; 1,0; 0) | fov 16,5° | Monte Carlo: teleobiettivo alto e lontano, si vede tutto il circolo, giocatori piccoli (~15% dell'altezza); l'altezza 17 guarda sopra la tribuna dietro la telecamera |
| `2` | **Media** | (−24; 7,5; 0), guarda (−4; 0; 0) | fov 36° | è la vecchia «Lontana», invariata |
| `3` | **Vicina** | 3,3 m dietro il giocatore, 2,05 m d'altezza, un filo spostata di lato; guarda 7,5 m davanti a lui | fov 46° | Madrid 2025 court-level: il giocatore è grande (~60–75% del fotogramma), si vede il campo dalla sua parte |
| `4` | **POV occhi** | occhi del giocatore (1,62 m), 0,27 m davanti al corpo; guarda la pallina e il campo avversario | fov 62° | invariata |

- **Lontana e Media sono fisse**: non seguono il giocatore, come le telecamere TV.
- **Vicina e POV seguono il giocatore** in avanti/indietro e di lato (prima seguivano solo il lato). Avanzando verso la rete la telecamera si avvicina con te.
- **Replay** (`R` o dopo ogni punto): quattro inquadrature (venue dall'alto, campo dal lato rete, bassa dietro il giocatore, dagli spalti). L'inquadratura «bassa dietro il giocatore» parte dalla posizione reale del giocatore; «Venue dall'alto» ora passa più in alto (13,5–15,5 m) sopra bandiere e tribune.
- **Per far entrare la vista lontana**: la sala indoor è 96 × 60 m, 20 m d'altezza, e il piano del terreno è 130 × 84 m. La vista da −45 m sta dentro la sala e guarda sopra la tribuna dietro di sé (le gradinate sono tutte sotto il bordo inferiore del fotogramma).

## Prove fatte

- **Test automatici** (`npm test`): `tests/cameras.test.ts` (2 test: quattro viste distinte, Lontana più lontana e più alta di Media e fissa, Vicina e POV seguono il giocatore) e `tests/movement.test.ts`, 6 test:
  - con la tastiera sola il personaggio non si muove da solo (né in battuta né con la palla in arrivo); con il telefono (`auto`) l'autopilota lo muove;
  - i tasti spostano a 7,0 m/s su entrambi gli assi e si fermano ai limiti (−14,5 / −1,0 / ±4,6); i test della volée e del gioco a rete sono in `tests/netPlay.test.ts`;
  - con il telefono torna da solo a −12,35; con la tastiera resta dove lo lasci; ogni nuovo punto riporta a −12,35;
  - movimento automatico in profondità (`tests/autoDepth.test.ts`, 5 test): palla corta → avanza e la incontra dentro il campo; tastiera sola → resta in fondo; palla profonda e servizio nel riquadro → resta in fondo; dopo il colpo rientra; i tasti vincono;
  - da x = −8 la racchetta colpisce una palla che dalla linea di fondo è fuori portata;
  - la linea della palla persa segue il giocatore.
- **Prova nel browser** (Chromium headless, 1280×720, dev server): partita senza telefono (`avvio=1`), servizio con `Spazio`, poi `↑` e `D` tenuti premuti: il personaggio avanza e si sposta a destra, la vista Vicina lo segue; fermo senza tasti; `S` lo porta indietro; `W` in avanti. Misurate le posizioni delle viste e del POV con il giocatore in tre punti del campo. Nessun errore in pagina.
- **Schermate** (1280×720, guardate a una a una): Lontana, Bassa e Vicina su terra, erba, indoor e outdoor; Vicina con il giocatore spostato in avanti e di lato; POV con il giocatore spostato; Lontana con il giocatore spostato; replay. In Bassa non compare più la fascia di gradinate in fondo al fotogramma.
- **Non provato**: una partita con un telefono vero collegato (l'autopilota è verificato dai test sulla simulazione e dal codice, non in browser con un telefono); le viste Vicina/POV in due giocatori; la resa su TV vera.
- **Completamento F6 (24/12)**: il movimento automatico in profondità con il telefono (palle corte e rientro) è verificato da `tests/autoDepth.test.ts` sulla simulazione; nel browser non c'è telefono, quindi non è stato visto dal vivo.

## Come provare

1. `npm run dev` e apri `http://127.0.0.1:5173/?avvio=1&superficie=terra&vista=lontana` (senza telefono).
2. `Spazio` per servire; tieni `↑`/`W` per avanzare, `↓`/`S` per tornare indietro, `←`/`→` per il lato: senza telefono il personaggio sta fermo se non tocchi i tasti. Per il colpo (F4) tieni premuto `Spazio`/`J`/`K`/`L`/`I`, mira con le frecce e rilascia.
3. Tasti `1`–`4` (o `C`) per girare le viste: `1` Lontana, `2` Media, `3` Vicina, `4` POV. Prova `3` e `4` muovendoti: la telecamera segue.
4. Per provare il movimento automatico, collega un telefono al Posto 1: senza tasti il personaggio si muove da solo.
