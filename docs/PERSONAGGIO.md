# Personaggio (F10)

Il giocatore sul PC ora è un personaggio creato da zero: sesso, carnagione, capelli, vestiti, scarpe, copricapo e colore della racchetta. L'avversario resta il modello realistico `opponent.glb`.

## Scelte

| Voce | Valori |
|---|---|
| Sesso | Uomo, Donna |
| Carnagione | 6 toni, dal chiaro allo scuro |
| Capelli | 5 acconciature per sesso (uomo: Corti, Ricci, Ciuffo, Lunghi, Cresta; donna: Raccolti, Coda di cavallo, Lunghi, Ricci, Caschetto) |
| Colore capelli | 6 (Nero, Castano scuro, Castano, Biondo scuro, Biondo, Rosso) |
| Maglia | 6 colori (Blu, Bianca, Rossa, Verde, Gialla, Nera) |
| Pantaloncini o gonna | 2 forme |
| Colore sotto | 6 colori |
| Scarpe | 6 colori |
| Fascia o cappellino | Nessuno, Fascia, Cappellino |
| Colore testa | 6 colori |
| Colore racchetta | 6 colori |

In tutto 16.796.160 combinazioni (2 × 6 × 5 × 6 × 6 × 2 × 6 × 6 × 3 × 6 × 6, circa 16,8 milioni). Ogni combinazione ha lo stesso numero di pezzi e di triangoli: i colori sono tinte (vertex colours, un solo materiale), non modelli diversi.

## Base e scheletro

