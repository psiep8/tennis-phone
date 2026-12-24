# Tappa 4: stadi, suoni e livelli di qualità

## Livelli di qualità

| Livello | Risoluzione max | Ombre | Pubblico | Altri dettagli |
| --- | --- | --- | --- | --- |
| `bassa` | 720p (altezza max 720 righe) | nessuna ombra vera: macchie morbide sotto giocatori e palla | 3.400 cartoncini colorati (un solo oggetto istanziato); nessuna persona 3D | niente ciuffi d'erba, niente segni sulla terra, niente bagliore |
| `media` | 1080p (altezza max 1080) | mappa ombre 1024 | 6.000 cartoncini; 40 spettatori veri (animati o foto); prime 3 file con persone 3D leggere (circa 220–370 per stadio) | ciuffi d'erba, niente segni sulla terra, niente bagliore |
| `alta` | 1440p (altezza max 1440) | mappa ombre 2048 | 7.600 cartoncini; tutti i 72 spettatori veri; stesse persone 3D leggere nelle prime 3 file | ciuffi d'erba, segni sulla terra, bagliore leggero (bloom), rifinitura AAA: occlusione ambientale di contatto, antialiasing temporale, motion blur leggero della telecamera |

- La risoluzione tiene conto anche dello schermo: non supera mai 1,5 volte la dimensione normale del dispositivo e l'altezza del livello (`src/config.ts`, `QUALITY`; funzione `pixelRatioFor` in `src/render/quality.ts`).
- **Scelta automatica**: all'avvio, dopo 20 fotogrammi di rodaggio, il gioco misura 120 fotogrammi (circa 2 secondi a 60 fps). Se il frame rate è 55 fps o più sceglie `alta`, da 36 a 54 `media`, sotto 36 `bassa`. Alla fine della misura il pulsante in basso dice «Qualità: auto (livello)».
- **Cambio a mano**: pulsante «Qualità: …» in basso a sinistra (sotto le viste) oppure tasto **Q** (non funziona mentre si scrive in un campo di testo). Il giro è bassa → media → alta → bassa. Dopo una scelta a mano la misura automatica non cambia più il livello fino al ricaricamento.
- **Indirizzo**: `?qualita=bassa`, `?qualita=media`, `?qualita=alta` partono da quel livello e saltano la misura (esempio: `http://127.0.0.1:5173/?qualita=bassa`).
- Un solo cambio vale per tutto: risoluzione, ombre (acceso/spento e dimensione), pubblico (cartoncini o persone vere), ciuffi d'erba, segni sulla terra, bagliore.
- Se il browser non riesce ad avviare WebGL2 compare un messaggio chiaro al posto della pagina nera: aggiornare il browser o attivare l'accelerazione hardware.

## Suoni

Tutti i suoni sono nostri, sintetizzati con `tools/make-audio.mjs` e `tools/audio-venues.mjs` (nessun file di terzi, CC0), in un unico audio sprite: `public/audio/tennis.ogg` (con riserva `.m4a` e `.wav`), riprodotto con Howler.js (`src/audio/game-audio.ts`, `src/audio/sprite.ts`). I livelli e gli effetti per stadio stanno in `src/audio/mix.ts`.

