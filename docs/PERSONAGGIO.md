# Personaggio (F10)

Il giocatore sul PC è una persona vera: un modello 3D realistico **Grab3D (CC0)**, come `player.glb` e `opponent.glb`. Niente manichino low-poly. Il creatore permette di scegliere tra 6 giocatori reali (3 uomini e 3 donne, con i loro corpi, vestiti, capelli e scarpe) e il colore della racchetta. L'avversario resta `opponent.glb` (Atleta).

## Scelte

| Voce | Valori |
|---|---|
| Sesso | Uomo, Donna |
| Personaggio | Uomo: Teenager (`player.glb`), Uomo in maglietta (`characters/man-in-tshirt.glb`), Pugile (`characters/boxer.glb`). Donna: Atleta (`opponent.glb`), Ragazza in felpa (`characters/teen-girl.glb`), Donna in maglione (`characters/woman-in-sweater.glb`) |
| Colore racchetta | 6 colori (Blu, Rosso, Giallo, Verde, Nero, Bianco) |

In tutto 6 modelli reali × 6 colori = 36 combinazioni. La voce Sesso passa all'altro sesso e sceglie il primo modello; la voce Personaggio gira solo tra i modelli dello stesso sesso.

## Modelli reali e scheletro

- **Stessa ossatura del gioco**: tutti e 6 i GLB hanno le stesse **24 ossa con gli stessi nomi** (`Hips`, `Spine02`, `Head`, `LeftArm`, ..., `RightHand`) e la stessa posa di riposo a A. Per questo pose procedurali, mocap, battuta, scivolate, tuffi e riavvolgimento funzionano senza cambiare il codice dell'animazione (`human.ts`, `retarget.ts`).
- **Nuovi modelli Grab3D (CC0)**: `man-in-tshirt.glb`, `boxer.glb`, `teen-girl.glb`, `woman-in-sweater.glb`, scaricati dai file rigati di Grab3D (300.000 triangoli, texture 1–4 MB). Ridotti come i modelli già in gioco: **9.000–19.000 triangoli**, texture WebP 432 px, meshopt + quantizzazione, animazioni walk/run rimosse. Peso: 0,20–0,45 MB l'uno (sotto 6 MB per personaggio). Dettagli e fonti in `assets/CREDITS.md`.
- **Uniformi tennis CGTrader**: valutate il 24/12 e non usate. Licenza Royalty Free (non open source), download solo con account, e sono vestiti statici senza scheletro: servirebbe Blender per agganciarli alle 24 ossa. Vedi `assets/CREDITS.md`.
- **Racchetta vera (GLB)**: in campo e nell'anteprima si usa il modello reale `rackets/racket-sf-yanez.glb` (Sketchfab, CC BY 4.0; `?racchetta=<id>` cambia modello). Il colore scelto nel creatore tinge il telaio (`RACKET_TINT` in `src/render/racket.ts`: funziona per `sf-yanez`, `vinish`, `sf-turtlemode`, `sf-olifta`); corde, impugnatura e fodero restano come nel modello. Non c'è più una racchetta disegnata dal codice: `racketFor` in `src/main.ts` usa sempre un GLB reale (se l'id chiesto non esiste, ripiega su `sf-yanez`).
- **Universal Base Characters (Quaternius, CC0)**: valutato e non usato (stile cartoon, solo 2 corpi in mutande, nessun vestito, scheletro Unreal diverso). Vedi `assets/CREDITS.md`.
- **Cosa si può più cambiare**: i modelli Grab3D sono corpi unici con i vestiti già dipinti; non si possono cambiare carnagione, acconciatura o singoli capi senza altri modelli reali. Per questo il creatore ora sceglie tra persone reali complete, non più 11 voci finte.

## Come si usa

- Nel menu TV (senza `?avvio=1`) c'è la voce **Personaggio** tra Qualità e Inizia a giocare. Invio (o OK sul telefono) apre la schermata: le 3 voci a destra, l'anteprima 3D che ruota a sinistra col modello reale e la racchetta colorata, e **Fatto** in fondo.
- Comandi: Su/Giù per scegliere, ← → per cambiare, Invio oppure OK del telefono per confermare (su Fatto salva e chiude), Esc per annullare. Funziona anche il mouse.
- Salvataggio in `localStorage` con la chiave `tp.character`, testo compatto `modello|racchetta` (esempio `1|3` = Uomo in maglietta, racchetta verde). Valori vecchi o rotti vengono ripuliti da `sanitizeCharacter` e tornano al default (Teenager, racchetta blu).
- Dopo «Fatto» la pagina si ricarica sul menu delle impostazioni (stesse scelte) e il personaggio nuovo è già in campo.

## Impugnatura e mani articolate (A1, 24/12)

- **Mani articolate**: `public/models/characters/hands.glb` (Sketchfab, Rogue Developer, CC BY 4.0; dettagli e modifiche in `assets/CREDITS.md`). `src/render/hands.ts` aggancia la mano destra e la sinistra agli ossi `RightHand`/`LeftHand` dei 6 personaggi, con i poligoni delle vecchie mani nascosti. Ogni mano è lunga 0,19 m (scalata con l'avambraccio del personaggio) e ha le dita già chiuse attorno a un manico di 3,5 cm.
- **Socket e racchetta**: dentro ogni mano c'è un nodo vuoto `gripSocketR`/`gripSocketL` a 8 cm dal tappo del manico; la racchetta GLB si aggancia lì e ruota attorno al manico secondo il bevel (continental 2, eastern 3, semi-western 4, eastern backhand 1). `src/render/grip.ts` tiene le misure (manico 11 cm, raggio 1,75 cm, bevel, giunti delle dita, posa di presa).
- **Impugnature per colpo**: diritto topspin semi-western; diritto piatto eastern; rovescio a una mano eastern backhand; rovescio a due mani con la destra continental e la sinistra 4,5 cm più in alto; servizio, schiacciata, volée e slice continental. Il cambio avviene durante la preparazione del colpo. In attesa la mano destra tiene il manico e la sinistra sta sulla gola (nel rovescio a due mani, fuori dal colpo, sta sul manico).
- **Mira al contatto**: `aim()` in `src/render/aim.ts`, chiamata da `src/render/retarget.ts` (IK a due ossa nello spazio del modello), porta il centro del piatto sul punto di contatto della palla e la mano sinistra sul manico. Controlli in browser: errore 2–6 mm su diritto, rovesci, volée e servizio. Sopra i 2,05 m (schiacciata in alto) o molto in basso e largo il braccio non arriva: la racchetta punta alla palla ma resta 5–20 cm corta, perché non c'è ancora IK delle gambe, e il busto si piega solo nel rovescio a due mani (vedi A3).
- **Anteprima**: `grip-preview.html` (`src/render/gripPreview.ts`) mostra il giocatore vero fermo al contatto con camera vicina: `?shot=forehand|backhand1|backhand2|serve|smash|volleyFh|volleyBh&cam=front|side|sideL|back|close&co=x,y,z&cl=x,y,z&fov=26&dist=3.5&off=0&hud=0`. Immagini di confronto con foto vere: `docs/screenshots/A1-*.png`.
- **Prove**: `tests/grip.test.ts` (5 test: geometria del manico e del socket, bevel e rotazione racchetta, dita attorno al manico senza attraversarlo, manico lontano da polso e avambraccio, centro del piatto entro 1 cm dal bersaglio su tutti i colpi); `npm test` 202/202; anteprima del personaggio nel browser con le 4 anteprime (Teenager, Uomo in maglietta, Pugile, colore Rosso) senza errori; in partita il giocatore tiene la racchetta in pronto.

## Dita articolate e presa più fine (A2, 25/12)

- **Manico a 8 facce**: `src/render/grip.ts` — manico ottagonale (apotema 1,62 cm, ~10,7 cm di giro) come quello della racchetta vera (`racket-sf-yanez.glb`: 17,5 × 12,5 mm sul manico). L'asse attraversa il palmo lungo la linea delle nocche (spostamento `HANDLE.R.h` = (0,94; 0,30; 0,16)), non più lungo le dita: le dita possono chiudersi attorno al manico. Tappo 4 cm sotto il punto di presa (`GRIP_LENGTH`), manico fino a 14 cm sopra la presa (`HANDLE_T0/T1`), centro del piatto a 45,5 cm dalla presa (`RACKET_REACH`). Nuova `handleClearance()`: distanza con segno dal manico a 8 facce (negativa = dentro), con le due facce di testa.
- **Posa delle dita**: `GRIP_POSE` ricalcolata da `tools/hands/build_hands.py` sui vertici veri della pelle di `hands.glb` (non più su capsule): destra risolta, sinistra specchiata. Anulare e mignolo chiudono di più, l'indice sta 2,7 cm avanti al medio ("grilletto"), il pollice si oppone a medio, anulare e mignolo. Ogni giunto sta almeno 6 mm fuori dal manico; sulla pelle: ogni dito tocca il manico, la pelle affonda al massimo ~5 mm (schiacciata dalla presa), il polso resta libero (≥ 4 mm).
- **Socket nel palmo**: il `gripSocketR/L` è figlio dell'osso del palmo ma il suo punto di presa è nel frame del polso: prima si sommava lo spostamento dell'osso (7,1 cm) e la racchetta finiva 7 cm fuori dalle dita; ora la racchetta nasce dove stringono le dita. Per il taglio del polso la mano entra 3 cm nell'avambraccio (`HAND_TUCK` in `hands.ts`), così il polsino del template non resta staccato.
- **Mira e polso**: in `aim()` (`src/render/aim.ts`) la mano destra resta rigida rispetto all'avambraccio (presa a martello) e ruota attorno al manico solo per tenere il polso nel suo piano naturale (asse +Y delle dita in linea con l'avambraccio); il polso si sposta finché il centro del piatto cade sul bersaglio. Rovescio a due mani: la sinistra stringe 4,5 cm sopra la destra, stesso asse del manico, nocca dell'indice sul bevel 6 (opposta a quella destra sul bevel 2), gomito dalla parte del polso; se la palla è alta la clavicola sinistra si protrae fino a ~34° per far arrivare la mano (dalla A3, se non basta, si piega anche il busto).
- **Altezze**: nel rig di `player.glb` il centro del piatto cade sul bersaglio (errore < 1 mm) su diritto, rovescio a una mano, volée e schiacciata fino a 1,8 m di altezza. Sopra (2,1 m) e molto in basso/largo il braccio non arriva: la racchetta punta alla palla ma resta 8–15 cm corta. **Limite noto (risolto in A3)**: nel rovescio a due mani, per palle sopra ~1,0–1,1 m, la mano sinistra non arrivava al manico (restava 3 cm fuori a 1,2 m, ~10 cm a 1,4 m) perché la posa di contatto del mocap è raccolta in basso: il piatto restava sulla palla, la mano sinistra si avvicinava il più possibile. Vedi la sezione A3.
- **Prove**: `tests/grip.test.ts` ora 6 test (manico a 8 facce e tappo 4 cm; bevel; posa delle dita e specchio sinistro; pelle di `hands.glb` con skinning CPU: ogni dito tocca il manico, tolleranza 6 mm di affondo, polso libero; mira col rig di `player.glb` con la mappatura vera mano-modello, bevel 6 e palmo sinistro sul manico fino a 1,0 m); `npm test` 203/203. Immagini di confronto con foto vere: `docs/screenshots/A2-*.png`.
- **Non fatto**: il "giocatore realistico" dell'MD (MPFB2/Rocketbox) non è in questa tappa: Blender non è installato, gli avatar Sports di Rocketbox non hanno un kit tennis e il tetto di peso dei GLB ha 278 KB liberi. Restano anche il colore della pelle delle mani un po' più scuro delle braccia e le dita rigide (nessuna apertura graduale).

## Palle alte nel rovescio a due mani (A3, 25/12)

- **Causa**: la posa di contatto del mocap è raccolta e bassa (spalla sinistra a ~1,2 m). Con la sola protrazione della clavicola, da ~1,1 m in su il braccio sinistro non arriva più al manico: 3 cm fuori a 1,2 m, ~10 cm a 1,4 m. Lo stesso vuoto si vedeva nella salita della mira (w da 0 a 1, ±0,1 s attorno al contatto) anche nel percorso vero del gioco.
- **Mira in `src/render/aim.ts`**: il risolutore della mira esce da `retarget.ts` in `createAimer()` (stesso comportamento per i colpi a una mano). Nel rovescio a due mani, nel ciclo della mano sinistra: prima la clavicola si protrae (fino a 0,6 rad ≈ 34°); se il palmo sinistro non arriva ancora, il busto si piega verso la palla (`Spine02`, `Spine01`, `Spine` a 1/3, 2/3, 1 del giro, fino a 0,6 rad ≈ 34°, a piccoli passi di circa 5 cm); collo, testa, spalle e braccia seguono, poi la destra si ri-mira sul bersaglio. La posa del mocap non cambia: sul rig di prova il busto si piega di ~3° in più a 1,1 m fino a ~18° a 1,8 m (lato −0,42 m).
- **Risultato sul rig vero (`player.glb` + `hands.glb`, percorso del gioco)**: preparazione, salita della mira e contatto con palle da 0,9 a 1,8 m di altezza e da −0,1 a −0,55 m di lato: palmo sinistro sul manico entro **0,45 cm** (0,50 cm a 1,8 m, 0,93 cm nell'angolo 1,8 m / −0,55 m), centro del piatto sul bersaglio al contatto entro **0,35 cm** (1,84 cm nell'angolo 1,8 m / −0,55 m). Prima: fino a 10 cm di vuoto sulla sinistra nella salita della mira. Il piatto resta sul bersaglio anche durante la piegata del busto, perché la destra si ri-mira dopo ogni passo.
- **Prove**: `tests/grip.test.ts` (mira a contatto: rovescio a due mani verificato fino a 1,8 m, palmo sinistro entro 1,2 cm; prima oltre 1,0 m la soglia era 11 cm); nuovo test in `tests/mocapBackhand.test.ts`: driver + retargeter + `player.glb` con `attachHands`, 12 casi da 0,9 a 1,8 m, preparazione (palla in arrivo), colpo intero a passi di 1/240 s, palmo sinistro entro 1,2 cm e piatto sul bersaglio al contatto. `npm test` 204/204; `npm run build` ok.
- **Prova nel browser** (Chromium, 1280×720, dev server): `grip-preview.html?shot=backhand2` a 1,0, 1,4, 1,7 e 1,8 m (viste `close` e `front`, anche a 0,05 s prima del contatto e a 1,8 m con lato −0,1): mani entrambe sul manico, nessun errore in console; `index.html?avvio=1` carica il campo senza errori.
- **Non fatto**: all'apertura della finestra di mira (w≈0) la mano destra ruota attorno al manico e il gomito sinistro fa un salto in un solo passo di 1/240 s (fino a ~150–170° e ~20–40 cm secondo l'altezza). C'era già in A2 e non dipende da questo lavoro. Da sistemare con una mira che entri gradualmente e un controllo della posizione del gomito lungo il movimento.

