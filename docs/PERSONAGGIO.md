# Personaggio (F10)

Il giocatore sul PC è una persona vera: un modello 3D realistico **Grab3D (CC0)**, come `player.glb` e `opponent.glb`. Niente manichino low-poly. Il creatore permette di scegliere tra 5 giocatori reali (uomini e donne, con i loro corpi, vestiti, capelli e scarpe) e il colore della racchetta. L'avversario resta `opponent.glb` (Atleta).

## Scelte

| Voce | Valori |
|---|---|
| Sesso | Uomo, Donna |
| Personaggio | Uomo: Teenager (`player.glb`), Uomo in maglietta (`characters/man-in-tshirt.glb`), Pugile (`characters/boxer.glb`). Donna: Atleta (`opponent.glb`), Ragazza in felpa (`characters/teen-girl.glb`) |
| Colore racchetta | 6 colori (Blu, Rosso, Giallo, Verde, Nero, Bianco) |

In tutto 5 modelli reali × 6 colori = 30 combinazioni. La voce Sesso passa all'altro sesso e sceglie il primo modello; la voce Personaggio gira solo tra i modelli dello stesso sesso.

## Modelli reali e scheletro

- **Stessa ossatura del gioco**: tutti e 5 i GLB hanno le stesse **24 ossa con gli stessi nomi** (`Hips`, `Spine02`, `Head`, `LeftArm`, ..., `RightHand`) e la stessa posa di riposo a A. Per questo pose procedurali, mocap, battuta, scivolate, tuffi e riavvolgimento funzionano senza cambiare il codice dell'animazione (`human.ts`, `retarget.ts`).
- **Nuovi modelli Grab3D (CC0)**: `man-in-tshirt.glb`, `boxer.glb`, `teen-girl.glb`, scaricati dai file rigati di Grab3D (300.000 triangoli, texture 1–4 MB). Ridotti come i modelli già in gioco: **18.000 triangoli**, texture WebP 640 px, meshopt + quantizzazione, animazioni walk/run rimosse. Peso: 0,34–0,41 MB l'uno (sotto 6 MB per personaggio). Dettagli e fonti in `assets/CREDITS.md`.
- **Racketta**: procedurale (`makeRacket`) con il colore scelto; la racchetta colorata si vede in campo e nell'anteprima.
- **Universal Base Characters (Quaternius, CC0)**: valutato e non usato (stile cartoon, solo 2 corpi in mutande, nessun vestito, scheletro Unreal diverso). Vedi `assets/CREDITS.md`.
- **Cosa si può più cambiare**: i modelli Grab3D sono corpi unici con i vestiti già dipinti; non si possono cambiare carnagione, acconciatura o singoli capi senza altri modelli reali. Per questo il creatore ora sceglie tra persone reali complete, non più 11 voci finte.

## Come si usa

- Nel menu TV (senza `?avvio=1`) c'è la voce **Personaggio** tra Qualità e Inizia a giocare. Invio (o OK sul telefono) apre la schermata: le 3 voci a destra, l'anteprima 3D che ruota a sinistra col modello reale e la racchetta colorata, e **Fatto** in fondo.
- Comandi: Su/Giù per scegliere, ← → per cambiare, Invio oppure OK del telefono per confermare (su Fatto salva e chiude), Esc per annullare. Funziona anche il mouse.
- Salvataggio in `localStorage` con la chiave `tp.character`, testo compatto `modello|racchetta` (esempio `1|3` = Uomo in maglietta, racchetta verde). Valori vecchi o rotti vengono ripuliti da `sanitizeCharacter` e tornano al default (Teenager, racchetta blu).
- Dopo «Fatto» la pagina si ricarica sul menu delle impostazioni (stesse scelte) e il personaggio nuovo è già in campo.

## File

- `src/character/character.ts`: elenco modelli reali, colori racchetta, voci, ciclo, codifica/decodifica, salvataggio.
- `src/render/avatarPreview.ts`: anteprima 3D che ruota; carica il GLB reale scelto (in cache) e gli mette in mano la racchetta colorata.
- `src/ui/creatorView.ts`: schermata TV del creatore.
- `src/main.ts`, `src/ui/menu.ts`, `src/render/human.ts`, `src/render/player.ts`, `src/style.css`: voce di menu, apertura creatore, tasti, caricamento del modello scelto, ricarica.
- `public/models/characters/{man-in-tshirt,boxer,teen-girl}.glb`: nuovi modelli reali.
- Tolto il manichino procedurale (`src/render/avatar.ts` rimosso).

## Prove fatte (24/12)

- `tests/f10.test.ts`, 2 test:
  - dati: 5 modelli con file esistenti in `public/models`, almeno 2 per sesso, id e file unici; 3 voci (Sesso, Personaggio, Colore racchetta); Sesso cambia sesso, Personaggio gira solo tra i modelli dello stesso sesso e torna al punto di partenza, Colore gira su 6 e torna; codifica/decodifica (`1|3`), testi rotti rifiutati, salvataggio vecchio del manichino ripulito al default; 30 combinazioni.
  - modelli: ogni GLB della lista ha 1 scheletro con le stesse 24 ossa di `player.glb`, 1 mesh, 1 materiale, 0 animazioni, 15.000–60.000 triangoli, texture WebP, meno di 6 MB.
- `tests/menu.test.ts`: la voce «Personaggio» apre il creatore.
- `npm run typecheck` pulito, `npm test` 198/198, `npm run build` ok.
- **Prova nel browser** (Chromium, 1280×720, dev server, tasti veri `keydown`):
  1. Menu → Personaggio: schermata con Sesso, Personaggio, Colore racchetta, Fatto; anteprima del Teenager reale con racchetta blu.
  2. Cambiate le voci: Donna → Ragazza in felpa con racchetta rossa; Uomo → Uomo in maglietta con racchetta rossa; Pugile (verificato che si carichi); nessun errore in console. Anteprime guardate: Teenager, Ragazza in felpa, Uomo in maglietta.
  3. Scelto Uomo in maglietta + racchetta verde, «Fatto» → `localStorage['tp.character'] = '1|3'`, pagina ricaricata sul menu (`?superficie=clay&vista=vicina&qualita=media`), «Inizia a giocare» → in campo c'è l'uomo reale con la racchetta verde.
  4. In partita (terra, vista vicina): posa di battuta con braccio alzato e racchetta in mano; con il telefono collegato (stesso link in un iframe invisibile per l'autopilota) e una palla lontana, scivolata a 4,64 m/s vista di schiena: il modello reale segue la posa d'affondo, con polvere e segno sul campo; nessuna deformazione anomala vista.
  5. Console senza errori di gioco.
- **Non provato**: un telefono e una TV veri (OK del pad Menu TV nella schermata Personaggio, stessa strada della tastiera); tutti e 5 i modelli in tutte le pose (in campo provato Uomo in maglietta in battuta e scivolata; gli altri visti in anteprima).