- **Un solo scheletro per tutti**: si usano i due scheletri realistici CC0 già in gioco (`public/models/player.glb` per l'uomo, `public/models/opponent.glb` per la donna), che hanno le stesse 24 ossa con gli stessi nomi (`Hips`, `Spine`, `Head`, `LeftArm`, ...). Il corpo unico in GLB viene nascosto; al suo posto `src/render/avatar.ts` costruisce parti separate agganciate alle stesse ossa.
- **Niente nuovi file**: nessun modello o texture in più, quindi meno di 6 MB per personaggio (solo geometria in memoria, 28–60 pezzi, tra 1.500 e 20.000 triangoli).
- **Vestiti senza pelle che buca**: ogni capo è un guscio più largo della pelle che copre (manica 0,058 m > braccio 0,042 m; pantaloncini 0,094 m > coscia 0,076 m; calzino 0,055 m > stinco 0,050 m; maglia più larga e profonda del busto). La gonna è un cono svasato sulle anche (raggio al fondo 0,34 m, lungo 0,36 m) e sotto non ci sono i pantaloncini. Cappellino e fascia sono più larghi dei capelli.
- **Anima con tutto**: le parti seguono le ossa, quindi pose procedurali, mocap, battuta, scivolate, tuffi e riavvolgimento funzionano come prima (in `human.ts` cambia solo il modello disegnato).
- **Stile**: low-poly pulito, non fotorrealistico come il modello Grab3D originale. È il compromesso per avere parti separate e vestiti che coprono la pelle senza Blender/MPFB2. La base si può sostituire in seguito tenendo `character.ts` e l'interfaccia `AvatarRig` di `avatar.ts`.
- **Universal Base Characters (CC0): valutato e non usato (24/12)**. Scaricata la versione Standard gratis da itch.io (128 MB): contiene solo 2 corpi interi "Superhero" (uomo e donna) in mutande e 8 acconciature (glTF/FBX), niente Regular/Teen, niente vestiti, scheletro in stile Unreal (`root`, `pelvis`, `upperarm_l`, ...) diverso dalle 24 ossa del gioco. Lo stile è cartoon, non fotografico: non avvicina al realismo dei giocatori Grab3D e non dà abiti da tennis. Per giocatori veri e reali la strada giusta sono i modelli CC0 di Grab3D (come `player.glb` e `opponent.glb`, stesso scheletro) o MPFB2 in Blender. Dettagli in `assets/CREDITS.md`.
- Nei menu il personaggio non è ancora mostrato in anteprima fuori dalla schermata Personaggio.

## Come si usa

- Nel menu TV (senza `?avvio=1`) c'è la voce **Personaggio** tra Qualità e Inizia a giocare. Invio (o OK sul telefono) apre la schermata: 11 voci a destra, anteprima 3D che ruota a sinistra (con la racchetta del colore scelto) e la voce **Fatto** in fondo.
- Comandi: Su/Giù per scegliere la voce, ← → per cambiarla, Invio oppure OK del telefono per confermare (su Fatto salva e chiude), Esc per annullare senza salvare. Anche il mouse funziona (frecce e pulsanti).
- La scelta si salva in `localStorage` con la chiave `tp.character` come testo compatto (esempio: `d|4|1|4|2|g|1|1|c|4|1` = donna, tono 5, coda di cavallo, biondo, maglia rossa, gonna blu, scarpe nere, cappellino giallo, racchetta rossa). Valori rotti o vecchi vengono ripuliti da `sanitizeCharacter`.
- Dopo «Fatto» la pagina si ricarica sul menu delle impostazioni (stesse scelte, senza `?avvio=1`) e il personaggio nuovo è già in campo.

## File

- `src/character/character.ts` (nuovo): dati puri, palette, voci, ciclo, codifica/decodifica, salvataggio.
- `src/render/avatar.ts` (nuovo): costruisce il personaggio sopra un `AvatarRig` (ossa in posa di riposo + aggancio).
- `src/render/avatarPreview.ts` (nuovo): anteprima 3D che ruota, con scheletro sintetico e racchetta colorata.
- `src/ui/creatorView.ts` (nuovo): schermata TV del creatore.
- `src/render/human.ts`: `avatar` opzionale, nasconde il GLB e costruisce il personaggio; `makeRacket` esportata per l'anteprima.
- `src/render/player.ts`, `src/main.ts`, `src/ui/menu.ts`, `src/style.css`: voce di menu, apertura creatore, tasti (anche Esc e pad del telefono), ricarica, stili.

## Prove fatte (24/12)

- `tests/f10.test.ts`, 4 test: palette da 6 colori validi e nomi delle 11 voci; ciclo con ritorno al punto di partenza; 5 acconciature per sesso; codifica/decodifica e pulizia di dati non validi; 60 combinazioni (2 sessi × 5 capelli × 2 sotto × 3 testa, colori a rotazione) costruite senza errori, 28–60 pezzi e 1.500–20.000 triangoli ciascuna; un solo materiale; camicia più larga e profonda del busto; gonna = cono sulle anche senza pantaloncini; fascia = anello, cappellino = cupola + visiera; 5 capelli con forme diverse per sesso; cambiando solo i colori non cambiano pezzi e triangoli.
- `tests/menu.test.ts` aggiornato: la voce «Personaggio» compare nel menu e apre il creatore (`command: 'character'`).
- `npm run typecheck` pulito, `npm test` 198/198, `npm run build` ok.
- **Prova nel browser** (Chromium, 1280×720, dev server, tasti veri `keydown` sulla tastiera):
  1. Menu delle impostazioni con la voce «Personaggio»; frecce fino alla voce e Invio → si apre la schermata con 11 voci + Fatto e l'anteprima 3D dell'uomo (capelli castani, maglia blu, pantaloncini bianchi, racchetta blu) che ruota.
  2. Cambiate le voci: Donna, Tono 5, Coda di cavallo, Biondo, Maglia rossa, Gonna blu, Scarpe nere, Cappellino giallo, Racchetta rossa; l'anteprima si aggiorna a ogni cambio (vista nella schermata).
  3. Invio su «Fatto» → `localStorage['tp.character'] = 'd|4|1|4|2|g|1|1|c|4|1'`, pagina ricaricata su `?superficie=clay&vista=vicina&qualita=media` con il menu impostazioni; «Inizia a giocare» → in campo c'è il personaggio scelto.
  4. In partita (terra, vista vicina): posa di battuta con il braccio alzato e racchetta rossa; con il telefono collegato (stesso link in un iframe invisibile per l'autopilota) e una palla lontana, scivolata sulla terra a 4,64 m/s con gonna, cappellino, polvere e segno sul campo; nessuna pelle fuori dai vestiti nelle due pose viste.
  5. Console senza errori di gioco.
- **Non provato**: un telefono e una TV veri (OK del pad Menu TV nella schermata Personaggio: stessa strada della tastiera, non provata dal vivo); tutte le combinazioni in movimento (test su 60, browser su 2 personaggi); gonna in scivolata laterale spinta (vista solo di schiena); base realistica (modelli Grab3D/MPFB2): non ancora fatta.