- Il primo clic o tasto sblocca l'audio (i browser non fanno partire i suoni prima di un gesto). Il telefono suona già un bip corto a ogni colpo.
- **Attenzione**: Howler vuole gli intervalli dello sprite in millisecondi (`[inizio, durata]`); in secondi ogni suono dura meno di un millisecondo e non si sente niente. `tools/make-audio.mjs` li scrive in millisecondi e `tests/audio.test.ts` lo controlla.
- **Corde**: colpo perfetto, buono, debole (3 varianti ciascuno) e slice/chip; il colpo dell'avversario è un po' più piano.
- **Rimbalzo**: 2 varianti per superficie (cemento, terra, erba, indoor), volume in base alla forza dell'impatto.
- **Passi**: uno ogni ~1,55 m di corsa del giocatore, 2 varianti per superficie.
- **Rete**: nastro (let) e corpo della rete (net).
- **Pubblico**: mormorio di sottofondo quasi silenzioso prima del servizio, più pieno negli scambi lunghi, vivace a punto chiuso; applauso a fine punto (più forte con scambi da 6 colpi) e a fine game/set/match. Il volume del pubblico e la grandezza degli applausi cambiano per stadio: il Grande catino è il più rumoroso, il Club del giardino il più educato.
- **Audio per stadio** (colonna Audio dell'MD): ogni stadio ha il proprio giro di ambienza (in loop, senza stacco) al posto del vecchio brusio unico. Terra: brusio caldo con cicale. Erba: brusio leggero con uccellini. Cemento: boato ampio e profondo. Indoor: brusio cupo. Cambiando stadio l'ambienza sfuma nella nuova.
- **Riverbero**: solo nel Palazzetto la sala risponde: un convolutore con coda sintetica (1,5 s, buio) aggiunge il rimbombo a tutti i suoni (45% di effetto; quasi asciutti gli stadi all'aperto).
- **Musica tra i punti**: nel Palazzetto, quando la palla è ferma o la partita è finita, parte una musichetta d'organo inventata (8 secondi, 120 battiti al minuto, quattro battute); sfuma appena inizia il punto successivo.
- Ogni riproduzione varia l'intonazione di ±4% e sceglie una variante a caso, così i suoni non sono mai identici.
- **Esultanza**: a fine punto gli spettatori negli spalti e i cartoncini saltano per circa 1 secondo (più in alto dopo scambi lunghi, game, set e match). Nelle prime 3 file della tribuna bassa i tifosi 3D si alzano in piedi e applaudono per circa 1,5–2,5 secondi (prima uno dopo l'altro), poi si risiedono; la loro testa segue sempre la palla.
- Rigenerare i suoni: `node tools/make-audio.mjs` (riscrive `public/audio/tennis.*` e `src/audio/sprite.ts`; serve `ffmpeg` nel PATH per `.ogg` e `.m4a`).
- `tests/audio.test.ts` controlla anche l'aspetto dei suoni: cicale sulla terra, uccelli sull'erba, banda bassa più forte sul cemento, giro musicale a 120 battiti al minuto e nessun clic sul punto di ricongiungimento del loop.

## Stadi: correzioni

- **Sedie a bordo campo**: tolte le file `rocaChairs` (outdoor, terra, indoor). Il modello ritagliato non era una fila di sedie ma di cunei triangolari, che si vedevano come triangoli neri lungo i lati del campo; il file `public/models/pieces/roca-chairs.glb` è stato rimosso e non è più caricato.
- **Alberi lontani** (terra, erba): via la foto scura e i colori del modello, ora sono sagome chiare sfumate nella foschia.
- **Erba del campo**: ciuffi più fini e corti (circa 2–5 cm), fitti come un prato rasato; fuori dal campo restano più lunghi.

## Consigli per la TV e prove da fare

- Collega il PC alla TV con **HDMI** e metti la TV in modalità **Gioco** (Game Mode): riduce il ritardo fra il tuo colpo e quello che vedi.
- Se il desktop è a 4K, il gioco resta al massimo a 1440p in `alta`, 1080p in `media`, 720p in `bassa`: è normale, serve a tenere i fotogrammi fluidi.
- Se i bordi (punteggio o pulsante qualità) risultano tagliati, imposta la TV su «adatta allo schermo» / «solo scansione».
- **Rifinitura AAA (solo `alta`)**: occlusione ambientale di contatto (piccoli aloni scuri sotto panche, borse, piedi e gradini), antialiasing temporale (bordi più puliti) e motion blur leggero quando la telecamera si muove (viste Vicina/POV, replay). Su `media` e `bassa` restano spenti per tenere fluidi i PC vecchi.
- Prova da fare tu (non verificabile da qui):
  1. Avvio senza `?qualita=`: dopo circa 3 secondi il pulsante deve dire «Qualità: auto (alta|media|bassa)». Poi premi Q e osserva ombre, pubblico, bagliore.
  2. Con `?qualita=bassa` controlla che il gioco resti fluido sul PC più lento e sul televisore.
  3. Da 3 metri dalla TV: leggi tempo, punteggio, nomi e pulsante qualità.
  4. Suoni: primo clic del mouse (o un tasto) → mormorio del pubblico; servizio, scambio, rimbalzi diversi per superficie, applauso a punto chiuso, quasi silenzio prima del servizio. Ascolta le differenze per stadio: cicale sulla terra, uccellini sull'erba, boato ampio al cemento; nel Palazzetto il rimbombo della sala e la musichetta tra i punti.
  5. Dal telefono: bip corto a ogni colpo e ritardo accettabile con la TV in modalità Gioco.
