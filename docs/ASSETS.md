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