## File

- `src/character/character.ts`: elenco modelli reali, colori racchetta, voci, ciclo, codifica/decodifica, salvataggio.
- `src/render/grip.ts`, `src/render/hands.ts`: mani articolate, manico a 8 facce, socket, bevel, impugnature, posa delle dita.
- `src/render/aim.ts`: IK di mira (piatto sulla palla, polso naturale, due mani con bevel 6, clavicola e busto per le palle alte).
- `src/render/retarget.ts`: retarget del mocap sul rig; chiama la mira di `aim.ts`.
- `src/render/racket.ts`: elenco delle racchette reali, caricamento del GLB e ricolorazione del telaio (`loadRacket(url, colore)`).
- `src/render/avatarPreview.ts`: anteprima 3D che ruota; carica il GLB reale scelto (in cache) e gli mette in mano la stessa racchetta GLB del gioco, col telaio del colore scelto.
- `src/ui/creatorView.ts`: schermata TV del creatore.
- `src/main.ts`, `src/ui/menu.ts`, `src/render/human.ts`, `src/render/player.ts`, `src/style.css`: voce di menu, apertura creatore, tasti, caricamento del modello scelto, ricarica.
- `public/models/characters/{man-in-tshirt,boxer,teen-girl,woman-in-sweater}.glb`: nuovi modelli reali.
- `public/models/characters/hands.glb`, `tools/hands/build_hands.py`: mani articolate e script che le ricava.
- `grip-preview.html`, `src/render/gripPreview.ts`: pagina di anteprima dell'impugnatura.
- Tolto il manichino procedurale (`src/render/avatar.ts` rimosso).

