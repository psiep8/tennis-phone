# Asset 3D importati: cosa c'è e come si usa

Tutti i file stanno in `public/models/` e sono elencati con fonte e licenza in `assets/CREDITS.md`.
Le dimensioni sono quelle reali dopo la normalizzazione. I file grossi sono stati ricompressi (texture WebP 1024 px) senza perdere qualità visibile.

## Cosa è già usato in partita

| Cosa | File | Come si cambia |
| --- | --- | --- |
| Pallina | `balls/ball-sf-cecile.glb` (Sketchfab, 11.430 triangoli, feltro giallo-verde) | `?palla=grab3d`, `mint67`, `3dassets`, `sf-arman` (25k), `sf-tentrox`, `sf-simple` |
| Racchetta giocatore | `rackets/racket-sf-yanez.glb` (Sketchfab, 16.294 triangoli, blu/bianca/nera) | `?racchetta=<id>` |
| Racchetta avversaria | `rackets/racket-sf-rhcreations.glb` (Sketchfab, 2.881 triangoli, bianca) | `?avversaria=<id>` |
| Rete | `net/net-3dassets.glb` (12,8 m, con pali) | sostituisce da sola la rete procedurale |
| Sedia arbitro | `umpire-chair/chair-mint.glb` (20k triangoli) | `?sedia=sketchfab` per la sedia Batrish (vista in anteprima: proporzioni e posizione a posto) |
| Tribune (Sketchfab) | `stadium/seats-sf-arena.glb`: modulo di fila di seggiolini ripetuto a istanza: tribuna di fondo (9 moduli) e due laterali (7 moduli), 4 file ciascuna | `?stadio=0` per spegnere tutto il kit stadio |
| Pubblico (Sketchfab) | `stadium/spectator-sf-girl.glb`: fino a 72 spettatrici animate sulle tribune | incluso nel kit stadio |
| Campo coperto (Sketchfab) | `stadium/canopy-sf.glb`: campo coperto con tettoia a guscio, 40 m, dietro la tribuna di fondo | incluso nel kit stadio |
| Arbitro (Sketchfab) | `stadium/umpire-figure-sf.glb`: figura in piedi accanto alla sedia arbitro, braccia abbassate | incluso nel kit stadio |

Predefinite scelte guardando i modelli in anteprima (anteprima del 22/12): pallina Cécile Amstad (feltro più ricco e colore vivo), racchetta Yanez Designs per il giocatore (blu/nera, si legge bene dalla telecamera di gioco), racchetta rhcreations bianca per l'avversaria (sta naturale in mano, non copre la faccia).

Esempio: `http://127.0.0.1:5173/?racchetta=sf-olifta&avversaria=sf-zoinks&palla=sf-arman&sedia=sketchfab`

ID delle racchette giocabili (13): `grab3d`, `mint`, `mint-cartoon`, `vinish`, `3dassets`, `polypizza`, `sf-olifta` (Sketchfab, 38,5k triangoli), `sf-yanez`, `sf-zoinks`, `sf-rhcreations`, `sf-jakob`, `sf-turtlemode`, `sf-bull`, più `procedurale` (quella fatta in codice).
Se un file non si carica, il gioco usa automaticamente la racchetta o la pallina procedurale.

## File importati e non ancora usati in partita

- `rackets/racket-vinish-set.glb`: racchetta con due palline; `rackets/racket-in-cover-3dassets.glb`: racchetta nella custodia.
- `net/net-mint.glb`: sezione di rete da 1,9 m (bella ma troppo corta per il campo intero).
- `umpire-chair/chair-3dassets.glb`: sedia arbitro low poly; `umpire-chair/chair-sf.glb`: sedia Sketchfab di Batrish.
- `stadium/`: il resto del kit (vedi `docs/STADI-E-REPLAY.md`): arena Mint, tribune e gradinata vinish.dev, tribuna coperta, torre faro, pallone da stadio, bleacher/panchina/tabellone/faro/club 3dassets; da Sketchfab: stadio low poly, 5 campi alternativi (Yanez con animazione, RS, terra rossa, Konstantin, Spark, rohit).

## Come aggiungere una racchetta

1. Prendi un GLB con licenza CC0 o CC BY e aggiungi la riga in `assets/CREDITS.md`.
2. Normalizzalo con lo script in `/tmp/tennis-char/norm2.mjs` (o a mano): lunghezza 0,685 m lungo **Y**, impugnatura a y = 0, larghezza lungo **X**, piatto corde lungo **Z**.
3. Metti il file in `public/models/rackets/` e aggiungi una riga a `RACKETS` in `src/render/racket.ts`.

Per una pallina basta un GLB sferico centrato in `public/models/balls/` e una voce nella tabella `ballModel` in `src/main.ts`.

