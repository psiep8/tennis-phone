# Asset 3D importati: cosa c'è e come si usa

Tutti i file stanno in `public/models/` e sono elencati con fonte e licenza in `assets/CREDITS.md`.
Le dimensioni sono quelle reali dopo la normalizzazione. I file grossi sono stati ricompressi (texture WebP 1024 px) senza perdere qualità visibile.

## Cosa è già usato in partita

| Cosa | File | Come si cambia |
| --- | --- | --- |
| Pallina | `balls/ball-sf-cecile.glb` (Sketchfab, 11.430 triangoli, feltro giallo-verde) | `?palla=grab3d`, `mint67`, `3dassets`, `sf-arman` (25k), `sf-tentrox`, `sf-simple` |
| Racchetta giocatore | `rackets/racket-sf-yanez.glb` (Sketchfab, 16.294 triangoli, blu/bianca/nera) | `?racchetta=<id>` |
| Racchetta avversaria | `rackets/racket-sf-rhcreations.glb` (Sketchfab, 2.881 triangoli, bianca) | `?avversaria=<id>` |
| Rete | **In codice** `src/render/net.ts` (23/12): griglia di corde spesse 1,5 cm, nastro bianco da 5,5 cm, pali e tirante; si flette quando arriva la pallina | vedi sotto, "Rete in codice"; `net/net-3dassets.glb`, `net/net-mint.glb` e `arena/arena-net.glb` non vengono più caricati |
| Sedia arbitro | `umpire-chair/chair-mint.glb` (20k triangoli) | `?sedia=sketchfab` per la sedia Batrish (vista in anteprima: proporzioni e posizione a posto) |
| Tribune | **Anello procedurale** `src/render/bowl.ts` (23/12): gradinate, seggiolini, cartelloni, ringhiere, bandiere; una palette e un numero di file per superficie | vedi sotto, "Stadi pieni" |
| Pubblico | `people/sophia.glb`, `nathan.glb`, `dennis.glb`, `fabienne.glb` + 11 scansioni fotogrammetriche restore50 (`cane`, `seated`, `burgundy`, `denim`, `windowpane`, `casual`, `phone`, `stride`, `groom`, `leather`, `hands`): 72 persone realistiche nelle prime file (40 in qualità media, 0 in bassa) + folla di cartoncini colorati su tutti i posti | incluso nel kit stadio |
| Viste e replay | `src/render/cameras.ts`: 4 viste (Lontana, Media, Vicina, POV occhi del giocatore) + replay slow motion ×0,35 con 4 inquadrature (venue dall'alto, campo dal lato rete, bassa dietro il giocatore, dagli spalti) | tasti `1`–`4`, `C`, `R`, pulsanti a schermo, `?vista=lontana|media|vicina|pov` (vedi `docs/MOVIMENTO-E-VISTE.md`) |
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
- ~~**Erba reale**~~ / ~~**Terriccio reale**~~ (prima versione: 404 patch di ciuffi e 56 dischi di terra `clay-soil.glb`): **superati** dal quinto blocco, sotto. I dischi di terra sembravano buchi e l'erba restava piatta con ciuffi solo ai lati.
- **Prestazioni misurate in sviluppo** (finestra 947×934, scheda visibile, fotogrammi al secondo limitati a circa 120 dallo schermo): outdoor 143 chiamate di disegno / 1,02 milioni di triangoli / 119 fps; erba 148 / 1,14 M / 120 fps; terra 145 / 1,17 M / 117 fps; indoor 136 / 0,95 M. Prima di questo lavoro: 133 chiamate, 0,80 M, 121 fps. Tutto verificato in anteprima dalla telecamera di gioco e da vicino.

## Rete da "Tennis Arena" e anello di spalti (22/12, secondo blocco)

- **Rete** (`src/render/court.ts`, `dressCourt`): la maglia viene da "Tennis Arena" di xabokhlo (Sketchfab, CC BY 4.0, file `models/arena/arena-net.glb`, 4 mesh, 76.800 triangoli, maglia nera a diamante). Il modello originale è dritto e largo 11,87 m: in gioco viene allargato a 12,8 m tra i pali e curvato ad arco (0,914 m al centro, 1,07 m ai pali). Nastro bianco, pali, tirante e ombra restano come prima; la vecchia rete `net-3dassets.glb` resta come riserva se il nuovo file non si carica. Vale per tutte e quattro le superfici.
- **Spalti** (`src/render/bleachers.ts`, nuovo): le gradinate dell'arena (file `models/arena/arena-stands.glb`, 37.798 triangoli, una chiamata di disegno) formano un anello ovale attorno a tutto il complesso outdoor: campo principale, tribune esistenti, tabellone, torri faro e campo coperto sono tutti dentro l'apertura interna. Il bordo interno (scala 1,218 × 0,8 × 0,885, centro x = 20,5) passa dietro la telecamera (−24) e resta fuori da tribune e torri; sotto l'anello c'è un prato più grande (280 × 170 m) dello stesso colore del terreno della superficie. In indoor l'anello non c'è (la sala è chiusa). Dei quattro link indicati, "TennisGameAssets" (licenza Editoriale, non scaricabile) e "Tennis Props PolyPack" (non scaricabile, senza licenza) non sono utilizzabili; "Tennis Court" di spark-games era già in archivio (`court-sf-spark.glb`).
- **Verifiche** (anteprima, 22/12): vista di gioco outdoor, erba e indoor con la nuova rete; vista dall'alto da 125 m che mostra l'anello chiuso attorno a tutti i campi; indoor senza anello. Tempo di disegno misurato in sviluppo: 2,1 ms per fotogramma (outdoor, 154 chiamate, 1,21 M triangoli in vista di gioco); dopo il secondo blocco: outdoor 167 chiamate / 1,31 M triangoli (vista completa), erba 158 / 1,36 M, indoor 144 / 1,10 M.

## Quattro venue, pubblico realistico, nastro e pali (22/12, terzo blocco)

**Venue** (`src/render/stands.ts`, nuovo; `dressVenue` restituisce gli slot del pubblico). Ogni superficie ha una venue diversa, composta solo dai modelli indicati dall'utente (tutti CC BY 4.0, vedi `assets/CREDITS.md`) più il kit già in progetto. Il fronte di ogni tribuna guarda il campo, i gradoni salgono all'indietro, niente altri campi né prato vuoto dietro: il terreno è 90 × 56 m e ogni modello sta dentro quel rettangolo.

| Superficie | Fondo (+x) | Lato +z | Lato −z | Dietro (−x) | Altro |
| --- | --- | --- | --- | --- | --- |
| Cemento outdoor | anello `arena-stands` attorno al campo (apertura 53 × 24 m, h 5 m) | 3 file di seggiolini colorati (6 moduli) | 3 file di seggiolini colorati (6 moduli) | anello | 4 torri faro, tabellone a x 21,4 |
| Cemento indoor | tribuna studio (4,6 m) | sedie blu `chairs` (4,6 m) | sedie blu `chairs` (4,6 m) | tribuna in legno `oak` (4,8 m) | sala 76 × 60 × 11 m, tabellone appeso sopra lo studio |
| Terra | terrazza `red` bassa (3 m) | gradinata bianca `white` (5,4 m) | tribuna coperta `racetrack` (5 m) | tribuna in legno `oak` (5 m) | 4 torri faro, tabellone sopra la terrazza |
| Erba | gradinata bianca `white` (5,4 m) | 3 file di seggiolini colorati (5 moduli) davanti a `oak` (5 m) | sedie blu `chairs` (4,4 m) | tribuna coperta `racetrack` (6 m) | 4 torri faro, tabellone sopra la gradinata bianca |

- **Modelli ruotati** (superato dal quarto blocco, sotto): `white` e `racetrack` hanno le sedute verso −z, quindi in `placeStand` erano girati di 180° (`FLIPPED`) così il fronte guarda sempre il campo. `placeStand` clona la scena prima di misurarla: lo stesso modello può essere usato su due lati (indoor).
- **Rimosso**: `src/render/bleachers.ts`, `canopy-sf.glb` (campo coperto), `crowd.glb` (manichini low-poly).
- **Pubblico** (`src/render/stadium.ts`, riscritto; `dressAudience`): 32 persone realistiche per venue, 6 tipi mescolati con seme fisso: 6 donne Sophia (animate, `mixer.update`), 5 Nathan (fermi in punti diversi del passo), 4 Mei, 4 Dennis, 3 mamme con bimbo in braccio Fabienne & Percy, 10 anziani (BELAZ, `InstancedMesh` per mesh). Tutte ai piedi degli slot calcolati sulle tribune e guardano il campo; l'arbitro resta a (0,9; 0; 8,9).
- **Rotondo bianco sotto la rete**: erano le due istanze di pallini/segni della rete (`pMesh`, `mMesh` in `src/render/effects.ts`) non inizializzate: matrice identità, cioè dischi bianchi all'origine (0,0,0), sotto la rete. Ora partono con scala 0.
- **Fisica di rete, nastro e pali** (`src/sim/ball.ts`, `netCrossing` + `stepWithNet`):
  - il nastro superiore è un cilindro di raggio `bandHeight/2` con centro a `netHeight − bandHeight/2` (la cima resta `netHeight`);
  - **parte alta del nastro** → `cord`: la palla perde velocità (tiene il 15–35%, valori sorteggiati dal seme come prima), schizza su e passa dall'altra parte (net cord);
  - **parte bassa del nastro** → `net`: la palla viene spinta in basso e torna indietro dalla parte di chi ha tirato;
  - **maglia sotto il nastro** → `net`: la palla muore dal lato del tiratore;
  - **pali** (cilindri verticali raggio 0,045 m a z = ±6,399): urto risolto in modo esatto (retta–cerchio), rimbalzo elastico (e = 0,55) → `post`; la palla resta in gioco. Il controllo vale per tutta la fetta attorno a x = 0, non solo per chi attraversa il piano, così una palla veloce non trapassa il palo;
  - dopo un contatto col nastro la palla viene posizionata fuori dal raggio del nastro (raggio palla + 0,031 m), per non essere ri-urta al passo dopo; il seme casuale è usato solo sul `cord` (3 valori, come prima);
  - in `src/sim/match.ts`: un nastro che finisce fuori è `out` come prima; `cord` in battuta dentro il box resta `let`.
- **Test**: `tests/sim.test.ts` (+4: nastro parte bassa, palo, palla sopra il nastro, determinismo e uso del seme) e `tests/match.test.ts` (+1: battuta sulla parte bassa del nastro = fallo, non let). `npm test`: 58 test, tutti passati.
- **Verifiche in anteprima** (viste di gioco e dall'alto): cemento outdoor 133 chiamate / 0,97 M triangoli; erba 121 / 1,01 M; terra 70 / 0,87 M; indoor 74 / 0,76 M. Nessun rotondo bianco sotto la rete; ogni tribuna dentro il terreno e rivolta al campo.

## Spalti rivolti al campo, persone restaurate, viste e replay slow motion (22/12, quarto blocco)

### Spalti: orientamento automatico
- **Bug trovato e corretto**: `placeStand` misurava la tribuna come se il fronte fosse sempre lungo il lato corto in z, ma 6 modelli su 7 hanno la profondità lungo **x** locale (verificato con una mappa di altezza dei vertici): le tribune risultavano ruotate di 90° (di lato). In più `white` e `racetrack` guardano verso −x e gli altri verso +x, quindi il vecchio elenco `FLIPPED` (basato su −z) era sbagliato.
- **Soluzione** (`src/render/stands.ts`): `detectFacing` costruisce una griglia 28 × 28 della quota massima dei vertici e calcola con i minimi quadrati la pendenza di `y` lungo x e z: il lato basso (il fronte con i sedili) è l'opposto della salita. `phi = atan2(fx, fz)` è la direzione locale dei sedili, la rotazione è `yaw − phi`, la lunghezza è la dimensione perpendicolare al fronte e la profondità quella lungo il fronte. `placeStand` non usa più nessuna tabella di inversioni.
- **Risultati di `detectFacing` sui modelli** (direzione locale del fronte): white +x, racetrack −x, red +x, oak −x, chairs +x, studio +x, lifty +x, iyaroslavm (tutte) +z.
- **Nuovi modelli** (tutti Sketchfab CC BY 4.0, vedi `assets/CREDITS.md`): da iyaroslavm `rows2`, `rows2roof`, `rows3`, `rows3roof`, `rows4`, `rows4roof`, `rows5roof` (da 193k–1,06 M a 4,9k–6,8k triangoli, texture RAL rimosse, una sola texture base color non serve: materiali a tinta unita); da liftybones `stands-lifty.glb` (Tribune, 1.545 triangoli).
- **Ricolorazione** (`recolor` in `stands.ts`): clona i materiali e dà un colore alle venue: seggiolini (`PlasticRAL3018`) e telaio (`MetalPaint…` e `riffl`, togliendo la texture RAL fotografica che moltiplicava il colore). Erba: seggiolini verdi (`rows2`), crema (`rows4roof`), blu (`rows3roof`) con telai bianchi; terra: crema (`rows3`), verde acqua (`rows5roof`), arancioni (`rows4`), telai bronzo scuro; indoor: blu e antracite (`rows2roof`).
- **Proporzioni**: `rows2`, `rows3` e `rows4` senza tettoia hanno seggiolini enormi (5–6 sedili su 8–13 m): sono usati piccoli e in moduli affiancati (1,5–2,4 m di altezza) come piccole gradinate a bordo campo, con `rows`/`pitch`/`rise` per gli slot del pubblico.

| Superficie | Fondo (+x) | Lato +z | Lato −z | Dietro (−x) | Altro |
| --- | --- | --- | --- | --- | --- |
| Cemento outdoor | anello `arena-stands` (apertura 53 × 24 m, h 5 m) + `ufcGrand` grigio ardesia a x −26,3..−19,4 (5 m) | 3 file di seggiolini colorati (6 moduli) | 3 file di seggiolini colorati (6 moduli) | anello + `ufcGrand` | 4 torri faro, tabellone, `houA` azzurro a +x (16,2–19,6) |
| Cemento indoor | `studio` (4,8 m) | `chairs` (4,4 m) + `soccerCorner` blu (−19,6..−11,4; z 10,6–16,2) + `soccerBowl` blu (9,7–29,9; z 10,6–15,4) | `lifty` (4,8 m) + `rows2roof` a x 9,5 + `sndoorStand` blu (−25,2..−12; z −19,8..−10,6) + `ufcFloor` blu (12,4–24,6; z −23..−10,8) | `oak` (4,8 m) | sala 76 × 60 × 11 m con fascia-finestra (y 4,2–9,6) sullo skyline notturno, tabellone |
| Terra | `red` Fridqeir (3,2 m) | `white` (5 m) + 2 moduli `rows3` crema (2,4 m) a z 20,5 + `houA` verde acqua (angolo +x/+z) + `rocaFrame` dietro le file | `racetrack` (5 m) + `rows5roof` verde acqua (4,8 m) a z −16,6 + 2 moduli `rows4` arancioni (2,4 m) a x ±9,4 + `ufcUpper` bronzo (angolo +x/−z) | `soccerBowl` crema/rosso (−29,7..−24,6) + `soccerCorner` crema/rosso (angolo −x/+z) + `ufcGrand` bronzo (angolo −x/−z) | 4 torri faro, tabellone a x 19,2 |
| Erba | `white` (5 m) | 3 file di seggiolini colorati (5 moduli) + `oak` (5 m) a z 13,4 + `sndoorStand` crema/bianco (angolo −x/+z) + `houA` verde acqua (angolo +x/+z) | 3 moduli `rows2` verdi/bianchi (1,5 m) a z −10,4 + `rows4roof` crema/bianco (4,8 m) a z −13,2 + `soccerCorner` verde/bianco (angolo −x/−z) + `houB` arancione (angolo +x/−z) | `ufcUpper` bianco/crema (−31,9..−25,4; 4,8 m, sostituisce `rows3roof`) + `rocaFrame` verde scuro dietro `oak` | 4 torri faro, tabellone a x 19,2 |

### Pubblico: solo persone vere e colorate
- **Rimosse** `mei.glb` (unlit) e `elderly.glb` (senza texture): erano le due che apparivano bianche. Il problema della texture bianca sulle scansioni restore50 è stato trovato in fase di ottimizzazione: `emissiveFactor [1,1,1]` senza `emissiveTexture` aggiungeva bianco puro a ogni frame → ora il bagliore è spento e resta la foto del colore di base.
- **Pubblico** (`src/render/stadium.ts`): 32 persone per venue, 15 tipi mescolati con seme fisso: 4 Sophia (animate), 3 Nathan (fermi nel passo), 2 Fabienne con bimbo, 2 Dennis, 3 `cane` (anziano col bastone), 3 `seated` (seduto), 2 `burgundy`, 2 `denim`, 1 `windowpane` (seduto), 2 `casual`, 2 `phone` (seduto), 1 `stride`, 2 `groom`, 1 `leather` (seduto), 2 `hands` (coppia). Le scansioni sono normalizzate a 1,9 m (2,0 la coppia) e scalate all'altezza voluta; le pose sedute affondano di 0,44 m così il busto cade sul seggiolino. Tinta di variazione ridotta (0,92–1,06) per non alterare pelle e vestiti.
- **File rimossi** da `public/models/people/`: `mei.glb`, `elderly.glb`.

### Viste e replay slow motion
- **`src/render/cameras.ts`** (nuovo): `applyCamera` con 4 viste: `lontana` (telecamera di sempre, fov 52), `media` (−18,4; 4,2; z del giocatore × 0,15, fov 38), `vicina` (dietro e di fianco al giocatore, fov 40), `pov` (occhi del giocatore: `PLAYER.x + 0,27`, 1,62 m, fov 62, guarda la pallina e il campo avversario). `applyReplayCamera` con 4 inquadrature: `venue` (gru che orbita a 12,5 m sopra gli spalti), `court` (bassa accanto al palo rete lato −z, segue la pallina), `spalla` (bassa dietro la spalla del giocatore), `gradoni` (davanti alle prime file lato +z, carrellata lenta).
- **`src/main.ts`**: anello di storia da 1200 passi (5 s a 240 Hz), finestra di replay 440 passi (~1,8 s); ogni punto (`evento point`) avvia da solo il replay in slow motion (**×0,35**); un colpo (tastiera o telefono) lo interrompe; altrimenti finisce da solo. Tasti `1`–`4` vista, `C` cicla le viste, `R` replay on/off; `?vista=lontana|media|vicina|pov`; in sviluppo `window.cam` (`setCamMode`, `startReplay`, `stopReplay`, `mode`, `replay`, `hist`).
- **`index.html` / `src/style.css`**: barra `#views` (Lontana, Media, Vicina, POV occhi, Replay) e banner `#replay-banner` («REPLAY ×0,35 · inquadratura»).
- **Verifiche** (Playwright headless su Chromium, schermo 1280×720, dev server 127.0.0.1:5173):
  - 4 venue: screenshot `lontana`, vista dall'alto da (−34; 21; 0) e pianta da 30 m; controllati a vista uno per uno: ogni tribuna mostra i sedili verso il campo, nessuna sovrapposizione, pubblico colorato su tutte.
  - Viste: `lontana`, `media`, `vicina`, `pov` catturate e guardate; `pov` mostra la racchetta del giocatore in basso a destra.
  - Replay: `startReplay('venue'|'court'|'spalla'|'gradoni')` → `cursor` che avanza (8,4 passi a fotogramma a ×0,35), banner `show` con etichetta giusta, pulsante Replay acceso; dopo un punto vero (battuta ace e punto dell'avversario con tasto Spazio) il replay parte da solo; un colpo durante il replay lo ferma (`replay:false`, banner vuoto).
  - Corretta dopo il controllo visivo l'inquadratura `court` (era dentro la sedia arbitro) e `gradoni` (era dentro la tribuna bianca).
  - Unico errore di rete: `GET /favicon.ico` 404 (il progetto non ha favicon, già così prima).

## Terreno in terra e in erba da GLB Poly Haven (22/12, quinto blocco)

Richiesta: basta dischi di terra che sembrano buchi e basta prato piatto con l'erba solo ai lati; servono GLB gratuiti che diano un effetto terra e erba il più reale possibile. Scelta: i photoscans PBR **Poly Haven** (tutti CC0 1.0, nativi GLB, nessun marchio), gli unici trovati con terra rossa granulosa e prato vero fotografato; i 4 campi restano diversi tra loro (i seggiolini dell'utente ora hanno colori diversi anche tra cemento ed erba).

| Cosa | File (tutti in `public/models/nature/`) | Come funziona |
| --- | --- | --- |
| Terra (`?superficie=terra`) | `ground-clay.glb` (Red Dirt Mud 01, 1,5 m) | Piano fotografico PBR (base color 2048, normal 1024, arm 1024, WebP, 2,1 MB) ripetuto con UV in metri ogni 1,5 m su tre piani: prato esterno 90 × 56 m (scuro), bordo 36,57 × 18,29 m (medio) e area di gioco 23,77 × 10,97 m (spazzata, più chiara e rossa). Sopra, overlay trasparente 4096 px con 340 strisce rastrellate, zone consumate alle basi, 14.000 granelli e le righe bianche. 560 granelli di terra 3D (icosaedri schiacciati, flat shading, `InstancedMesh`) tra righe e basi per l'effetto di vicino |
| Erba (`?superficie=erba`) | `ground-lawn.glb` (Leafy Gras, 2 m) + `grass-tufts.glb` | Piano fotografico PBR del prato (base color 2048, normal 1024, arm 1024, WebP, 2,1 MB) ripetuto ogni 2 m, tinto verde tagliato sul campo e verde scuro sul prato esterno. Overlay trasparente con 16 strisce di taglio chiare/scure, zone consumate giallo-terra attorno alle basi (dove i giocatori scivolano), 2.600 macchiette secche e righe bianche. Sopra, ~15.000 ciuffi d'erba veri a croce (4 piani × 2 facce, 16 triangoli, normali verso l'alto, alpha test 0,36): 4 ciuffi ritagliati dall'atlante fotografico di Grass Medium 01, RGB riempito sotto il trasparente e schiarito (altrimenti a distanza i mipmap annerivano le schede). Ciuffi corti sul campo (diradati nelle zone consumate), lungo le righe, più alti sul bordo, fili lunghi sul prato esterno |

- **Codice**: `src/render/nature.ts` riscritto (`dressNature(court, base, surface)` → `dressClay` / `dressGrass`, con `dispose`); `src/render/court.ts` aggiunge `drawMarkings('clay' | 'grass')` (overlay trasparente) e marca il pavimento e il terreno disegnati con `userData.groundLayer`, nascosti quando entra il terreno fotografico (se un GLB non si carica resta il campo disegnato). Hard e indoor invariati.
- **File rimossi** da `public/models/nature/`: `clay-soil.glb`, `grass-pack.glb`, `grass-tuft.glb`.
- **Seat rows**: `placeSeatRows` in `src/render/stands.ts` accetta la tavolozza dei gusci; cemento: rosso originale 50% + blu, arancione, verde acqua (come prima); erba: verde, crema, arancione, verde acqua (niente rosso).
- **Verifiche** (Playwright headless 1280×720, dev server 127.0.0.1:5173):
  - `npm test` 58 test passati, `npm run typecheck` e `npm run build` puliti.
  - Schermate guardate: terra e erba da lontano, dall'alto e in pianta; terra in vista Media, Vicina e POV; primi piani a 1,2 m e a 0,35 m dal suolo per terra e erba; replay venue. La terra mostra la grana rossa con sassolini, il rettangolo spazzato più chiaro e i granelli 3D; l'erba mostra prato fotografato, strisce di taglio, zone consumate e ciuffi su tutto il campo. Unico errore di rete: `GET /favicon.ico` 404 (già così prima).
  - Prestazioni misurate (vista di gioco, renderer.info): outdoor 138 chiamate / 0,96 M triangoli; terra 91 / 0,96 M; erba 170 / 1,36 M; indoor 89 / 1,01 M.
  - Schermate aggiornate in `docs/screenshots/` (01–16).

## Spalti deframmentati da 5 stadi e paesaggi di sfondo (22/12, sesto blocco)

Richiesta: dai 5 modelli Sketchfab indicati (Estadio Parque Roca, UFC MMA Octogon Stadium v2, Soccer Stadium, Sndoor Stadium, Houston Rockets Basketball Stadium) ritagliare **solo gli spalti** (seggiolini, gradoni, ringhiere), usare pezzi di entrambi gli anelli di tutte le venue per riempire i 4 campi cambiando colore, coprire **ogni lato del campo**, e mettere dietro i campi non in cemento paesaggi coerenti offuscati dalla profondità (montagne, colli, edifici, cielo, nuvole, sole, notte con luci).

- **Ritaglio** (script `cut.mjs` fuori dal progetto): piano di taglio sugli assi del modello, weld, semplificazione meshoptimizer, texture WebP 512, ruoli materiale `seats` / `frame` / `rail`. Scartati canopia/travi di Roca, anello inferiore e ringhiere di UFC, tetto e pareti di Sndoor, loghi Houston. Scheda completa di sorgenti, autori, licenze e triangoli in `assets/CREDITS.md`.
- **Pezzi** (9 file in `public/models/pieces/`, 2,4 MB): `soccer-bowl`, `soccer-corner`, `ufc-grand`, `ufc-upper`, `ufc-floor`, `sndoor-stand`, `hou-stand-a`, `hou-stand-b`, `roca-frame`. In `src/render/stands.ts`: nuovi id in `StandId` / `STAND_FILES`, `recolor()` esteso a `seats` (tiene la foto dei sedili, tinta dal colore), `frame`, `rail` (e `Rails` del Soccer Stadium), campo `rail` in `Placement`. (`roca-chairs.glb` è stato tolto il 22/12: non era una fila di sedie ma di cunei triangolari.)
- **Disposizione** (tabella in alto): ogni lato dei 4 campi ha spalti. Il corridoio delle telecamere di gioco (x −25..−12 circa, |z| < 7: viste `lontana`, `media`, `vicina`, `pov` e replay) resta libero: i pezzi nuovi stanno ai fondi, agli angoli o dietro le prime file. `rows4` in terra è passato da x −28,5 a x ±9,4 sul lato −z; in erba `ufcUpper` sostituisce `rows3roof` a x −25,4. Le file `rocaChairs` a bordo campo (outdoor, terra, indoor) sono state tolte il 22/12.
- **Sfondo** (`src/render/backdrop.ts`, nuovo; chiamato da `src/main.ts`): `dressBackdrop(scene, base, surface)` carica i 5 GLB di `public/models/backdrop/` e li dispone lontano dal centro (nessun oggetto più vicino di ~60 m, così nulla copre spalti o campo):
  - **Terra (tramonto)**: 13 colli (`hills`) a 118–138 m tinti rosa-bruno, 5 vette (`mountains`) a 180–198 m viola, 2 paesi (`village`) a 66–68 m, fascia di alberi (`tree`, un `InstancedMesh`: 38 a 36×33 m dietro gli spalti + 14 più bassi a 46×42 m), 9 nuvole morbide pesca (sprite dipinti su canvas, non GLB), disco solare in +x, cupola cielo con gradiente (viola → arancio → pesca), nebbia 58→215.
  - **Erba (giorno soleggiato)**: 14 colli verdi a 120–140 m, 4 vette azzurre a 184–200 m, 2 paesi, fascia di alberi (`tree`, 38 a 36×33 m dietro gli spalti + 14 a 46×42 m), 11 nuvole morbide bianche (sprite dipinti su canvas), cielo azzurro con gradiente, nebbia 58→225.
  - **Indoor (notte)**: 9 skyline cittadini (`city-night`, finestre emissive accese, tinta chiara) ad anello a 54–66 m, cielo notte con luna, piano scuro, nebbia 36→135.
  - **Sala indoor** (`src/render/venue.ts`, `buildHall`): le pareti ora si fermano a y 4,2 e riprendono a 9,6 con una fascia-finestra (vetro appena velato + montanti ogni ~6 m) su tutti e 4 i lati: dallo skyline si vede la città illuminata. Soffitto, strisce luce e trave sono piani a faccia singola rivolti in basso: opachi da dentro, invisibili dalle viste dall'alto.
  - **Camera**: `far` in `src/render/scene.ts` portato da 140 a 900 m (la cupola cielo è a 520 m).
- **Verifiche** (Playwright headless 1280×720, dev server 127.0.0.1:5173):
  - `npm test` 58 test passati, `npm run typecheck` e `npm run build` puliti.
  - Riquadri nel mondo di tutti gli `stand-*` delle 4 venue (script `venues.mjs`): nessuna sovrapposizione, tutto dentro il terreno 90 × 56 m (x ±45, z ±28) e dentro la sala indoor (x ±38, z ±30).
  - Schermate guardate: 4 venue da lontano, dall'alto e in pianta; viste di gioco `lontana`/`media`/`vicina`/`pov` per tutte e 4 le superfici (nessun pezzo davanti alla telecamera); replay `venue`. Terra: tramonto con colli, vette, paese, alberi, nuvole e sole; erba: colli e vette verdi/azzurre, paesi, alberi, nuvole bianche; indoor: fascia-finestra con skyline notturno illuminato visibile da tutte le viste di gioco. Unico errore di rete: `GET /favicon.ico` 404 (già così prima).
  - Prestazioni misurate (vista di gioco, `renderer.info`): outdoor 142 chiamate / 0,997 M triangoli; terra 116 / 0,990 M; erba 192 / 1,404 M; indoor 122 / 0,950 M (prima del blocco: 138 / 0,96 M; 91 / 0,96 M; 170 / 1,36 M; 89 / 1,01 M).
  - Schermate aggiornate in `docs/screenshots/` (01–16).

## Bordi del terreno e fascia di alberi dietro gli spalti (22/12, settimo blocco)

Richiesta: in terra ed erba il rettangolo del terreno (90 × 56 m) si staccava dal piano tinta unita dello sfondo; allargare il terreno o sfumarne il bordo e aggiungere una fascia di alberi o siepi subito dietro gli spalti.

- **Terreno** (`src/render/nature.ts`): il piano esterno fotografico (quello scuro, prima 90 × 56 m) ora è **520 × 520 m** con la stessa trama PBR ripetuta (tile 2,25 m in terra, 2,8 m in erba): arriva oltre il limite della nebbia (215 m in terra, 225 m in erba) e il prato/la terra sfumano nell'orizzonte senza bordi visibili. Il campo rasato più chiaro (`WORLD_W × WORLD_D`) resta al centro. Tolti i dischi tinta unita di clay/erba in `backdrop.ts` (resta solo quello scuro indoor).
- **Fascia di alberi** (`src/render/backdrop.ts`, `treeBelt`): il modello `tree.glb` (Cypress Tree, 1.765 triangoli) è ora un unico `InstancedMesh` con due anelli ellittici attorno agli spalti: anello interno di 38 alberi (36 × 33 m, alti 4,8–7,4 m) subito dietro le tribune e anello esterno di 14 alberi più bassi (46 × 42 m, 4,0–5,6 m) per la profondità. Tinta calda 0xd8b89a in terra, verde chiaro 0xe8f0dc in erba. Sostituiscono i 12–14 alberi sparsi di prima; costo: 1 chiamata di disegno per anello, +84 k triangoli in terra e +80 k in erba.
- **Verifiche** (Playwright headless 1280×720, dev server 127.0.0.1:5173):
  - `npm test` 58 test passati, `npm run typecheck` e `npm run build` puliti.
  - Schermate guardate: terra ed erba da lontano, viste di gioco, dall'alto (da −34; 21; 0) e da una quota alta laterale (−30; 16; 18), in pianta: niente più rettangolo staccato, il terreno continua fino all'orizzonte sfumando nella nebbia, gli alberi formano una quinta continua dietro tutti gli spalti senza toccare le tribune (anello a 36 × 33 m, tribune fino a ~32 × 28 m) né le telecamere di gioco. Unico errore di rete: `GET /favicon.ico` 404 (già così prima).
  - Prestazioni misurate (vista di gioco, `renderer.info`): outdoor 142 chiamate / 0,997 M triangoli; terra 108 / 1,074 M; erba 180 / 1,484 M; indoor 122 / 0,950 M.
  - Schermate aggiornate in `docs/screenshots/` (01–16).

## Pubblico su tutti i pezzi di spalti (22/12, ottavo blocco)

Richiesta: aggiungere spettatori anche sui nuovi pezzi di spalti (soccer, Sndoor, Houston, UFC) così nessun lato del campo resta vuoto, controllando che le prestazioni restino buone.

- **Piano pubblico** (`src/render/stadium.ts`): da 32 a **52 persone per venue** (le stesse 15 scansioni: 4 Sophia animate, 3 Nathan, mamme con bimbo, anziani col bastone, signori seduti, coppie, ecc.; le 20 in più sono per lo più statiche, solo 1 Nathan in più).
- **Distribuzione su ogni pezzo**: `Slot` in `stands.ts` ora porta il campo `piece` (id della tribuna: `soccerBowl`, `sndoorStand`, `houA`, `ufcUpper`, `ufcGrand`, `seatRows`, `ring`, …). `dressAudience` mescola i posti dentro ogni pezzo e li assegna a turno (round-robin) fra tutti i pezzi: ogni pezzo, anche il più piccolo, riceve spettatori; le tribune grandi ne ricevono di più. Prima i 32 prendevano solo i primi posti in ordine di piazzamento, cioè quasi solo le tribune vecchie.
- **Sedie a bordo campo** (`rocaChairs`): tolte il 22/12. Erano messe con `rows: 0` (nessuno spettatore) e si vedevano come una fila di cunei triangolari scuri lungo i lati del campo; cambiare colore non bastava, quindi il modello non è più caricato né usato.
- **Verifiche** (Playwright headless 1280×720, dev server 127.0.0.1:5173):
  - `npm test` 58 test passati, `npm run typecheck` e `npm run build` puliti.
  - Schermate guardate: 4 venue dall'alto, da lontano, in vista Media e primi piani sui pezzi nuovi (terra: `soccerCorner`, `houA`, `ufcUpper`, `ufcGrand`; erba: `ufcUpper`, `soccerCorner`, `sndoorStand`, `houA`/`houB`; indoor: `sndoorStand`, `soccerBowl`, `soccerCorner`, `ufcFloor`; outdoor: anello + `houA` + `ufcGrand`): ogni lato ha spettatori, nessuno sul campo o sospeso in aria. Unico errore di rete: `GET /favicon.ico` 404 (già così prima).
  - Prestazioni misurate (vista di gioco, `renderer.info`): outdoor 159 chiamate / 1,219 M triangoli (prima 142 / 0,997 M); terra 124 / 1,292 M (108 / 1,074 M); erba 195 / 1,695 M (180 / 1,484 M); indoor 143 / 1,259 M (122 / 0,950 M). Circa +15–30% di triangoli, tutte sotto 200 chiamate di disegno.
  - Schermate aggiornate in `docs/screenshots/` (01–16).

## Stadi pieni e coerenti (23/12, dodicesimo blocco)

Richiesta: ampliare e riempire le venue nella maniera più realistica possibile, dopo aver tolto la vista duplicata.

- **Anello procedurale** (`src/render/bowl.ts`, nuovo; `buildBowl`): un solo costruttore parametrico per tutte e quattro le venue. La tribuna è un ottagono (lati dritti + angoli smussati a 45°) attorno al campo, con file di gradoni in cemento (alzata 0,42 m, pedata 0,82 m), muretto frontale con cartelloni pubblicitari generici ("FAIR PLAY", "TERRA ROSSA", "THE LAWN", "CENTRE COURT", …), ringhiera sulla prima fila, muro di fondo, seggiolini di plastica colorati (un `InstancedMesh`) e bandiere che sventolano sul bordo alto.
- **Misure per venue**: terra 11 file (muro di fondo a ~6,1 m), erba 9 file, outdoor (cemento) 12 file, indoor 10 file + fascia + 7 file del secondo anello (due livelli, come un palazzetto). La sala indoor ora è 96 × 60 × 20 m (prima 112 × 72 × 20) con vetrata più in alto (10,2–16,2 m), quattro file di strisce luminose sul soffitto e sette capriate scure; il tabellone sta sopra la tribuna di fondo.
- **Pubblico**: i cartoncini colorati riempiono quasi tutti i posti su **tutti** i livelli di qualità (1.400 in bassa, 2.300 in media, 3.000 in alta; prima solo 160 in bassa e niente in media/alta). Le 72 persone realistiche (scansioni 3D) stanno nelle prime file dei lati lunghi, dove le telecamere le vedono; i loro posti restano senza cartoncino. Palette dei cartoncini con colori di vestiti quotidiani (bianco, blu, jeans, grigio, bordeaux, oliva) e qualche colore acceso.
- **Versioni per superficie**: terra = cemento caldo, muri terracotta, seggiolini crema/rosso; erba = cemento chiaro, muri verde scuro, seggiolini verdi/crema; outdoor = cemento grigio-azzurro, muri blu, seggiolini blu/azzurro/giallo/bianco; indoor = cemento antracite, muri blu notte, seggiolini blu/azzurro/oro.
- **Vista Lontana**: la telecamera è salita di 2 m (y 15 → 17, punto guardato 0,5 → 1,0) per guardare sopra il bordo alto della tribuna dietro di sé: prima le teste dell'ultima fila spuntavano sul bordo basso del fotogramma. Il campo e i giocatori restano grandi uguali. L'inquadratura replay «Venue dall'alto» ora passa più in alto (13,5–15,5 m, raggio 33 m) sopra bandiere e tribune.
- **Non più caricati**: i 14 modelli `stands/*.glb`, `arena/arena-stands.glb` e `stadium/seats-sf-arena.glb` restano in `public/models/` e in `assets/CREDITS.md` ma non vengono più caricati in partita (la venue è tutta in codice); il tabellone e le torri faro restano.
- **Verifiche** (Playwright headless 1280×720, dev server 127.0.0.1:5173):
  - `npm test` 105 test passati, `npm run typecheck` e `npm run build` puliti.
  - Schermate guardate: le 4 venue nella vista Lontana, Media, Vicina, POV; qualità bassa, media e alta; replay «Venue dall'alto» e «Dagli spalti»; `?stadio=0` senza errori. Nessun errore in pagina.
  - Prestazioni misurate (`renderer.info`, qualità media, per fotogramma): outdoor 141 chiamate / 1,33 M triangoli; terra 157 / 1,52 M; erba 159 / 1,74 M; indoor 168 / 1,45 M; terra in qualità bassa 95 / 0,68 M, in alta 183 / 1,67 M. Simili a prima (quando si caricavano le tribune Sketchfab) e con l'arena più piena.

## Arredo a bordo campo (22/12, nono blocco)

Richiesta: aggiungere l'arredo a bordo campo in tutte le venue (panchine, ombrelloni, fioriere, cartelli neutri senza marchi, telecamera e raccattapalle) con modelli GLB di alta qualità.

- **Modulo** (`src/render/courtside.ts`, nuovo; chiamato da `src/main.ts` in `Promise.all` insieme a venue, natura e sfondo): `dressCourtside(court, base, surface)` carica 8 GLB da `public/models/courtside/` (7,6 MB, tutti CC BY 4.0, scheda in `assets/CREDITS.md`), li normalizza in altezza/larghezza con i piedi a y 0, li dispone e aggiunge due cartelli disegnati su canvas.
  - **Cosa c'è per venue**: 2 panchine (legno e ferro, 1,85 m), 2 ombrelloni (2,45 m) accanto alle panchine, 2 fioriere esagonali in cemento (0,8 m), 2 palme in vaso (1,72 m), 2 monstere in vaso (1,38 m) dietro la sedia dell'arbitro, 1 telecamera su cavalletto (2,05 m, corpo tinto grafite) nell'angolo +x/−z girata verso il centro, 2 raccattapalle (1,46 m: uno corre al palo rete lato +z, uno indica in alto al palo lato −z), 2 cartelli perimetrali 1,7 × 0,64 m (`TENNIS` verde, `FAIR PLAY` blu, nessun marchio).
  - **Disposizione**: due tabelle in codice, `STD` (outdoor, terra, indoor: angoli e fascia dietro l'arbitro) e `GRASS` (erba: i pezzi d'angolo stanno più vicini al campo, quindi panchine, ombrelloni, fioriere e telecamera si stringono sugli angoli +x e la seconda palma va a −x/+z). Il corridoio delle telecamere di gioco (x −25..−12, |z| < 7) resta libero; niente arredo sul campo né addosso agli spalti.
  - **Materiali**: le scansioni dei ragazzi sono scure, quindi in codice si toglie l'emissiva (nera) e si alza il colore a 1,35; la telecamera ha solo colori piatti e viene tinta grafite con lente lucida; il resto tiene le texture PBR originali (WebP 1024). Nessuna ombra proiettata (come spettatori e spalti), solo ricezione.
  - **Cartelli**: corpo verde scuro, due gambe, faccia con testo su canvas 512×192 — 4 chiamate di disegno per cartello.
- **Alleggerimento (22/12, stesso blocco)**: fioriera, palma e monstera rifatte con `mysimp.mjs` (saldatura per sola posizione, semplificazione meshopt in due passate, vertici compattati): fioriera 43.192 → 18.074 triangoli (1,53 → 0,46 MB), palma 17.618 → 8.120 (1,89 → 0,71 MB), monstera 9.298 → 3.679 (1,04 → 0,83 MB). In totale `public/models/courtside/` passa da 7,6 a 5,3 MB; vicino al campo la fioriera a 6 k sembrava sciolta, quindi si è tenuta a 18 k (aspetto uguale all'originale nel primo piano), palma e monstera a 8 k e 3,7 k sono indistinguibili.
- **Verifiche** (Playwright headless 1280×720, dev server 127.0.0.1:5173):
  - `npm test` 58 test passati, `npm run typecheck` e `npm run build` puliti.
  - Schermate guardate: primi piani su terra (angolo +x/+z, panchina+ombrellone, arbitro+monstera, telecamera, raccattapalle), erba (angoli e palma), indoor e outdoor (angolo +x/+z), poi 4 venue da lontano e dall'alto, viste Media/Vicina/POV e replay (venue, campo, spalla, gradoni): panchine sotto l'ombrellone, fioriere e piante in vaso ai bordi, telecamera e raccattapalle al loro posto, cartelli leggibili e senza marchi. Unico errore di rete: `GET /favicon.ico` 404 (già così prima).
  - Prestazioni misurate (vista di gioco, `renderer.info`): outdoor 186 chiamate / 1,312 M triangoli (prima 159 / 1,219 M); terra 151 / 1,386 M (124 / 1,292 M); erba 229 / 1,839 M (195 / 1,695 M; con l'arredo non alleggerito 1,935 M); indoor 170 / 1,353 M (143 / 1,259 M). Tutte sotto 230 chiamate di disegno.
  - Schermate aggiornate in `docs/screenshots/` (01–16).

## Rete in codice, corde più spesse, rete e nastro che si muovono (23/12, tredicesimo blocco)

Richiesta: sistemare la fisica della pallina sulla rete, fare muovere rete e nastro, perfezionare la rete GLB (buco senza rete sotto il nastro) e renderla un po' più marcata da lontano.

- **Perché c'era il buco**: il modello `arena-net.glb` è una griglia di fili di ferro ma il suo bordo alto non è dritto: al centro (ultimo metro) arriva a 0,923 m, fino a 4 m a 0,992 m, solo negli ultimi 2 m ai pali arriva a 1,062 m. Il vecchio codice lo stirava come se fosse alto 1,06 m dappertutto e lo portava al bordo basso del nastro: al centro restava un buco di 6–12 cm senza rete. Inoltre pesava 8,3 MB e 230.000 vertici per 16.000 triangoli utili.
- **Nuova rete** (`src/render/net.ts`, nuovo; `createNet`): costruita in codice e al posto del GLB. Griglia di corde a sezione quadrata da 1,5 cm (prima 1 cm × 0,5 cm), 13 corde orizzontali e 184 verticali ogni 7 cm circa, dalla corda di fondo (3 cm sopra il suolo) fino al nastro; la corda più alta entra dentro il nastro (nessun buco). Nastro bianco spesso 2,6 cm e alto 5,5 cm, tirante centrale, pali da 10 cm di diametro con perno alla base. Una sola chiamata di disegno per la griglia, una per il nastro, 16.000 triangoli in tutto (prima 77.000); ombra vera sulla superficie; `arena-net.glb`, `net-3dassets.glb` e `net-mint.glb` restano in `public/models/` ma non vengono più caricati.
- **Movimento** (`src/render/netMotion.ts`, nuovo; funzioni pure con test in `tests/netMotion.test.ts`): ogni contatto con la rete è un'oscillazione smorzata. Corpo della rete: la maglia si gonfia verso il lato opposto alla pallina di 8–28 cm secondo la velocità, si allarga 0,55 m lateralmente, poi torna indietro e vibra (2,6 Hz, smorzamento 0,2 s, dura 0,9 s). Nastro (net cord): il nastro e la parte alta della maglia vengono tirati in giù di 3–8,5 cm e verso l'altro lato, poi schizzano in su e oscillano (3,4 Hz, 0,7 s; sotto i ~30 cm dal nastro la maglia non si muove). Palo: la maglia trema 2–5 cm vicino al palo e il palo si inclina di ~2° verso l'esterno, poi torna. La pallina, durante il primo decimo di secondo dopo un colpo sul corpo della rete, viene disegnata dentro la tasca della rete (stesso spostamento della maglia in quel punto: `ballPocketX`), così preme la rete invece di restare sospesa davanti.
- **Fisica** (`src/sim/match.ts`, `matchTypes.ts`): `stepWithNet` decide come prima corpo, nastro o palo; ora ogni contatto viene riportato in `match.netPing` (id crescente, tipo, punto z/y, lato da cui arriva la pallina, velocità prima del contatto). Il replay registra questi dati in ogni passo e li fa partire in slow motion (×0,35) quando la pallina tocca la rete; la pausa del menu TV ferma anche la vibrazione. Nessuna modifica ai valori di rimbalzo in `src/sim/ball.ts`.
- **Verifiche** (Edge headless 1280×720, dev server 127.0.0.1:5173):
  - `npm test` 110 test passati (4 nuovi in `tests/netMotion.test.ts`, 1 in `tests/match.test.ts` per `netPing`), `npm run typecheck` e `npm run build` puliti.
  - Schermate guardate: primi piani di terra e bordo nastro, palo, rete intera, vista dall'alto della tasca (14,5 cm di spostamento massimo misurato in codice al centro, torna a 0 dopo la vibrazione), nastro che si abbassa di 5,4 cm sotto il colpo di net cord, palo inclinato; le 4 viste Lontana di terra, erba, outdoor e indoor con la rete nuova (nessun buco sotto il nastro, maglia ben visibile da lontano) e la vista Media della terra.
  - Prestazioni misurate (vista di gioco, `renderer.info`, qualità media, per fotogramma): outdoor 137 chiamate / 1,21 M triangoli (prima 141 / 1,33 M); terra 153 / 1,40 M (157 / 1,52 M); erba 155 / 1,62 M (159 / 1,74 M); indoor 164 / 1,33 M (168 / 1,45 M); terra bassa 92 / 0,62 M (95 / 0,68 M), alta 179 / 1,55 M (183 / 1,67 M). Caricamento iniziale circa 0,5–2 s più rapido (8,3 MB in meno da scaricare).

## Ultra reale: pubblico, seggiolini, ringhiere e cartelloni (23/12, quattordicesimo blocco)

Richiesta: spettatori, seggiolini, ringhiere e cartelloni pubblicitari tutti ultra realistici.

- **Pubblico** (`src/render/crowd.ts`, `public/models/crowd/atlas.webp`): i cartoncini del pubblico ora usano vere foto delle scansioni sedute. Atlante 1024×960 con 12 celle (4 persone sedute × 3 angoli), generato con three.js e impaginato con sharp (55 KB); una sola chiamata di disegno per tutti i cartoncini, perché la cella si sceglie nel vertex shader con l'attributo `aCell`. Bambini circa il 5%, altezza 0,9–1,04, orientamento e luminosità un po' diversi per ogni spettatore. Densità: 3.400 cartoncini in bassa, 6.000 in media, 7.600 in alta (prima 1.400 / 2.300 / 3.000): le tribune sono quasi piene. I 40 / 72 spettatori 3D restano davanti; se l'atlante manca si torna ai cartoncini a silhouette. Sfera di ingombro calcolata dopo il piazzamento (prima il pubblico spariva quando il centro del campo usciva dall'inquadratura).
- **Seggiolini** (`src/render/seat.ts`, nuovo): un guscio unico sagomato (seduta a catino, schienale inclinato, bordo superiore arrotondato, spessore 3,6 cm, 156 triangoli, geometria indicizzata con normali morbide) al posto di tre scatole; sotto ogni fila una trave d'acciaio con piedini sul gradone. Stessi colori per modulo, plastica più lucida. Vale per tutte e quattro le venue.
- **Ringhiere** (`src/render/rails.ts`, nuovo; `tube()` in `bowlSweep.ts`): nel Grande catino pannelli di vetro temperato in canale d'acciaio, corrimano tondo e montanti con piastre; negli altri stadi ringhiere a tubi tondi verniciati (corrimano + due barre) su pali quadrati con piastre. Montanti ogni ~2 m (prima barre quadrate ogni 3,2 m).
- **Cartelloni** (`src/render/ads.ts`, nuovo; `flags.ts` separato da `bowl.ts`): quattro grafiche pubblicitarie (testo centrato, banda obliqua, cerchio con emblema, fascia con punti), ognuna col proprio accento di colore; pannelli LED con matrice di punti e bagliore per il Grande catino, stampati opachi per terra/erba/indoor. Anche i due cartelli a bordo campo usano le stesse grafiche, con cornice scura e piedi a slitta (mesh unite: 4 chiamate in meno). Nessun marchio vero. Nastro sul muro di cinta 3072×256, tappo d'alluminio in cima; bandiere tolte davanti al maxischermo (in POV lo coprivano).
- **Verifiche** (Edge headless, GPU Adreno X1-45, 1280×720, qualità media, dev server 127.0.0.1:5173):
  - `npm test` 126 test passati (3 nuovi in `tests/venue.test.ts`: guscio del seggiolino, tubo d'acciaio, atlante e stile), `npm run typecheck` e `npm run build` puliti; nessun errore di console.
  - Schermate guardate: Grande catino in Lontana, Media, Vicina, POV (maxischermo leggibile), replay Venue e Gradoni, primi piani su cartelloni, ringhiere, seggiolini e pubblico (3 lati); terra, erba e indoor in Lontana/Media e replay per controllo regressioni.
  - Prestazioni (vista di gioco, `renderer.info`): Grande catino 143 chiamate / 2,46 M triangoli (prima 146 / 1,50 M; +1,17 M per i 7.524 seggiolini sagomati); terra 142 / 1,70 M (147); erba 145 / 1,87 M (150); indoor 149 / 1,83 M (154). Tutte sotto 150 chiamate di disegno.

## Fps del Grande catino e Arena antica (terra), tappa S1 (23/12, quindicesimo blocco)

Richiesta: misurare gli fps del Grande catino in bassa, media e alta; se in bassa cala, alleggerire i seggiolini. Poi la tappa S1 della terra.

- **Fps del Grande catino** (Edge headless, GPU Adreno X1-45, finestra 1920×1080, vista Media, partita avviata, 6 s di misura dopo 1,5 s di riscaldamento, pagina portata in primo piano perché le schede in secondo piano vengono rallentate):
  - bassa: 120 fps di media, minimo (5% dei fotogrammi più lenti) 117,6 fps; render 1280×720, 78 chiamate di disegno, 1,62 M triangoli, 3.400 cartoncini, nessun pubblico 3D.
  - media: 97,3 fps di media, minimo 59,9; render 1920×1080, 141 chiamate, 2,43 M triangoli, 6.000 cartoncini, 40 persone 3D.
  - alta: 66,4 fps di media, minimo 59,2; render 1920×1080 con bloom, 72 persone 3D (con il post effetto `renderer.info` segna solo l'ultimo passaggio, quindi le chiamate della scena non sono riportate).
  - In bassa non cala (120 fps): i seggiolini restano come sono.
- **Arena antica** (`src/render/venues/clay.ts`, nuovo; la terra esce da `legacy.ts`): pianta ottagonale; un solo anello ripido (alzata 0,55 m), 13 file su fondo e lati lunghi, 8 dietro la telecamera; nessuna copertura; muro di cinta terracotta; cartelloni stampati (ARENA ANTICA, TERRA ROSSA, FAIR PLAY, SUNSET CUP), bandiere; `overview` per il replay (raggio 58, altezza 34, angoli −2,8…−2,3). Via torri faro e tabellone: gli elementi unici sono arcate, alberi, ombrelloni. Luce tramonto caldo già presente, nessuna modifica.
- **Chiusura del dislivello** (`bowl.ts`): la chiusura dei lati alti dove incontrano il lato basso (prima solo per l'ovale a ±120°) ora vale anche per l'ottagono, ai due spigoli accanto al lato telecamera (vertice preso dal loop: fine del lato sinistro, inizio del lato destro). Nessun buco fra i gradoni alti e quelli bassi.
- **Panche in pietra** (`bowl.ts`, `style.bench`): per l'Arena antica niente seggiolini di plastica: una panca di pietra alta 0,42 m e profonda 0,42 m per fila (colore `benchColor`, più scuro dei gradoni), il pubblico siede sulla panca; il mesh `bowl-seats` non viene creato (0 seggiolini a istanza).
- **Arcate in mattoni** (`src/render/arcade.ts`, nuovo): muro di archi a tutto sesto (baia 3,5 m, apertura 2,2 m, fascia 0,7 m, spessore 0,75 m, alto 3,7 m sopra il muro di fondo) sui tre lati alti, con texture di mattoni terracotta disegnata su canvas (512×512, una piastrella ogni 1,6 m: mattoni con giunti, luce/ombra e colature), cornicione e terrazza in pietra fra muro di fondo e arcade. 1 chiamata per il mattone, 1 per pietra e terrazza.
- **Cipressi, pini e ombrelloni** (`src/render/garden.ts`, nuovo): 28 alberi generati in codice dietro l'arcade (cipressi italiani 11,4–15,4 m; pini domestici 14–16,6 m con chioma a più lobi) con colori per vertice; 10 ombrelloni a spicchi (crema/terracotta/ocra) con falda e palo, sul terrazzo dei due lati lunghi e del fondo. Tutto in 2 chiamate di disegno (alberi, ombrelloni).
- **Verifiche** (Edge headless 1280×720, qualità media, dev server 127.0.0.1:5173):
  - `npm test` 127 passati (1 nuovo per l'Arena antica in `tests/venue.test.ts`), `npm run typecheck` e `npm run build` puliti; nessun errore di console.
  - Schermate guardate: terra in Lontana, Media, Vicina, POV, replay Venue e Gradoni, primi piani su spigolo di chiusura, arcata, terrazza e panche; Grande catino, erba e indoor in Lontana e replay Venue per controllo regressioni.
  - Prestazioni (vista di gioco): terra 139 chiamate / 1,25 M triangoli (prima 142 / 1,70 M: via i 2.496 seggiolini, più 4 chiamate per arcata, alberi e ombrelloni); Grande catino 143 / 2,46 M; erba 145 / 1,87 M; indoor 149 / 1,83 M. Tutte sotto 150 chiamate.

## Club del giardino (erba), tappa S1 (24/12, sedicesimo blocco)

Richiesta: la tappa S1 dell'erba, «Club del giardino» (tabella 3.2 dell'MD).

- **Descrizione** (`src/render/venues/grass.ts`, nuovo; l'erba esce da `legacy.ts`, che ora tiene solo il Palazzetto): pianta rettangolare ad angoli aperti; spalti bassi e diversi sui quattro lati (fondo 8 file, lati lunghi 10 e 9, dietro le telecamere 6; alzata 0,42 m); tettoie a falde sui due lati lunghi (`roof: 'canopy'`), pali sottili; muretto fronte verde club; seggiolini chiari (crema, con alcuni verdi); cartelloni stampati (GARDEN CLUB, FAIR PLAY, ERBA, TENNIS); niente torri faro né tabellone GLB né bandiere; elementi unici `clubhouse`, `hedges`, `manualboard`; `overview` per il replay (raggio 54, altezza 27, angoli −2,65…−2,1).
- **Pianta rettangolare** (`bowlPlan.ts`): `loop('rectangle', off)` = anello chiuso di 12 spigoli: per lato un tratto centrale diritto (`straight: true`, quello che porta le gradinate) e due bracci corti agli angoli (`straight: false`, solo muretto e striscia cartelloni). `RECT_GAP = 4,2` m: ogni gradinata si ferma a 4,2 m dall'angolo, così i quattro angoli restano aperti.
- **Costruttore** (`bowl.ts`): `part()` per il rettangolo usa solo il tratto diritto; il bordo superiore del muretto (`capEdges`) gira anche sugli angoli; nuova chiusura «angoli aperti»: ai due capi di ogni gradinata muri a gradoni dal suolo fino all'ultima fila (più il termine del muro di fondo), come per il dislivello dell'ottagono. Tetto: ovale = pensilina a sbalzo, rettangolo = `gableCanopy` per i lati con `roof: 'canopy'`.
- **Tettoie a falde** (`bowlRoof.ts`, `gableCanopy`): due falde in lamiera verde scuro (gronda davanti a 0,35 m dal muretto, colmo al 58% della profondità, gronda dietro a 0,85 m oltre il muro di fondo; spessore 0,18 m con colmo e teste di falda chiuse), pali quadri da 0,11 m: davanti sulla prima fila (alti dal gradone), dietro a terra sotto la gronda posteriore. Tutto nel mesh `bowl-roof`.
- **Club house con torre dell'orologio** (`src/render/club.ts`, nuovo): padiglione 7 × 14 m dietro il fondo a sinistra (pareti color crema con plinto in pietra, tetto a due falde in ardesia con gronda 0,5 m, comignoli, fascia e bargeboard bianchi, 5 finestre a ghigliottina sul fronte campo, 2 sul timpano, porta); torre 3 × 3 m alta 14,8 m all'estremità sinistra, con due corsi verdi, cornice bianca, cuspide in ardesia a 18 m e puntale; due quadranti d'orologio da 2,1 m (lancette alle 10:10) sui lati verso il campo. Un mesh con colori per vertice (`club-house`) + un mesh per i quadranti (`club-clock`).
- **Siepi** (`club.ts`, `addHedges`): 12 blocchi arrotondati con rilievo a rumore (verde scuro in basso, più chiaro in cima), tre per angolo (due filoni lungo i capi delle gradinate e il blocco d'angolo, sovrapposti per non avere giunture) che riempiono i quattro angoli aperti. Un mesh (`club-hedges`).
- **Tabellone manuale** (`src/render/flipboard.ts`, nuovo): armadio 4,6 × 2,5 m verde scuro su due pali dietro il fondo a destra, con tetto a due falde bianco e faccia disegnata su canvas: intestazione CLUB DEL GIARDINO, colonne 1° SET / 2° SET / 3° SET / PUNTI, cartelline crema TU 6-3-0-30 e AVVERSARIO 4-6-0-15. Due mesh (`club-flipboard`, `club-flipboard-face`).
- **Ritocchi**: in `backdrop.ts` la cintura di alberi dell'erba si sposta più indietro (44 × 39 m, anello esterno 54 × 48) per non entrare nel club house e nelle siepi; in `venue.ts` la luce d'ambiente dell'erba sale da 0,95 a 1,08 (facciate in ombra più chiare, mattino chiaro). `stands.ts` chiama club house, siepi e tabellone manuale; il Palazzetto tiene il suo tabellone GLB.
- **Verifiche** (Edge headless 1280×720, qualità media, dev server 127.0.0.1:5173):
  - `npm test` 128 passati (1 nuovo per il Club del giardino in `tests/venue.test.ts`: lati 6–10 file tutti diversi, tettoie solo sui lati lunghi, elementi unici, anello rettangolare chiuso di 12 spigoli con gradinate accorciate di 4,2 m per lato); `npm run typecheck` e `npm run build` puliti; nessun errore di console.
  - Schermate guardate: erba in Lontana, Media, Vicina, POV, replay Venue e Gradoni, primi piani su club house, spigolo con siepi, tettoia, tabellone, vista dall'alto e vista Media pulita; Grande catino, Arena antica e indoor in Lontana / replay Venue per controllo regressioni.
  - Prestazioni (vista di gioco): erba 139 chiamate / 1,78 M triangoli (prima 145 / 1,87 M: via torri faro e tabellone GLB, più tettoie, club house, siepi e tabellone manuale; 1.639 seggiolini, 1.457 cartoncini); Grande catino 143 / 2,46 M; terra 139 / 1,25 M; indoor 149 / 1,83 M. Tutte sotto 150 chiamate.

## Palazzetto notturno (indoor), tappa S1 (24/12, diciassettesimo blocco)

Richiesta: l'ultima tappa S1 dell'MD, il «Palazzetto notturno» (tabella 3.2): pianta a ferro di cavallo, due anelli con palchi vetrati tra i due, tetto chiuso con travi a vista, cubo schermo, anello LED e tunnel illuminato; spalti al buio e campo illuminato; pubblico scuro con flash.

- **Descrizione** (`src/render/venues/indoor.ts`, nuovo; `legacy.ts` eliminato, il vecchio palazzetto non serve più): pianta `horseshoe`; fondo e lati lunghi 10 file + 8 in alto (due anelli, alzata 0,42 m), lato vicino senza gradinate (fondo aperto); tetto `full`; muretto blu notte alto 0,9 m; elementi unici `palace`, `cubescreen`, `ledring`, `tunnel`; stile: calcestruzzo grigio scuro, ringhiere in acciaio, tetto scuro, cartelloni LED, vetro sulle ringhiere, `skyboxes`, `crowdDim 0,42`, `flashes`; seggiolini blu notte, antracite, bordeaux e ocra spento; `overview` { raggio 24, altezza 9,6, angoli −0,64…−0,40 }.
- **Ferro di cavallo** (`bowlPlan.ts`): `loop('horseshoe', off)` = anello chiuso di 6 spigoli: fondo dritto, due angoli smussati (5,0 m), due lati lunghi e lato vicino (solo muretto e cartelloni). `bowl.ts`: il lato vicino non costruisce gradinate né tetto; i capi delle gradinate verso il fondo aperto sono chiusi da muri a gradoni sul piano a 45°.
- **Sala** (`src/render/palace.ts`, nuovo): 4 mesh uniti — `palace-shell` (pareti, timpani, falde del tetto con colmo, vetrata del fondo con traversi, muri laterali), `palace-trusses` (capriate d'acciaio con montanti e diagonali, arcarecci, gabbia del cubo, tubi di sospensione di cubo e anello, una capriata dietro la telecamera Lontana), `palace-glass` (vetrata sul cielo notturno e vetro dei palchi), `palace-skyboxes` (fascia calda dei palchi tra i due anelli, con lampade, finestre, tavolini e sagome sedute, su tutti e tre i lati).
- **Cubo, anello e tunnel** (`src/render/palaceGear.ts`, nuovo): cubo sospeso a 6,6 m con 4 schermi laterali e uno inferiore (atlante 2×2: titolo e punteggio, sessione notturna, Fair Play, emblema Indoor); anello LED ellittico 14,4 × 10 m attorno al cubo, con testo leggibile sia da fuori sia dal campo (due bande, esterna e interna specchiata); tunnel basso dietro il fondo (bocca a −19,6 m, fondo a −27,6 m, 2,3 m di altezza) con lesena e architrave scure, fascia LED calda e laterale azzurra, strisce a parete e a soffitto, uscita luminosa con gradiente, luce calda sul pavimento antistante e insegna PLAYERS.
- **Pubblico scuro e flash** (`crowd.ts`, `stadium.ts`, `stands.ts`, `main.ts`): `CrowdLook` con `dim` e `flashes`; i cartoncini e le persone 3D vengono scuriti (0,42); 32 flash di fotocamera (InstancedMesh additivo, lampi di 0,14 s sparsi, raffica di 6 a fine punto). I posti liberi vengono mescolati con un seme fisso, così le qualità con meno cartoncini lasciano vuoti sparsi e non un blocco unico.
- **Luci e sfondo** (`venue.ts`, `backdrop.ts`): niente più sala in muratura (`buildHall` tolta); luci indoor notturne (ambiente blu scuro, luce calda 2,9 sopra il campo); nebbia notturna e fondale con città illuminata dietro la vetrata.
- **Verifiche** (Edge headless 1280×720, qualità media, dev server 127.0.0.1:5173):
  - `npm test` 129 passati (nuovo test del Palazzetto in `tests/venue.test.ts`: anello a 6 spigoli, lati 0/10/10/10, tetto pieno, elementi unici, stile; aggiornato il test ultra-real: ora anche l'indoor ha cartelloni LED e vetro sulle ringhiere); `npx tsc --noEmit` e `npm run build` puliti; nessun errore di console.
  - Schermate guardate: Palazzetto in Lontana, Media, Vicina, POV, replay Venue e Gradoni; primi piani su tunnel, cubo e anello, palchi, tetto, curva e spigolo del fondo; Grande catino, Arena antica ed erba in Lontana e replay Venue per controllo regressioni.
  - Prestazioni (vista di gioco): indoor 142 chiamate / 1,73 M triangoli (prima 149 / 1,83 M), 4.145 seggiolini, 3.755 cartoncini, 32 flash; Grande catino 143 / 2,46 M; terra 139 / 1,25 M; erba 139 / 1,78 M. Tutte sotto 150 chiamate.