## Prove fatte (24/12)

- `tests/f10.test.ts`, 2 test:
  - dati: 6 modelli con file esistenti in `public/models`, almeno 3 per sesso, id e file unici; 3 voci (Sesso, Personaggio, Colore racchetta); Sesso cambia sesso, Personaggio gira solo tra i modelli dello stesso sesso e torna al punto di partenza, Colore gira su 6 e torna; codifica/decodifica (`1|3`), testi rotti rifiutati, salvataggio vecchio del manichino ripulito al default; 36 combinazioni.
  - modelli: ogni GLB della lista ha 1 scheletro con le stesse 24 ossa di `player.glb`, 1 mesh, 1 materiale, 0 animazioni, 8.000–60.000 triangoli, texture WebP, meno di 6 MB.
- `tests/menu.test.ts`: la voce «Personaggio» apre il creatore.
- `tests/racket.test.ts` (1 test): la racchetta del giocatore è un GLB reale esistente, ha un materiale del telaio da tingere (`02_-_Default` per `sf-yanez`) e ogni voce di `RACKET_TINT` indica un materiale che esiste davvero nel file.
- `npm run typecheck` pulito, `npm test` 197/197, `npm run build` ok.
- **Prova nel browser** (Chromium, 1280×720, dev server):
  1. Menu → Personaggio: schermata con Sesso, Personaggio, Colore racchetta, Fatto; anteprima del Teenager reale con racchetta blu.
  2. Ciclo donne: Atleta → Ragazza in felpa → **Donna in maglione** (etichette e anteprima aggiornate, nessun errore in console); ciclo uomini con Pugile e Uomo in maglietta.
  3. Scelto Uomo in maglietta + racchetta verde, «Fatto» → `localStorage['tp.character'] = '1|3'`, pagina ricaricata sul menu, «Inizia a giocare» → in campo c'è l'uomo reale con la racchetta verde.
  4. In partita (terra, vista vicina): posa di battuta con braccio alzato e racchetta in mano; con il telefono collegato (stesso link in un iframe invisibile per l'autopilota) e una palla lontana, scivolata a 4,64 m/s vista di schiena: il modello reale segue la posa d'affondo, con polvere e segno sul campo; nessuna deformazione anomala vista.
  5. Dopo la compressione finale (24/12, modelli a 9.000–18.500 triangoli e texture 432 px): aperta di nuovo la schermata Personaggio, ciclate le voci fino a Donna in maglione; in campo, posa di battuta con **Donna in maglione** (profilo `5|3`) e **Pugile** (profilo `2|3`): modelli interi, racchetta colorata in mano, nessun ritaglio o macchia sulla texture; console senza errori (solo i messaggi di Vite).
  6. Racchetta vera: in campo con Uomo in maglietta e racchetta Rossa (profilo `1|1`) si vede la racchetta GLB reale (corde, impugnatura nera, telaio rosso) e il materiale del telaio `02_-_Default` vale `d43b32`; in anteprima la stessa racchetta diventa rossa e, cambiando colore in Verde, verde. Console senza errori di gioco.
- **Non provato**: un telefono e una TV veri (OK del pad Menu TV nella schermata Personaggio, stessa strada della tastiera); tutti e 6 i modelli in tutte le pose (in campo provati Uomo in maglietta in battuta e scivolata, Donna in maglione e Pugile in battuta; Teenager, Atleta e Ragazza in felpa visti in anteprima prima della compressione finale).