## Verifiche fatte

- `npm test` (51 test) e `npm run typecheck` passano.
- In anteprima: pallina, rete, sedia e due racchette importate si caricano (HTTP 200) senza errori in console.
- Controllo numerico: con la racchetta Grab3D il centro della testa cade esattamente sul punto di contatto del colpo (`-11.8, 0.9, 2.0`), l'impugnatura sta nel palmo; rete 12,8 × 1,15 m centrata sul campo; sedia alta 2,35 m a terra vicino al palo; pallina 0,12 m.
- Controllo visivo in anteprima (22/12): tutte le 7 racchette Sketchfab e le 4 palline Sketchfab guardate da vicino, più le racchette in mano ai due personaggi e la sedia vicino alla rete. Correzioni fatte: `sf-olifta`, `sf-zoinks`, `sf-bull` e `racket-3dassets` erano capovolte (testa in basso) e ora sono ruotate di 180°; `racket-3dassets` era anche spostata e ora parte da terra. Tutte le 13 racchette giocabili hanno impugnatura in basso e testa in alto (controllo automatico su ogni vertice). La sedia Sketchfab è risultata già corretta: alta 2,35 m in gioco, appoggiata a terra vicino al palo rete.
- Kit stadio Sketchfab (22/12): tribune, pubblico, campo coperto e arbitro montati in `src/render/stadium.ts` e guardati in anteprima da vicino e dalla telecamera di gioco. La figura dell'arbitro era in posa a T: ora ha le braccia abbassate lungo i fianchi. Nebbia allontanata (62–135 m) perché il campo coperto dietro la tribuna si veda meglio. Prestazioni misurate in sviluppo: circa 800.000 triangoli, 126 chiamate di disegno, 121 fotogrammi al secondo; con `?stadio=0` il kit è spento.

## Superfici, rete, ombre ed effetti (22/12)

Si sceglie la superficie con `?superficie=terra|erba|indoor|outdoor` (default `outdoor`). Ogni superficie cambia il colore del campo, la luce, il cielo e la fisica del rimbalzo (`src/sim/ball.ts`, `SURFACES`); in partita la simulazione, il risolutore dei tiri e l'avversaria usano la superficie scelta (`MatchState.surface`).

| Parametro | Superficie | Fisica (rimbalzo, attrito) | Ambiente | Effetti sul rimbalzo |
| --- | --- | --- | --- | --- |
| `outdoor` (o `hard`) | Cemento outdoor, campo blu | 0,80 / 0,65 (riferimento, CPR 36,5) | Giorno, cielo azzurro | Piccoli granelli chiari, alone tenue |
| `terra` (o `clay`) | Terra battuta rossa | 0,83 / 0,80: rimbalzo più alto, più lenta (CPR 23,5) | Tramonto caldo, sole basso e ombre lunghe | Polvere rossa a nuvola, segno sul campo per 7 s |
| `erba` (o `grass`) | Erba con strisce di taglio | 0,74 / 0,55: rimbalzo più basso, più veloce (CPR 55,5) | Giorno luminoso | Filamenti d'erba e terra che schizzano, macchia d'erba calpestata |
| `indoor` | Cemento indoor, campo blu-grigio in palestra | 0,80 / 0,61: come outdoor ma un poco più veloce (CPR 40,5) | Sala buia con pareti, soffitto e 14 strisce di luce | Pochi granelli chiari, alone breve |

Effetti e luci:

