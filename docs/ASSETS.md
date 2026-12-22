# Asset 3D importati: cosa c'è e come si usa

Tutti i file stanno in `public/models/` e sono elencati con fonte e licenza in `assets/CREDITS.md`.
Le dimensioni sono quelle reali dopo la normalizzazione. I file grossi sono stati ricompressi (texture WebP 1024 px) senza perdere qualità visibile.

## Cosa è già usato in partita

| Cosa | File | Come si cambia |
| --- | --- | --- |
| Pallina | `balls/ball-grab3d.glb` (10.068 triangoli) | `?palla=mint67` oppure `?palla=3dassets` |
| Racchetta giocatore | `rackets/racket-grab3d.glb` (12.888 triangoli) | `?racchetta=<id>` |
| Racchetta avversaria | `rackets/racket-mint-cartoon.glb` | `?avversaria=<id>` |
| Rete | `net/net-3dassets.glb` (12,8 m, con pali) | sostituisce da sola la rete procedurale |
| Sedia arbitro | `umpire-chair/chair-mint.glb` | aggiunta di fianco al palo rete |

Esempio: `http://127.0.0.1:5173/?racchetta=vinish&avversaria=mint&palla=mint67`

ID delle racchette giocabili: `grab3d`, `mint`, `mint-cartoon`, `vinish`, `3dassets`, `polypizza`, `procedurale` (quella fatta in codice).
Se un file non si carica, il gioco usa automaticamente la racchetta o la pallina procedurale.

## File importati e non ancora usati in partita

- `rackets/racket-vinish-set.glb`: racchetta con due palline; `rackets/racket-in-cover-3dassets.glb`: racchetta nella custodia.
- `net/net-mint.glb`: sezione di rete da 1,9 m (bella ma troppo corta per il campo intero).
- `umpire-chair/chair-3dassets.glb`: sedia arbitro low poly.
- `stadium/`: kit di partenza per lo stadio (vedi `docs/STADI-E-REPLAY.md`): arena Mint, tribune e gradinata vinish.dev, tribuna coperta, torre faro, pallone da stadio, bleacher/panchina/tabellone/faro/club 3dassets.

## Come aggiungere una racchetta

1. Prendi un GLB con licenza CC0 o CC BY e aggiungi la riga in `assets/CREDITS.md`.
2. Normalizzalo con lo script in `/tmp/tennis-char/norm2.mjs` (o a mano): lunghezza 0,685 m lungo **Y**, impugnatura a y = 0, larghezza lungo **X**, piatto corde lungo **Z**.
3. Metti il file in `public/models/rackets/` e aggiungi una riga a `RACKETS` in `src/render/racket.ts`.

Per una pallina basta un GLB sferico centrato in `public/models/balls/` e una voce nella tabella `ballModel` in `src/main.ts`.

## Verifiche fatte

- `npm test` (51 test) e `npm run typecheck` passano.
- In anteprima: pallina, rete, sedia e due racchette importate si caricano (HTTP 200) senza errori in console.
- Controllo numerico: con la racchetta Grab3D il centro della testa cade esattamente sul punto di contatto del colpo (`-11.8, 0.9, 2.0`), l'impugnatura sta nel palmo; rete 12,8 × 1,15 m centrata sul campo; sedia alta 2,35 m a terra vicino al palo; pallina 0,12 m.