- **Scia della pallina** (`src/render/effects.ts`): nastro luminoso dietro la pallina quando viaggia sopra i 5 m/s, si spegne dopo 0,24 s.
- **Polvere e zolle**: particelle a facciata (billboard) lanciate a ogni rimbalzo, diverse per superficie; colpi forti = più particelle. Il rimbalzo si riconosce dal cambio di velocità verticale tra due passi della simulazione, senza modificare la fisica.
- **Segni sul campo**: macchie tonde che compaiono dove rimbalza la pallina (terra battuta 7 s, erba 6 s, cemento 1,3–1,6 s).
- **Rete reale**: rimane il modello 3D `net/net-3dassets.glb` (12,8 m con pali) in mezzo al campo, ora proietta l'ombra sulla superficie; maglie forate grazie al ritaglio alfa.
- **Ombre**: una sola luce con ombra (sole o luce dall'alto in indoor), mappa 4096 px con filtro morbido PCF; proiettano ombra pallina, racchette, giocatori, rete, sedia e arbitro. La sala indoor è in `src/render/venue.ts` (`applyVenue`), che imposta cielo, nebbia, luci e pareti per ogni superficie.
- Le partite indoor non montano il campo coperto esterno (nascosto dalle pareti della sala). `npm test` copre i nuovi valori: 53 test.

## Pubblico vario, tabellone, torri faro e terreno naturale (22/12)

- **Pubblico**: 72 spettatori per partita, di tre tipi mescolati a caso (sempre uguali a ogni avvio, seme fisso): 12 donne realistiche (scansione Renderpeople `people/sophia.glb`) con animazione di attesa a velocità e fase diverse; 8 uomini realistici (`people/nathan.glb`) ognuno fermo in un punto diverso del passo; 52 persone low-poly (`people/crowd.glb`, 18 modelli diversi) con pose congelate, geometria cotta e disegnate a istanza. Ogni persona ha una tinta leggermente diversa; tutte guardano il campo. La vecchia spettatrice anime è stata tolta.
- **Seggiolini**: il colore del guscio cambia per modulo (rosso originale 50%, blu, arancione, verde acqua) e ogni modulo ha una piccola variazione di luminosità: le tribune non sono più tutte uguali.
- **Tabellone segnapunti** (`scoreboard-3dassets.glb`, 3 m): su un palo dietro la tribuna di fondo (outdoor, si vede sopra il pubblico dalla telecamera di gioco) o fissato alla parete di fondo della sala (indoor).
- **Torri faro** (`stand-vinish-stadium-floodlight-tower.glb`): 4 torri alte 27 m agli angoli dello stadio, lampade rivolte al campo, a istanza (solo outdoor). In indoor restano le strisce di luce sul soffitto.
- **Erba reale** (`src/render/nature.ts`, solo `?superficie=erba`): 404 patch di ciuffi fotografati (alpha): 210 bassi e 110 alti sul bordo, 84 corti sul campo lungo le righe e vicino alle basi consumate; più 170 ventagli di fili d'erba piccoli; tinte verdi/giallastre varie.
- **Terriccio reale** (solo `?superficie=terra`): 56 dischi di terra fotografica (crepe, sassolini, pagliuzze) da `clay-soil.glb` sparsi su campo e bordo, con bordo sfumato che si fonde col campo; la grana e le strisce rastrellate del campo disegnato restano sotto.
- **Prestazioni misurate in sviluppo** (finestra 947×934, scheda visibile, fotogrammi al secondo limitati a circa 120 dallo schermo): outdoor 143 chiamate di disegno / 1,02 milioni di triangoli / 119 fps; erba 148 / 1,14 M / 120 fps; terra 145 / 1,17 M / 117 fps; indoor 136 / 0,95 M. Prima di questo lavoro: 133 chiamate, 0,80 M, 121 fps. Tutto verificato in anteprima dalla telecamera di gioco e da vicino.

## Rete da "Tennis Arena" e anello di spalti (22/12, secondo blocco)

- **Rete** (`src/render/court.ts`, `dressCourt`): la maglia viene da "Tennis Arena" di xabokhlo (Sketchfab, CC BY 4.0, file `models/arena/arena-net.glb`, 4 mesh, 76.800 triangoli, maglia nera a diamante). Il modello originale è dritto e largo 11,87 m: in gioco viene allargato a 12,8 m tra i pali e curvato ad arco (0,914 m al centro, 1,07 m ai pali). Nastro bianco, pali, tirante e ombra restano come prima; la vecchia rete `net-3dassets.glb` resta come riserva se il nuovo file non si carica. Vale per tutte e quattro le superfici.
- **Spalti** (`src/render/bleachers.ts`, nuovo): le gradinate dell'arena (file `models/arena/arena-stands.glb`, 37.798 triangoli, una chiamata di disegno) formano un anello ovale attorno a tutto il complesso outdoor: campo principale, tribune esistenti, tabellone, torri faro e campo coperto sono tutti dentro l'apertura interna. Il bordo interno (scala 1,218 × 0,8 × 0,885, centro x = 20,5) passa dietro la telecamera (−24) e resta fuori da tribune e torri; sotto l'anello c'è un prato più grande (280 × 170 m) dello stesso colore del terreno della superficie. In indoor l'anello non c'è (la sala è chiusa). Dei quattro link indicati, "TennisGameAssets" (licenza Editoriale, non scaricabile) e "Tennis Props PolyPack" (non scaricabile, senza licenza) non sono utilizzabili; "Tennis Court" di spark-games era già in archivio (`court-sf-spark.glb`).
- **Verifiche** (anteprima, 22/12): vista di gioco outdoor, erba e indoor con la nuova rete; vista dall'alto da 125 m che mostra l'anello chiuso attorno a tutti i campi; indoor senza anello. Tempo di disegno misurato in sviluppo: 2,1 ms per fotogramma (outdoor, 154 chiamate, 1,21 M triangoli in vista di gioco); dopo il secondo blocco: outdoor 167 chiamate / 1,31 M triangoli (vista completa), erba 158 / 1,36 M, indoor 144 / 1,10 M.
