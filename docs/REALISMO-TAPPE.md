# Realismo — avanzamento delle tappe (25/12/2026)

Diario di lavoro del piano `docs/REALISMO-PIANO.md`. Una tappa alla volta: si fanno le modifiche, si misura prima e dopo, si affiancano schermata e foto vera, `npm test` e `npm run build`, si aggiorna questo file e ci si ferma.

## Decisioni del proprietario (ricevute il 25/12)

1. **Budget GLB**: per stadio, caricato a richiesta. `tests/diet.test.ts` non si tocca adesso: il nuovo budget si applica dalla **Tappa 5**.
2. **Blender**: sì a Blender 4.2+ per MPFB2. Serve dalla **Tappa 5**: non è ancora installato.
3. **N8AO**: sì (CC0). È usato in `src/render/post.ts` dalla Tappa 1.
4. **Modifiche non salvate del Passo 1**: tenere la parte utile, buttare il ricalco del video. Fatto: commit `bf3c6af`.

---

## Tappa 0 — Fondamenta e misura

### Fatto

- **Deposito in ordine** (commit `bf3c6af`): del Passo 1 si tengono cemento (grana e strisce), rete con maglia, palla reale 6,7 cm / grande 12 cm, ombre a contatto sotto i giocatori (`contactShadow.ts`), tabellone fisico (`clubBoard.ts`), la palla GLB e il pannello «Palla» del menu; si buttano le venue e le riprese del «Club Open» ricalcate dal video (`clubOpen.ts`, `venues/club.ts`, `clubOpen/`). Dopo la pulizia: 208 test passati, build pulita.
- **Livello «ultra»** in `src/config.ts` (`QUALITY`), `src/render/quality.ts` (`QUALITY_TIERS`), `src/ui/menu.ts` (voce «Ultra», si può forzare con `?qualita=ultra` o ciclando con il tasto Q), `src/render/crowd.ts` (il pubblico a cartoncini usa il massimo fra tutti i livelli). La scelta automatica non sceglie mai «ultra»: si sceglie a mano.
- **Catena di resa chiara per livello** (`src/config.ts` + `src/render/post.ts`):

| Livello | Risoluzione max | Ombre | Catena di resa |
| --- | --- | --- | --- |
| bassa | 720p | nessuna mappa (solo ombre a contatto) | renderer semplice, niente post-produzione |
| media | 1080p | 1024 | N8AO «Low» a metà risoluzione → `OutputPass` |
| alta | 1440p | 2048 | N8AO «Medium» a metà risoluzione → TAA + motion blur leggero → bloom leggero → `OutputPass` |
| ultra | 2160p | 4096 | N8AO «High» a piena risoluzione → TAA + motion blur leggero → bloom leggero → `OutputPass` |

- **Riferimenti veri** (foto generiche da Wikimedia Commons, licenze libere) in `docs/screenshots/realismo/riferimenti/` e crediti in `assets/CREDITS.md`.

### Misure «prima» della Tappa 1

Metodo: Edge headless (`--headless=new`, ANGLE D3D11, GPU **Qualcomm Adreno X1-45**), finestra **1280×720**, `pixelRatio` 1, `?avvio=1&qualita=alta&vista=lontana&superficie=…`, pannello telefono chiuso, 120 fotogrammi `requestAnimationFrame`, 22 giri di `post.render()` + `gl.finish()` per il costo lato CPU. Stato: commit `bf3c6af` (in un worktree separato, stessa macchina, stesse condizioni).

| Stadio | fps (2 serie) | Costo render CPU, ms (2 serie) | Chiamate | Triangoli | Texture | Programmi | Heap MB | Scaricato MB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Grande catino (`hard`) | 118,1 / 120 | 1,85 / 2,30 | 135 | 451.893 | 131 | 97 | 46–51 | 18,04 |
| Arena antica (`clay`) | 120 / 120 | 2,09 / 2,10 | 130 | 390.187 | 123 | 87 | 57–59 | 22,35 |
| Club del giardino (`grass`) | 120 / 120 | 2,18 / 2,05 | 131 | 391.925 | 128 | 85 | 60–67 | 22,41 |
| Palazzetto (`indoor`) | 118 / 120 | 2,48 / 2,28 | 139 | 403.663 | 128 | 103 | 43–47 | 18,22 |

`public/` pesava circa 27 MB (cieli 1K–2K «pure sky», senza paesaggio). Schermate: `docs/screenshots/realismo/tappa1/prima-*-alta.png`.

**Nota sulle misure**: su questo portatile l'fps in headless è molto variabile. Nella sessione finale pulita il tetto è ~120 Hz (8,33 ms = 120 fps) e sia «prima» sia «dopo» stanno al tetto. In altre sessioni, con altra attività sulla GPU, le stesse pagine sono scese a 37–80 fps in alta, sia prima sia dopo. Per questo le tabelle riportano due serie e il costo CPU per fotogramma, che è più stabile. La finestra di anteprima di Freebuff, se minimizzata, non disegna la pagina (fotogrammi e schermate non funzionano): le misure sono state fatte con Edge headless.

---

## Tappa 1 — Luce e colore

### Cosa è cambiato

- **Cieli HDRI con paesaggio** (`public/sky/`, `src/render/sky.ts`), Poly Haven CC0 (vedi `assets/CREDITS.md`):

| File | HDRI | Risoluzione | Peso | Sole misurato nella foto (elevazione, azimut) | Rotazione cielo | Luce chiave (azimut, elevazione) | Ambiente | Sfondo | Esposizione | Tone mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `dusk.hdr` (Grande catino) | Festival Island Dusk | 1K, 1024×512 | 1,58 MB | nessun sole (bagliore a 6,9°, 42,4°) | +27,4° | Faretti: 50,2°, 59,0°, 2,6 | 0,40 | 0,50 | 0,95 | ACES |
| `sunset.hdr` (Arena antica) | Belfast Sunset | 2K, 2048×1024 | 6,28 MB | 2,6°, 36,8° | +14,8° | Sole: 22,0°, 22,0°, 3,2 | 0,42 | 0,70 | 0,95 | ACES |
| `day.hdr` (Club del giardino) | Kloofendal 43d Clear | 2K, 2048×1024 | 6,14 MB | 42,9°, 36,2° | −23,8° | Sole: 60,0°, 42,9°, 2,6 | 0,45 | 0,55 | 0,90 | ACES |
| `night.hdr` (Palazzetto) | Qwantani Moonrise | 1K, 1024×512 | 1,27 MB | luna a 13,9°, 36,1° (vista oltre il vetro) | 0° | Luce a soffitto: 33,7°, 86,0°, 3,0 | 0,30 | 0,60 | 1,00 | ACES |

  Le posizioni del sole sono state misurate dai pixel più luminosi di ogni `.hdr` con la mappatura equirettangolare di three.js (azimut da +x verso +z; una rotazione del cielo di +r sposta il sole di −r). Per il Club del giardino e l'Arena antica la luce chiave sta sull'azimut del sole della foto. Per l'Arena antica l'elevazione è alzata da 2,6° a 22° perché il sole fotografico è già sull'orizzonte e lascerebbe il campo in ombra. Per il Grande catino (crepuscolo senza sole) la chiave sono i faretti dello stadio, per il Palazzetto la luce a soffitto della sala.
  `dressSky` usa la stessa foto come sfondo visibile (`scene.background`) e come luce d'ambiente (`scene.environment`, filtrata da three.js con PMREM): la rotazione del cielo vale per entrambi.
- **Flusso colori e tone mapping** (`src/render/venue.ts`, `post.ts`, `sky.ts`): la scena è disegnata in HDR lineare; il tone mapping e la conversione sRGB avvengono una sola volta, in `OutputPass` (o nel renderer sul livello bassa). `toneMappingFor` sceglie la curva per stadio. **Confronto Neutral / ACES / AgX** fatto dal vivo sugli stessi fotogrammi e con la stessa luce: ACES vince su tutti e quattro (colori pieni e contrasto sulle ombre; Neutral lava la terra e il Palazzetto, AgX appiattisce erba e spalti). Griglie del confronto conservate solo in fase di taratura (non in deposito); i valori finali sono quelli della tabella.
- **Ombre più morbide e frustum stretto** (`src/render/scene.ts`): camera d'ombra da 48×44 m a **36×28 m** (area del campo e bordo campo), near 10 / far 120 (la luce sta a 60 m lungo la sua direzione), `radius = 2` (kernel PCF in texel), `bias −0,0005`, `normalBias 0,03`. A 2048 px un texel passa da ~2,3 cm a ~1,8 cm; a 4096 px ~0,9 cm.
- **Occlusione con N8AO** (`src/render/post.ts`, `src/render/aaa.ts` `AO_N8 = { radius: 1,5 m, distanceFalloff: 1,0, intensity: 2,0 }`, `src/types/n8ao.d.ts`): `n8ao@2.1.2` (CC0) disegna la scena una volta sola nel suo bersaglio HDR e compone l'occlusione; la profondità di quel disegno alimenta il nostro TAA, quindi **la scena si disegna ancora una volta sola**. `gammaCorrection = false` (se ne occupa `OutputPass`), `screenSpaceRadius = false` (raggio in metri veri), occlusione moltiplicata in nero. Qualità: media «Low» a metà risoluzione, alta «Medium» a metà risoluzione, ultra «High» a piena risoluzione.
  - L'import `postprocessing` del pacchetto (usato solo dalla classe `N8AOPostPass`, che non usiamo) è risolto con l'alias in `vite.config.ts` verso `src/render/postprocessingShim.ts` (una riga che riesporta `Pass` di three): `pmndrs/postprocessing` non dichiara three 0.188.
- **Luce d'ambiente dalla HDRI, senza riempitivi piatti** (`src/render/venue.ts`): via la luce emisferica forte; resta a 0,08 solo come riserva per i fotogrammi prima che la HDRI sia pronta (o se il file manca). Nessuna luce di riempimento.
- **Ombre a contatto sotto la palla** (`src/render/ball.ts`): il disco nero con bordo netto diventa un'ombra morbida con gradiente radiale (0,36 m, centro 0,62 di opacità), si allarga e schiarisce con l'altezza. Le ombre a contatto dei giocatori (`contactShadow.ts`) restano, ora sommate all'occlusione N8AO.
- **Livelli**: `QUALITY` ha i campi `ao: 'off' | 'low' | 'medium' | 'high'` e `taa: boolean` (via il vecchio `aaa`); `main.ts` chiama `post.setTier(tier)`.
- **Test aggiornati**: `tests/quality.test.ts` (4 livelli, catene, `ultra`), `tests/aaa.test.ts` (`ao`/`taa` per livello, `AO_N8`), `tests/menu.test.ts` (`?qualita=ultra` valido, voce «Ultra», ciclo della qualità), `tests/sky.test.ts` (4 HDRI, budget 6,5 MB per file e 16 MB in totale, curve di tone mapping, allineamento chiave–sole della foto, sorgente della chiave per stadio).

### Misure «dopo» (stesse condizioni, stessa macchina)

| Stadio | fps (2 serie) | Costo render CPU, ms (2 serie) | Chiamate | Triangoli | Texture | Programmi | Heap MB | Scaricato MB | Tone mapping / esposizione |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Grande catino (`hard`) | 119 / 120 | 3,85 / 3,25 | 135 | 451.871 | 143 | 100 | 51–69 | 19,11 | ACES / 0,95 |
| Arena antica (`clay`) | 114,3 / 120 | 3,60 / 3,35 | 130 | 390.165 | 135 | 92 | 58–61 | 24,66 | ACES / 0,95 |
| Club del giardino (`grass`) | 119 / 120 | 4,01 / 3,51 | 131 | 391.903 | 140 | 90 | 66–71 | 24,53 | ACES / 0,90 |
| Palazzetto (`indoor`) | 120 / 112,5 | 3,48 / 3,45 | 139 | 403.641 | 140 | 106 | 43–44 | 18,89 | ACES / 1,00 |

- **fps**: in alta tutti e quattro gli stadi stanno fra 112 e 120 fps (tetto ~120 Hz dell'headless) nella sessione pulita: obiettivo 60 fps rispettato. Le due serie «pulite» sono al tetto; in sessioni con altra attività sulla GPU si sono visti cali simili a quelli di «prima» (vedi nota sopra).
- **Costo render CPU**: +1,0–1,6 ms per fotogramma (N8AO, TAA, bloom, `OutputPass` al posto del vecchio passaggio AO + TAA + bloom).
- **Chiamate e triangoli**: invariati (la scena si disegna una volta sola; la geometria è la stessa).
- **Texture**: +12 per stadio (bersagli e profondità di N8AO e `OutputPass`); **programmi**: +3–5 (shader di N8AO e composizione); **scaricato**: +0,6–2,3 MB (le HDRI 2K con paesaggio; `public/` passa da ~27 a ~30 MB, cieli 15,3 MB in tutto).
- **Console**: nessun errore nuovo. Resta il solo `favicon.ico` 404 (c'era già prima). Avviso del compilatore shader D3D all'avvio, dal pacchetto N8AO: `warning X3595: gradient instruction used in a loop` (avviso, non errore; non blocca nulla).
- `npm test`: 209 passati, 0 falliti. `npm run build`: pulito (avviso di dimensione chunk già esistente).

### Confronto con foto vere (gioco a sinistra, foto vera generica a destra)

- `docs/screenshots/realismo/tappa1/confronto-hard.jpg` — Grande catino, sera con faretti, contro un campo in cemento illuminato di notte (Villwock, CC0). Colore e direzione della luce sono coerenti; la scena del gioco è più chiara e uniforme (la sera reale ha il cielo nero e pozze di luce forti sotto i faretti).
- `docs/screenshots/realismo/tappa1/confronto-clay.jpg` — Arena antica al tramonto, ombre lunghe e morbide dei giocatori e della sedia arbitro, contro un campo in terra battuta nella luce della sera (Herzi Pinki, CC BY-SA 3.0). La terra del gioco è un po' più chiara e rosata della foto: si rifinisce con i materiali della Tappa 2.
- `docs/screenshots/realismo/tappa1/confronto-grass.jpg` — Club del giardino a mezzogiorno, sole da destra e ombra morbida del giocatore, contro campi in erba veri (John Phelan, CC BY-SA 3.0). Il prato del gioco è più chiaro e giallastro: colore di base da rivedere in Tappa 2.
- `docs/screenshots/realismo/tappa1/confronto-indoor.jpg` — Palazzetto di sera con luce a soffitto e striscioni illuminati, contro una sala coperta vera con giocatore (Seyhan668, CC BY-SA 4.0). Il gioco è un palazzetto notturno (scelta nostra); la luce artificiale e l'occlusione danno volume a spalti e fondo.

Schermate intere: `docs/screenshots/realismo/tappa1/{prima,dopo}-{hard,clay,grass,indoor}-alta.png` (1280×720). Foto originali ridimensionate a 1280 px: `docs/screenshots/realismo/riferimenti/{hard,clay,grass,indoor}.jpg`.

### File toccati in Tappa 0–1

`src/config.ts`, `src/main.ts`, `src/render/{sky,venue,post,quality,aaa,scene,ball,crowd}.ts`, `src/render/postprocessingShim.ts` (nuovo), `src/types/n8ao.d.ts` (nuovo), `src/ui/menu.ts`, `vite.config.ts`, `package.json`, `package-lock.json`, `public/sky/{day,dusk,sunset}.hdr` (nuovi) e `night.hdr` invariata, `tests/{quality,aaa,menu,sky}.test.ts`, `assets/CREDITS.md`, `docs/REALISMO-TAPPE.md` (nuovo), `docs/screenshots/realismo/**`.

### Come rifare le misure

- Sviluppo: `npm run dev` (porta 5173). URL: `/?avvio=1&qualita=alta&vista=lontana&superficie=hard|clay|grass|indoor` (`qualita=bassa|media|alta|ultra`).
- In pagina: `window.renderer`, `window.scene`, `window.camera`, `window.post` sono esposti per le misure; il pannello telefono si chiude con `document.querySelector('#pair').classList.add('collapsed')`.

---

---

## Tappa 2 — Materiali e campo (A6) (25/12)

### Prima: `npm ci` in un clone pulito

- Aggiunto `.npmrc` con `legacy-peer-deps=true`: `n8ao@2.1.2` dichiara il peer opzionale `postprocessing`, che vuole `three < 0.188`; quel peer non viene mai importato (`vite.config.ts` lo sostituisce con `src/render/postprocessingShim.ts`).
- Prova su un albero pulito di questo commit (`git archive` in una cartella vuota, senza `node_modules`): `npm ci` aggiunge 67 pacchetti in 5 s (0 errori, 0 vulnerabilità), `npm run build` pulito (uscita 0), senza flag aggiuntive.

### A6 — Spazio attorno al campo

- **Recinzione e limiti per stadio** (`src/config.ts`): `COURT.runBack` / `COURT.runSide` = 9,75 / 6,4 (terra), 8,23 / 6,5 (erba), 9,0 / 5,8 (cemento), 8,23 / 4,6 (indoor); `courtWorld(surface)`; `COURT.tarpGap = 1,2 m` (teloni dentro il muro di cinta); `PLAYER.space[surface]` = `xMin` −18 (terra −19), `zLimit` 7,5 (almeno 0,8 m dal telone: il telone sta a |z| 10,1 / 10,7 / 10,8 / 8,85); `spaceOf(surface)`.
- **Catino per pianta** (`src/render/bowlPlan.ts`): `INNERS` = ovale 20,9 × 11,3, ottagono 21,6 × 11,9, rettangolo 20,1 × 12,0, ferro di cavallo 20,1 × 10,05; `innerOf()`, `insideBowl()`; adeguati `bowl.ts`, `club.ts`, `garden.ts`, `nature.ts` e `court.ts` (la texture del campo ha l'altezza dello stadio: stessi pixel al metro su tutti e due gli assi).
- **Movimento automatico** (`src/sim/autoMove.ts`, `ai.ts`, `match.ts`, `rally.ts`): `planStance` (ex `planShortStance`): palle corte come prima; altrimenti resta in casa se l'altezza d'arrivo è fra 0,6 e 1,9 m, sennò arretra a passi di 0,3 m fino al primo appoggio comodo in `[xMin, casa]` (in due giocatori il Posto 2 arretra fino a `-xMin`); previsione estesa a ±22 m; l'IA usa lo `zLimit` del suo stadio, il limite dei suoi bersagli resta ±5,2 m. Nuovo `tests/space.test.ts`: palla profonda bassa → arretra; palla angolata con effetto → oltre la linea del doppio; limiti in tutti e quattro gli stadi.
- **Teloni** (`src/render/tarps.ts`, nuovo): vele con pieghe, grinze e sventagliatura (spostamento dei vertici + normali generate), `sheen` sul tessuto, montanti e binario in acciaio spazzolato con `anisotropy`; seguono `loop(plan, -1,2)` (ovale, ottagono, rettangolo). Nessun telone indoor: lì la linea è virtuale.
- **Disposizione** (`src/render/courtsideLayouts.ts`, `courtsideKit.ts`, `courtside.ts`): tutto ricostruito dalla linea del telone. Dentro la recinzione, entro 1 m dal telone: panchine ai lati della rete (x 2,6 su cemento, 3,4 altrove) a `tz − 0,55`, ombrelloni 1,15 m oltre la panchina, raccattapalle a x −1,0, giudici di linea a x −3,2 e dietro la riga di fondo (14,5, 0), 4 cartelloni perimetrali, borse accanto alle panchine. Dietro il telone: fioriere, palme, monstere, telecamere (cemento 20,1; terra 20,95; erba e indoor 19,45; la seconda telecamera è lo specchio). Sedia arbitro a `tz − 0,8`. `tests/courtside.test.ts` riscritto (8 test): nessun arredo nei corridoi di corsa, ogni arredo dentro il muro di cinta (`insideBowl`), quelli dentro il telone entro 1 m dal telone.
- **Vicina** (`src/render/cameras.ts`): quando il giocatore arretra fino al telone la telecamera si ferma davanti al telone e sale (0,35 m per metro mancante) scostandosi un poco; test dedicato in `tests/cameras.test.ts`.
- **Ombra di contatto per ogni arredo** (`contactShadow.ts`, `addContactShadows`): un solo `InstancedMesh` con lo stesso gradiente radiale, 1 chiamata di disegno in più per l'intero stadio (panchine, ombrelloni, fioriere, palme, monstere, telecamere, raccattapalle, cartelloni, giudici, borse).

### Materiali

- **Base CC0 + nostre maschere (cemento)**: `public/textures/ground/asphalt-{diff,nor,rough}.ktx2` da Poly Haven *Asphalt Floor* (CC0, vedi `assets/CREDITS.md`), 1024 px, ETC1S per colore e ruvidità, UASTC per le normali, mipmap incluse: 1,67 MB in tutto (i JPG 2K di partenza pesano 12,7 MB). Il transcoder è quello incluso in three.js 0.188.0, copiato in `public/basis/` (0,57 MB). `src/render/floorDetail.ts` (nuovo) applica la base con `KTX2Loader` al campo di cemento e indoor: la luminanza della foto moltiplica il campo dipinto (seconda scala di UV, piastrella da 3 m), le normali e la ruvidità sono quelle vere; via la vecchia grana procedurale 128 px (si leggeva come un motivo). Indoor: pavimento `MeshPhysicalMaterial` con clearcoat leggero e riflessi morbidi della sala. Se KTX2 manca, resta il campo dipinto.
- **Mappa di stato legata agli appoggi veri** (`src/render/stateMap.ts`, nuovo; `tests/stateMap.test.ts`, 4 test): texture RGBA 256×128 in metri sul mondo del campo — R passi, G scivolate, B rimbalzi. `main.ts` la stampa dagli appoggi veri (un segno ogni ~0,32 m di corsa, per entrambi i giocatori), a fine scivolata (striscia) e a ogni rimbalzo; il materiale del campo la legge nello shader (albedo e ruvidità). Decadimento lento; caricamento alla scheda grafica al massimo 5 volte al secondo e solo quando ci sono segni nuovi. **Taratura del 25/12 (dopo la seconda verifica a schermo)**: in `floorDetail.ts` tutti i numeri della mappa stanno in un solo blocco `LOOK`, per tipo di segno: raggio (0,30 / 0,18 / 0,21 m), forza (0,55 / 1 / 1), peso nel colore (0,30 / 0,45 / 0,42) e variazione di ruvidità (+0,08 / −0,06 / 0). `STATE_GAIN` (cemento 1, indoor 2) raddoppia i pesi dello shader indoor: il pavimento lucido riflette gran parte della sala, quindi lo stesso scurimento di vernice si vede molto meno; lo shader riceve i pesi già moltiplicati per il guadagno. La ruvidità cambia poco perché l'effetto lucido forte della scivolata annullava lo scurimento indoor; `PAINT_FLOOR` 0,08 evita il nero pieno dove i segni si sovrappongono. `stateMap.ts`: decadimento 0,8 / 1,4 / 1,2 al secondo (un segno pieno sparisce in 3–5 minuti). La texture resta 256×128 (una prova a 512×256 faceva fallire il test della scivolata).
- **Colori meno saturi**: palette di `court.ts` (cemento blu ardesia e contorno terracotta spenta; indoor ardesia e blu-grigio), tinte di `nature.ts` (terra più scura e meno salmone, prato più verde e meno giallo), strisce d'erba e segni sulla terra più tenui.
- **Materiali fisici**: teloni e ombrelloni `sheen`; panchine `clearcoat`; ferro dei cartelloni, montanti dei teloni, pali della rete e nastro `anisotropy` / `sheen`. Le telecamere scansionate restano in metallo normale: il loro GLB non ha tangenti UV valide e con l'anisotropia uscivano pixel NaN che il bloom allargava a un bagliore bianco su mezzo schermo.
- **Rete** (`net.ts`): maglia in `alphaTest` da vicino (corde nitide, scrive la profondità, niente ordinamento), velo trasparente da lontano, con passaggio fra 9 e 14 m dalla rete: da lontano le corde sono più sottili di un pixel e un test binario le farebbe sparire o diventare un muro nero. Texture 512 px, corde 9 px; filtro anisotropo 8 su campo, segnature, KTX2 e rete.

### Misure (stesse condizioni della Tappa 1: Edge headless, 1280×720, alta, Lontana)

| Stadio | Chiamate | Triangoli | Texture | Programmi | Scaricato MB |
| --- | --- | --- | --- | --- | --- |
| Grande catino (`hard`) | 135 → 136 | 451.871 → 465.998 | 143 → 145 | 100 → 110 | 19,11 → 19,89–21,73 |
| Arena antica (`clay`) | 130 → 132 | 390.165 → 409.888 | 135 → 137 | 92 → 100 | 24,66 → 25,08 |
| Club del giardino (`grass`) | 131 → 133 | 391.903 → 401.443 | 140 → 141 | 90 → 100 | 24,53 → 24,95 |
| Palazzetto (`indoor`) | 139 → 143 | 403.641 → 411.022 | 140 → 148 | 106 → 114 | 18,89 → 20,24 |

| Stadio | fps (2 serie) | Costo render CPU, ms (2 serie) | Heap MB |
| --- | --- | --- | --- |
| Grande catino (`hard`) | 120 / 120 | 2,90 / 2,22 | 65–66 |
| Arena antica (`clay`) | 110,8 / 119 | 3,05 / 2,22 | 60–71 |
| Club del giardino (`grass`) | 120 / 112,5 | 3,11 / 3,54 | 61–62 |
| Palazzetto (`indoor`) | 112,5 / 120 | 3,78 / 2,39 | 54–60 |

- **Chiamate**: +1/+4 (teloni, ombre di contatto degli arredi, arredi dietro il telone); **triangoli**: +2–5% (veli con pieghe, arredi, catino ovale più ampio); **texture**: +2–8; **programmi**: +8–10 (materiali fisici e shader del campo); **scaricato**: +0,8–2,6 MB (varia con la cache della sessione; `public/` da ~30 a 31,8 MB: KTX2 1,67 MB + transcoder 0,57 MB).
- **fps e costo CPU**: al tetto dell'headless (~120 Hz) e in linea con la Tappa 1.
- **Colori** (media HSV su un ritaglio centrale del campo in Lontana): cemento saturazione 65,3% → 49,9%, RGB medio (53, 107, 151) → (61, 96, 120); terra 59,9% → 59,7% ma più scura (valore 69,9% → 64,8%, RGB (178, 87, 72) → (165, 82, 67)); erba più verde e meno gialla (RGB (136, 167, 110) → (121, 155, 97), saturazione 34,6% → 37,7%, valore 65,4% → 61,0%); indoor più scuro (valore 46,0% → 41,4%).
- **Console**: nessun errore nuovo. Restano il `favicon.ico` 404 e l'avviso del compilatore D3D dal pacchetto N8AO, già presenti in Tappa 1.
- `npm test`: **218 su 218** (`tests/diet.test.ts` non toccato; nuovi `tests/space.test.ts` e `tests/stateMap.test.ts`; aggiornati `courtside`, `cameras`, `movement`, `venue`, `shots`). `npm run build`: pulito.

### Confronto con foto vere

- `docs/screenshots/realismo/tappa2/confronto-{hard,clay,grass,indoor}.jpg` — vista Lontana a sinistra, foto vera a destra (le stesse foto della Tappa 1).
- `docs/screenshots/realismo/tappa2/confronto-vicina-{hard,clay,grass,indoor}.jpg` — vista Vicina a sinistra, stessa foto a destra.
- Schermate intere 1280×720: `docs/screenshots/realismo/tappa2/{dopo,vicina}-{hard,clay,grass,indoor}-alta.png`; tutte e otto rifatte dopo la revisione del codice (commit `f870a53`) e di nuovo dopo la taratura della mappa di stato (25/12); confronti ricostruiti con esse.

Cosa si vede: **cemento** opaco e pulito, senza la grana a motivo di prima, blu e terracotta spenti, teloni con pieghe e montanti; **terra** più scura e meno rosata, con rastrellature e usura, ma ancora più arancione e "pulita" della foto vera; **erba** più verde e profonda, strisce appena percettibili, ancora più chiara del prato vero; **indoor** ardesia più scura e meno blu, con riflessi morbidi sul pavimento (la foto vera è una sala diurna in terra battuta: il Palazzetto resta notturno per scelta).

### Verifica della mappa di stato (a schermo, 25/12)

- **Come**: partita giocata nel browser in sviluppo (Lontana, alta, 1280×720). Un telefono finto, solo in sviluppo (`window.link.status` risponde «Posto 1 collegato»), fa muovere il giocatore con il movimento automatico vero, scivolate comprese; i colpi passano da `window.swing` (la stessa strada di un colpo del telefono). Dopo lo scambio la partita viene fermata in attesa di servizio (nessun colpo in arrivo), si ferma l'eventuale replay automatico appena partito (`window.cam.stopReplay()`) e si scattano due schermate nella stessa scena: una con la mappa di stato, una con la mappa azzerata (la texture del campo riportata a zero). La differenza fra le due è quello che la mappa fa vedere a schermo. I punti proiettati sotto la barra in basso (comandi e qualità) sono esclusi dai conteggi.
- **Cemento** (23 s di scambio: 7 colpi dell'umano, 5 dell'avversaria, 3 scivolate, 10 rimbalzi, 21 m di corsa laterale + 2 m in avanti): la mappa contiene 611 celle di passi (valore massimo 250), 46 di scivolate (240), 19 di rimbalzi (214). Calo di luminosità fra le due schermate, sui punti della mappa proiettati a schermo (livelli su 255):

| Segno | Punti | Minimo | Mediano | Massimo |
| --- | --- | --- | --- | --- |
| Passi | 24 | 8,5 | 15,7 | 50,5 |
| Scivolate | 5 | 20,2 | 35,4 | 56,0 |
| Rimbalzi | 5 | 9,8 | 13,5 | 16,0 |

  Per zone: campo 10.452 pixel più scuri (media −5,9, massimo −22,0; 4.366 oltre −6); fascia dietro la linea di fondo 8.077 pixel (media −13,2, massimo −56,0; 5.373 oltre −6).
- **Palazzetto** (23 s: 7 colpi, 3 dell'avversaria, 2 scivolate, 9 rimbalzi, 23 m di corsa laterale + 6 m in avanti): 822 celle di passi (250), 14 di scivolate (194), 20 di rimbalzi (238). A schermo:

| Segno | Punti | Minimo | Mediano | Massimo |
| --- | --- | --- | --- | --- |
| Passi | 24 | 10,3 | 15,8 | 47,0 |
| Scivolate | 2 | 8,2 | 14,8 | 14,8 |
| Rimbalzi | 4 | 14,9 | 19,4 | 19,6 |

  Delle 5 celle di scivolate più forti solo 2 cadono su pavimento scoperto: le altre sono vicine alla linea di fondo, in parte sotto la barra in basso. Per zone: campo 11.320 pixel più scuri (media −7,9, massimo −47,0; 5.839 oltre −6); fascia di fondo 7.110 (media −5,3, massimo −15,9; 2.245 oltre −6).
- **File**: `docs/screenshots/realismo/tappa2/mappa-stato-{hard,indoor}.png` (la mappa dopo lo scambio: rosso = passi, verde = scivolate, blu = rimbalzi, colori ×2,2), `docs/screenshots/realismo/tappa2/confronto-stato-{hard,indoor}.jpg` (dall'alto: con la mappa, senza mappa, differenza ×10; cemento: fascia dietro la linea di fondo; indoor: metà lontana con la traccia del giocatore lontano).
- **Cosa si vede davvero**: dopo la taratura i segni si leggono a occhio nella vista Lontana in tutti e due gli stadi: scie scure lungo la corsa (l'anello dell'avversaria e la colonna dietro la linea di fondo del giocatore), strisce di gomma delle scivolate (calo 20–56 livelli sul cemento, 8–15 indoor) e macchie tonde dei rimbalzi (10–16 sul cemento, 15–20 indoor), visibili anche nella schermata intera (1280×720). Prima della taratura i rimbalzi pesavano 0,05 nel colore (1–2% a schermo) e non si distinguevano, le scivolate davano 5–6 livelli indoor e l'effetto lucido le schiariva; la prova indoor dava un calo medio di 3 livelli. Limiti: i rimbalzi restano macchie morbide piccole; i segni vicini alla linea di fondo in parte cadono sotto la barra in basso della vista Lontana; i numeri vengono da un solo scambio simulato per stadio e variano con la durata e con dove cadono i segni.

### File toccati in Tappa 2

`src/config.ts`, `src/main.ts`, `src/sim/{ai,autoMove,match,rally}.ts`, `src/render/{bowl,bowlPlan,club,garden,court,nature,net,cameras,courtside,courtsideKit,courtsideLayouts,contactShadow}.ts`, nuovi `src/render/{tarps,floorDetail,stateMap}.ts`, `public/textures/ground/*.ktx2` (nuovi), `public/basis/*` (nuovi), `.npmrc` (nuovo), `tests/{space,stateMap}.test.ts` (nuovi), `tests/{courtside,cameras,movement,venue,shots}.test.ts`, `docs/REALISMO-PIANO.md` (aggiornamento 25/12 sera), `assets/CREDITS.md`, `docs/REALISMO-TAPPE.md`, `docs/screenshots/realismo/tappa2/**`.

### Non verificato

- La mappa di stato è verificata a schermo con lo scambio simulato descritto sopra (schermate ferme, con e senza mappa, dopo la taratura del 25/12); resta il limite che i numeri vengono da un solo scambio simulato per stadio e non da un incontro intero. Non è stata provata con un telefono vero che gioca.
- Vicina col giocatore addosso al telone: coperta dal test delle telecamere, non da una schermata nel browser.
- KTX2 provato solo in Edge su questa macchina (ANGLE D3D11); senza supporto alle texture compresse resta il campo dipinto.
- Nessuna prova su TV o telefono fisici.

---

## Tappa 3 — Telecamera e regia (25/12)

### Cosa è cambiato

- **Regia TV automatica** (`src/render/director.ts`, nuovo; si usa da sola in partita):
  - `serve` → `bassa` (bassa laterale che aspetta con il battitore); `serveFlight` → `alta` (alta dietro il fondo: serve e volo); `rally` → `spalla` (spalla bassa: tutto lo scambio); `dead` / `over` → resta l'inquadratura (ci pensa il replay automatico).
  - **Nessun taglio dentro lo scambio**: la regia cambia solo fra le fasi, mai quando la palla è in gioco.
  - Il taglio verso la `bassa` prima del servizio aspetta almeno 0,8 s dall'ultimo taglio (`RENDER.tv.minHold`): let e falli brevi non fanno sfarfallio. I tagli del servizio e del ritorno sono immediati.
  - In partita la regia è attiva di serie. Tasto **0** (o **T**), o pulsante **«Regia TV»** nella barra viste, per tornare alla regia TV; tasti **1–4** / **C**, o `?regia=manuale` / `?vista=…`, per le viste fisse di prima. `?tv=alta|bassa|spalla` blocca una inquadratura TV (solo per misure e schermate).
- **Modello di telecamera TV** (`TvCamera` in `src/render/cameras.ts`, costanti in `RENDER.tv` di `src/config.ts`): tre inquadrature da ripresa vera, valide su tutti e quattro gli stadi:
  - `alta` — alta fissa dietro la linea di fondo vicina, sulla linea di centro (x −30, y 8, z 0). Non si sposta mai: segue la palla con una piccola panoramica (0,18 in x, 0,15 in z, 0,05 in y) e allarga il campo visivo da 22,5° a 24° quando la palla è dalla parte vicina. Smorzamento: panoramica 0,45 s, campo visivo 0,6 s.
  - `bassa` — bassa laterale a 1,00 m d'altezza accanto alla rete (x 0,9, z −8,3; davanti al telone in tutti e quattro gli stadi), guarda il battitore (campo visivo 24°, smorzamento 0,3 s).
  - `spalla` — spalla bassa dietro il giocatore vicino (6,2 m dietro, 1,9 m d'altezza, 0,3 m di lato, campo visivo 46°): lo inquadra dalla testa ai piedi per circa un terzo dell'altezza dello schermo. Segue il giocatore con smorzamento 80 ms sulla posizione e 0,22 s sullo sguardo; riusa la regola A6 del telone (si ferma davanti al telone, sale e accorcia lo sguardo).
  - Movimenti smorzati indipendenti dal frame rate (esponenziale con costante di tempo); `cut()` è un taglio netto; `kick()` è il leggero scuotimento all'impatto del colpo (al massimo 0,08°, sparisce in ~0,4 s; più forte per palle veloci, 0,4–1,0 di intensità).
- **TV pulita** (`tvUiHidden` in `src/ui/hud.ts`, classe `body.tv` in `src/style.css`): mentre si gioca (menu chiuso) spariscono barra in basso con viste e suggerimenti, pannello/«Telefono» e orologio del punteggio. Restano tabellone, velocità del colpo e messaggi («Buono»). Tasto **H** (o `?comandi=1`) li mostra e li richiude; con un menu aperto (inizio, pausa, fine) tornano sempre.
- **Interfaccia**: `index.html` ha il pulsante «Regia TV» nella barra viste e il suggerimento aggiornato («0 regia TV · H comandi»). `src/main.ts` collega regia, telecamera, tasto H e scuotimento; in sviluppo `window.cam` espone anche `regia`, `setRegia`, `tv`, `director`.
- **Test**: `tests/cameras.test.ts` +3 (inquadratura `alta` su tutti e 4 gli stadi con la palla agli estremi, `spalla`/`bassa`, smorzamento/cut/scuotimento), `tests/director.test.ts` nuovo (3: fasi, nessun taglio nello scambio, attesa `minHold` e reset), `tests/hud.test.ts` +1 (`tvUiHidden`). `tests/diet.test.ts` non toccato.

### Misure «prima» / «dopo»

Metodo: stesse condizioni della Tappa 2 — Edge headless, 1280×720, alta, `?avvio=1&qualita=alta&superficie=…`; «prima» con il vecchio default (vista Lontana fissa, HUD completo), «dopo» con `&tv=alta` (inquadratura larga dell'intero stadio, la più simile a Lontana; le misure dello scambio sono righe a parte sotto).

| Stadio | fps prima | fps dopo (2 serie) | CPU ms prima | CPU ms dopo (2 serie) | Chiamate | Triangoli prima → dopo | Texture | Programmi | Heap MB dopo | Scaricato MB dopo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Grande catino (`hard`) | 105,4 | 10,0* / 103,4 | 3,2 | 3,1 / 4,4 | 135 | 465.998 → 465.830 | 143 | 110 | 75 / 53,4 | 21,56 |
| Arena antica (`clay`) | 109,3 | 9,9* / 96,9 | 3,4 | 3,2 / 3,3 | 133 | 409.888 → 413.261 | 136 | 100 | 59 / 55,9 | 24,92 |
| Club del giardino (`grass`) | 105,7 | 99,8 / 106,1 | 4,1 | 2,9 / 2,3 | 131 | 401.443 → 400.213 | 140 | 100 | 56,1 / 56,0 | 24,79 |
| Palazzetto (`indoor`) | 103,0 | 109,7 / 100,9 | 3,4 | 3,3 / 2,6 | 141 | 411.022 → 406.742 | 146 | 114 | 57,6 / 52,3 | 21,34 |

\* Prima serie: hard e clay sono scese a ~10 fps per carico della macchina in quel momento (la stessa pagina, rifatta nella seconda serie, sta a 103 e 97 fps). La seconda serie (pulita) sta fra 96,9 e 106,1 fps, in linea con «prima» (103–109). Obiettivo 60 fps rispettato.

- **Chiamate, triangoli, texture, programmi**: la telecamera TV non aggiunge geometria né chiamate. Chiamate e triangoli cambiano solo per quello che l'obiettivo inquadra (`alta` vede più campo e meno spalti laterali: triangoli fra −1,0% e +0,8%); texture e programmi sono quelli della Tappa 2 (differenze di 1–2 dovute alla sessione). Regia TV viva (hard, in attesa di servizio, quindi `bassa`): 111,8 fps, CPU 2,5 ms, 99 chiamate, 421.387 triangoli (la bassa inquadra meno spalti).
- **Console**: nessun errore nuovo. Resta il solo avviso D3D `X3595` del pacchetto N8AO, già presente dalla Tappa 1.
- `npm test`: **225 su 225**. `npm run build`: pulito.

### Inquadrature misurate (sonde a schermo, 1280×720, hard e indoor uguali)

| Inquadratura | Telecamera (x; y; z) | Campo visivo | Giocatore vicino | Giocatore lontano | Campo in figura |
| --- | --- | --- | --- | --- | --- |
| Lontana (prima) | −45; 17; 0 | 16,5° | 15,4% dell'altezza | — | largo 57,5%, alto 63,6%, tutto dentro |
| TV `alta` | −30; 8; 0 | 22,5–24° | 20,9% | 9,9% | largo 74,0%, alto 54,0%, tutto dentro |
| TV `spalla` | −18,55; 1,9; 1,9 (6,2 m dietro) | 46° | **33,6%** (dentro, testa-piedi) | 6,8% | primo piano: il campo non sta tutto |
| TV `bassa` | 0,9; 1,0; −8,3 (accanto alla rete) | 24° | 25,6% (il battitore) | — | guarda il battitore |

### Verifica della regia (bot che gioca da telefono, 25/12)

- **Come**: partita in sviluppo in regia TV automatica (alta, 1280×720), telefono finto solo in sviluppo (`window.link.status` risponde «Posto 1 collegato») per il movimento automatico, colpi da `window.swing`. Il bot serve e risponde da solo, registra a ogni fotogramma inquadratura, fase, altezza del giocatore vicino, salti della telecamera e visibilità di barra/pannello; si ferma a metà di uno scambio (dopo almeno 22 s) per la schermata.

| Stadio | Durata | Colpi umano / avversaria | Scambio in `spalla` (fotogrammi) | Tagli | Tagli dentro lo scambio | Salti di posizione | Altezza giocatore vicino (min – media – max) | Passo massimo telecamera per fotogramma | Barra nascosta |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Grande catino (`hard`) | 22 s | 7 / 8 | 1.072 | 5 (1 bassa→alta, 4 alta→spalla) | **0** | 0 | 32,0% – 33,7% – 35,0% | 0,345 m | 245/245 in gioco, 11/11 in attesa |
| Arena antica (`clay`) | 22 s | 4 / 5 | 412 | 4 (1 + 3) | **0** | 0 | 31,1% – 33,6% – 35,0% | 0,43 m | 88/88, 12/12 |
| Club del giardino (`grass`) | 22 s | 6 / 6 | 214 | 4 (1 + 3) | **0** | 0 | 33,4% – 35,5% – 40,5% | 0,398 m | 50/50, 3/3 |
| Palazzetto (`indoor`) | 42 s (attesa di uno scambio) | 7 / 8 | 322 | 5 (1 + 4) | **0** | 0 | 33,4% – 34,1% – 38,2% | 0,35 m | 80/80, 3/3 |

- Tutti i tagli cadono su `serve → serveFlight` (bassa → alta) o `serveFlight → rally` (alta → spalla); lo scambio resta sempre in `spalla`, con campo visivo fisso a 46°; nessun salto di posizione fra due fotogrammi consecutivi (movimento smorzato: al massimo 0,43 m per fotogramma).
- In attesa di servizio si vede `bassa`, al servizio `alta`, allo scambio `spalla`. Dopo un punto il replay automatico copre il `dead` e alla ripresa la regia torna da sola sulla bassa.
- **Tasto H** (prova a parte, `alta` bloccata su hard): barra, pannello e orologio nascosti → H → mostrati → H → nascosti di nuovo.

### Confronto con foto vere (gioco a sinistra, foto vera generica a destra)

- `docs/screenshots/realismo/tappa3/confronto-tv-alta.jpg` — TV `alta` (Grande catino, momento del servizio) contro una foto alta dagli spalti di un campo durante un match (Madeleine Ball, CC BY-SA 2.0). Entrambe mostrano l'intero campo con i due giocatori e il pubblico dietro; la nostra è più simmetrica (sulla linea di centro, come la regia vera), la foto è presa dagli spalti di angolo.
- `docs/screenshots/realismo/tappa3/confronto-tv-bassa.jpg` — TV `bassa` (1,00 m accanto alla rete, battitore inquadrato, spalti dietro) contro una foto dal basso all'altezza della rete (Jim, CC BY-SA 2.0). Stessa idea di telecamera bassa vicino alla rete; la foto vera è un campo vuoto di notte con grandangolo, la nostra guarda il battitore.
- `docs/screenshots/realismo/tappa3/confronto-tv-spalla.jpg` — TV `spalla` (giocatore vicino di spalle, testa-piedi, un terzo dello schermo, campo e spalti davanti) contro un primo piano a livello campo di un giocatore in azione (IvanAndreevich, CC BY 3.0). La foto vera è di fianco/fronte (non si è trovata una foto libera da dietro): vale come misura di quanto grande sta il giocatore vicino (35–45% dell'altezza).

Schermate intere 1280×720: `docs/screenshots/realismo/tappa3/dopo-{hard,clay,grass,indoor}-tv.png` (regia TV automatica in scambio, HUD pulito) e `tv-{alta,bassa,spalla}-hard.png` (inquadrature bloccate). Foto di riferimento: `docs/screenshots/realismo/riferimenti/tv-{alta,bassa,spalla}.jpg`.

### File toccati in Tappa 3

`src/config.ts`, `src/render/cameras.ts`, `src/render/director.ts` (nuovo), `src/ui/hud.ts`, `src/main.ts`, `src/style.css`, `index.html`, `tests/cameras.test.ts`, `tests/director.test.ts` (nuovo), `tests/hud.test.ts`, `assets/CREDITS.md`, `docs/REALISMO-PIANO.md`, `docs/REALISMO-TAPPE.md`, `docs/screenshots/realismo/tappa3/**`, `docs/screenshots/realismo/riferimenti/tv-{alta,bassa,spalla}.jpg`.

### Non verificato

- **Video di 20 s giudicato da chi gioca**: non ancora fatto (lo deve guardare il proprietario). Prova breve: `npm run dev`, partire, giocare qualche punto in regia TV e guardare i tagli (bassa in attesa, alta al servizio, spalla allo scambio); provare i tasti 0 e H; rifare la stessa cosa con un telefono vero.

### Revisione dopo la prova del proprietario (25/12 notte)

- **Regia TV opzionale** (`src/main.ts`, `index.html`): di serie una sola vista fissa scelta dal giocatore (tasti 1–4 / C; all'avvio Lontana). La regia TV si accende con **0** (o T), il pulsante «Regia TV» (che ora accende e spegne) o `?regia=tv`; `?tv=alta|bassa|spalla` blocca una inquadratura TV. La «TV pulita» (`body.tv`) vale solo in regia TV: con le viste fisse barra e suggerimenti restano visibili come prima. Suggerimento: via «H comandi».
- **Rete riportata a quella di prima della Tappa 2** (`src/render/net.ts` = commit `b4696c2`): griglia di corde spesse, nastro, pali; griglia, nastro e pali si flettono con la pallina. `netView.setDistance` e il velo trasparente sono stati tolti; commento di `court.ts` aggiornato.
- **Verifiche**: `npm test` 225/225, `npm run build` pulito. Nell'anteprima (porta 5180): regia `manuale`, vista Lontana attiva, pulsante «Regia TV» spento, barra visibile.
- **Non verificato**: la flessione della rete a schermo durante un impatto (ripresa dal codice di prima, `netMotion.ts` non toccato); nessuna prova con telefono vero.
- Il piano per il salto di livello chiesto dal proprietario (persone e ambiente come nel video) è in `docs/REALISMO-VIDEO.md`.
- Nessuna prova con telefono o TV fisici: i bot usano un telefono finto e colpi da `window.swing`.
- L'altezza del giocatore è misurata sulla sagoma (testa a 1,80 m, piedi a 0 m), non sul modello animato.
- In `bassa` il giocatore lontano resta fuori dal campo: è voluto (guarda il battitore), ma va sentito giocando se il taglio al servizio va bene.
- Le posizioni delle telecamere sono state fissate su un riferimento geometrico e sulle foto, non misurate su una ripresa TV vera.

---

## Tappa 4 — Immagine: il Circolo dei Pini (DOCUMENTO-REALTA § 1, § 2.1, § 9) (26/12)

La terra non è più l'«Arena antica» da stadio: è un circolo in terra rossa come quelli veri. Una tappa, un confronto a occhio: qui sotto cosa è cambiato, le schermate e i limiti.

### Cosa è cambiato

- **Superficie** (`public/models/nature/ground-clay.glb`, `src/render/nature.ts`, `tools/build_ground.py` nuovo): Poly Haven **Red Sand** di Rohit Seervi (CC0, https://polyhaven.com/a/red_sand), sabbia rossa fine con impronte e tracce; JPG 2K → WebP (2048 / 1024 / 1024) in un GLB da **0,44 MB** (prima 1,03 MB, Red Dirt Mud 01), compresso con `npx gltfpack -cc -kn`. Piastrella ogni **2,4 m** (prima 1,5 m), tinte nuove: campo (1,55 / 0,92 / 0,86), bordo (1,25 / 0,78 / 0,74), esterno (0,72 / 0,46 / 0,44).
- **Pianta nuova `club`** (`src/render/bowlPlan.ts`, `venues/types.ts`): rettangolo di 4 lati dritti, senza tribune. Stesso spazio attorno al campo di prima (`INNERS.club = INNERS.octagon = 21,6 × 11,9`), quindi campo, teloni, movimento giocatori e telecamere non cambiano. `loop('octagon')` resta nel codice ma nessuno stadio lo usa più.
- **Muretto** (`src/render/bowl.ts`, ramo `plan === 'club'`): muro basso di 1,05 m in intonaco chiaro con copertina in pietra, tutto attorno al campo, con i cartelloni stampati del circolo («CIRCOLO DEI PINI», «TERRA ROSSA», «FAIR PLAY», «TENNIS CLUB»). Nessuna tribuna, nessuna seggiola.
- **Spettatori a bordo campo**: 29 posti in piedi dietro il muretto (9 dietro il fondo lontano, 6 dietro la camera, 7+7 sui lati lunghi). In qualità alta sono 29 persone 3D scannerizzate vere (le stesse `public/models/people/*.glb` degli altri stadi), in bassa i cartoncini. Niente folla da stadio.
- **Pini veri con ombre** (`src/render/pines.ts`, nuovo; `public/models/nature/pine-tree-a.glb` e `pine-tree-b.glb`, 1,17 e 1,20 MB, 19.392 triangoli ciascuno): due pini **CC0** generati con **EZ-Tree** (MIT, Daniel Greenheck — https://github.com/dgreenheck/ez-tree, preset «Pine Large» e «Pine Medium»), esportati dal sito con `tools/ez-export.mjs`, texture PNG 2K diventate WebP 1024 con `tools/glb-webp.py`, geometria compressa con `gltfpack`. 17 pini in tutto: due «eroi» dietro gli angoli del fondo lontano (ombre sui angoli del campo), tre dietro la casetta, cinque per lato lungo, due agli angoli vicini. Un `InstancedMesh` per parte (tronchi e cartoncini di foglie), `castShadow` acceso: le chiome fanno ombra vera sulla terra, con il bordo delle foglie ritagliato dall'`alphaTest`. Dalla revisione del 26/12 qui sotto l'ombra è accesa solo ai 6 pini vicini al campo.
- **Casetta coi coppi** (`src/render/tilehouse.ts`, nuovo): padiglione basso in intonaco crema (6,4 × 11 m, gronda 4,15 m, colmo 6,9 m) dietro il fondo lontano, tetto a due falde in **coppi** (texture dipinta a file di tegole con luce e ombra, 256 px, ripetuta ogni 0,9 m), timpani, comignolo, persiane verdi, porta, veranda sul lato campo con pilastri, trave e pensilina inclinata di coppi.
- **Teloni verdi**: `TARPS.clay` ora è il verde circolo (0x1e4631, sheen 0x9fc0a2, pali 0x3b463d).
- **Luce del pomeriggio** (`public/sky/afternoon.hdr`, `src/render/sky.ts`): Poly Haven **Qwantani Late Afternoon** (2K, 6,04 MB, CC0) al posto di Belfast Sunset; sole misurato nella foto a azimut 36,1°, elevazione 19,25°; cielo ruotato di −18,9° (sole a 55°), luce chiave a 55° / 33° con colore caldo 0xffe0b4, intensità 3,3, esposizione 0,92. Nebbia 0xe6c9a2. `SkySpec.shadow` nuovo: per la terra la telecamera d'ombra passa da 36 × 28 m a **40 × 62 m** (`halfW 20, halfH 31`), così entrano le chiome dei pini oltre il muretto; negli altri stadi resta quella di prima (`src/render/venue.ts`).
- **Sfondo terra** (`src/render/backdrop.ts`): via le montagne a punta e il villaggio; restano colline basse lontane e due filari di alberi verdi dietro i pini (colori del pomeriggio).
- **Arredi da circolo**: panche di legno (via la panca di pietra dell'Arena antica), seggiola arbitro verde con tinta calda 0xffe9d2, ombrelloni color crema.
- **Ogni stadio resta unico** (`tests/venue.test.ts`, nuovo test): nomi, piante, insiemi di elementi caratteristici, muri, forma delle tribune, kit da campo, colori del pubblico e orbite del replay sono tutti diversi fra i quattro stadi; terra ed erba non condividono nessun elemento caratteristico.

### Verifiche

- **Schermate** (1280×720, qualità alta, Edge headless con `tools/shot.mjs`, nessun errore di pagina; giocatori Grab3D di serie, come da commit `d60e8a4`): `docs/screenshots/realismo/tappa4/dopo-clay-tv-alta.png` (regia TV alta), `dopo-clay-lontana.png`, `dopo-clay-vicina.png`; prima: `prima-clay-lontana.png`.
- **Confronto con foto vere** (gioco a sinistra, foto vera a destra, 960 × 540 ciascuna): `confronto-pines-club.jpg` (vista Vicina contro la foto del circolo di Kolbnitz, Kmarka, CC BY-SA 3.0) e `confronto-pines-ombre.jpg` (regia TV alta contro i campi in terra del Franjo Punčec Tennis Club di Čakovec, Silverije, CC BY-SA 4.0 — ombre di conifere sulla terra e teloni verdi). Foto intere in `docs/screenshots/realismo/riferimenti/pines-club.jpg` e `pines-shadows.jpg`.
- **Cosa si vede davvero**: il campo è circondato da un muretto chiaro con i cartelloni del circolo, teloni verdi, una casetta bassa coi coppi e pini veri; le ombre delle chiome cadono sulla terra e sugli angoli del campo; dietro il muretto ci sono poche persone vere in piedi, non una tribuna. La terra è sabbia rossa fine, meno ripetitiva di prima.
- **Cosa sembra ancora finto rispetto alla foto vera**: la terra del gioco è più rosata e uniforme (la foto vera è rosso-arancio, con chiazze e scuffiate più marcate); l'usura dietro la riga di fondo ora c'è ma è dipinta e identica a ogni partita; i pini EZ-Tree sono conifere a punta, non pini marittimi a ombrello; la casetta ha una facciata sola e piatta (la vera ha veranda, finestre grandi, tettoia); il pubblico a bordo campo è fermo e uguale a quello degli altri stadi.
- `tests/diet.test.ts` passa (i due pini aggiungono 2,37 MB di GLB; il terreno terra scende di 0,56 MB; il cielo scende di 0,52 MB: `afternoon.hdr` 5,76 MB al posto di `sunset.hdr` 6,28 MB).
- `npm test`: **229 su 229** (nuovi `tests/pines.test.ts`, test unicità stadi in `tests/venue.test.ts`; aggiornati `venue`, `courtside`, `sky`). `npm run build`: pulito.

### Revisione del 26/12: usura dietro le righe e rastrellature meno dritte

- **Usura dipinta dietro le righe di fondo** (`src/render/court.ts`, ramo `clay` di `drawMarkings`): solo fuori dal campo, fino a ~3,3 m dietro ogni riga di fondo, una fascia di terra consumata con chiazze chiare asciutte e chiazze scure calpestate, scivolate con i due binari delle scarpe (solco scuro, cresta chiara e polvere attorno), tacchetti e impronte con bordo chiaro, più fitti al centro e agli angoli. La linea bianca resta sopra l'usura.
- **Rastrellature** (`drawMarkings`, `clay`): via le 340 strisce rettilinee; ora 24 passate larghe e morbide del tappeto a strascico che curvano piano, 460 tratti sottili di spazzola corti, spezzati, ondulati e di forza diversa, 34 archi di virata. Tutto sopra il piano fotografico di sabbia rossa.
- **Verifica a occhio**: nelle schermate rifatte `dopo-clay-tv-alta.png`, `dopo-clay-lontana.png` e `dopo-clay-vicina.png` si vedono le rastrellature ondulate su tutto il campo e, dietro la riga di fondo vicina, la fascia chiara consumata con le scivolate e le impronte. I confronti `confronto-pines-club.jpg` e `confronto-pines-ombre.jpg` sono stati ricostruiti con le schermate nuove. L'usura è dipinta nella texture: non cambia con la partita.

### Revisione del 26/12: ombra solo ai pini vicini al campo

- **Chi proietta l'ombra** (`src/render/pines.ts`): `Spot` ha un campo `shadow?: boolean`; lo hanno solo **6 pini dei 17**: i due «eroi» dietro gli angoli del fondo lontano `(25.9, 9.8)` e `(26.2, −9.9)` e i quattro del lato lungo `+z`, quello da cui arriva la luce del pomeriggio (chiave ad azimut 55°): `(14.5, 17.6)`, `(6.2, 18.8)`, `(−2.4, 17.2)`, `(−10.6, 18.6)`. Gli altri 11 (lato destro `−z`, dietro la casetta, angoli vicini alla telecamera) hanno `castShadow = false`: la loro ombra cade lontano dal campo o dietro la casa e nella mappa d'ombra raddoppiavano soltanto i triangoli.
- **Gruppi separati**: per ogni tipo di pino e ogni parte (tronchi, foglie) ci sono ora due `InstancedMesh`, `pine-<tipo>-<parte>-cast` (pini vicini, con ombra) e `pine-<tipo>-<parte>-far` (pini lontani, senza ombra): 8 meshes invece di 4. La scena disegna ancora tutti e 17 i pini; la mappa d'ombra ne disegna 6 invece di 17. Larghezza della chioma e tonalità di ogni pino sono le stesse di prima (l'indice di variazione resta quello dentro il proprio tipo).
- **Test** (`tests/pines.test.ts`, nuovo test): 6 pini con ombra (fra 4 e 8), i due «eroi» e i 4 del lato `+z` proiettano, lato destro, pini dietro la casa e angoli vicini no; il codice usa meshes separati per vicini e lontani e `castShadow` segue il gruppo.
- **Verifica a occhio**: schermata TV `alta` della terra (1280×720, qualità alta) rifatta dopo la modifica e confrontata con `docs/screenshots/realismo/tappa4/dopo-clay-tv-alta.png`: le ombre delle chiome sulla terra e dietro la riga di fondo sono le stesse (stesse posizioni e stesse forme). La schermata in deposito non è stata sostituita perché l'immagine non cambia.

### Misure (Tappa 4, 26/12: prima e dopo pini e casetta)

Metodo: stesse condizioni delle Tappe 1–3 — Edge headless (`--headless=new`, ANGLE D3D11, GPU **Qualcomm Adreno X1-45**), finestra 1280×720, `pixelRatio` 1, `?avvio=1&qualita=alta&vista=lontana&superficie=clay`, pannello telefono chiuso, 2 serie da 120 fotogrammi `requestAnimationFrame`, 2 serie da 22 giri di `post.render()` + `gl.finish()`, con il nuovo `tools/measure.mjs`. «Prima» = commit `3b76f69` (base di sabbia rossa, prima di pini, casetta, muretto, spettatori e cielo del pomeriggio) in un worktree separato; «dopo» = codice di questa revisione. Le due pagine sono state misurate alternate (prima, dopo, prima, dopo) per avere la stessa macchina nello stesso momento; chiamate, triangoli, texture, geometrie e programmi vengono da un disegno diretto della scena (`renderer.info`), come nelle tabelle precedenti. Le ultime due righe vengono da una prova alternata a parte, con lo stesso metodo (prima, dopo, prima, dopo; due giri per stato = 4 serie): «prima della revisione ombre» = commit `c42e7de` in un worktree separato, «dopo revisione» = codice con l'ombra solo ai 6 pini vicini.

| Stato | fps (4 serie) | Costo render CPU, ms (4 serie) | Chiamate | Triangoli | Texture | Geometrie | Programmi | Heap MB | Scaricato MB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Prima (`3b76f69`) | 93,0 / 96,2 / 93,9 / 95,4 | 2,40 / 2,72 / 2,69 / 2,82 | 132 | 438.608 | 136 | 98 | 98 | 62–68 | 24,40 |
| Dopo (Circolo dei Pini) | 91,3 / 91,4 / 91,6 / 90,4 | 1,39 / 2,90 / 1,21 / 2,69 | 118 | 938.733 | 125 | 79 | 103 | 54–59 | 26,44 |
| Prima della revisione ombre (`c42e7de`) | 108,3 / 107,0 / 107,4 / 107,6 | 1,07 / 3,31 / 1,07 / 2,10 | 118 | 938.733 | 125 | 79 | 103 | 54,8–56,1 | 26,47 |
| Dopo revisione (ombra a 6 pini vicini) | 117,0 / 117,2 / 116,4 / 117,0 | 1,17 / 2,33 / 1,31 / 2,53 | 122 | 723.021 | 125 | 79 | 103 | 60,6–68,1 | 26,44 |

- **fps**: sempre sopra 60. Nella prova alternata il «dopo» è il 2–4% sotto il «prima» (90,4–91,6 contro 93,0–96,2 fps); in due prove precedenti della stessa mattina, con la macchina più scarica, «prima» stava al tetto dell'headless (120 fps) e «dopo» a 104–105 fps (−12%). L'fps dell'headless resta variabile da sessione a sessione (vedi nota della Tappa 1).
- **Costo render CPU**: uguale dentro il rumore della misura (1,2–2,9 ms contro 2,4–2,8 ms); nessun costo CPU nuovo rilevante.
- **Chiamate di disegno**: 132 → 118 (−14). Via gli spalti, il tetto e gli arredi della vecchia Arena antica; entrano muretto, cartelloni, casetta e 29 spettatori (geometrie unite o istanziate). I pini sono due `InstancedMesh` (tronchi e foglie) per tipo.
- **Triangoli**: 438.608 → 938.733 (+500.125, +114%). Il grosso sono i 17 pini (19.392 triangoli l'uno): `renderer.info` conta anche il disegno nella mappa d'ombra, quindi ogni pino si disegna due volte (scena + ombra). I pini hanno `castShadow` acceso: è il prezzo delle ombre delle chiome sulla terra. Il resto viene da casetta e spettatori, meno la geometria degli spalti tolti. `renderer.info` non dice quanti triangoli il frustum scarta: è il conteggio di un disegno, non una misura di carico GPU.
- **Texture**: 136 → 125 (−11); **geometrie**: 98 → 79 (−19); **programmi**: 98 → 103 (+5: foglie con `alphaTest`, tetto a coppi, intonaco chiaro).
- **Heap**: 61–68 → 54–59 MB (meno geometrie di stadio).
- **Scaricato**: 24,40 → 26,44 MB (+2,04 MB): +1,14 MB `pine-tree-a.glb`, +1,17 MB `pine-tree-b.glb`, `afternoon.hdr` 5,90 MB al posto di `sunset.hdr` 6,14 MB (−0,24 MB), via `mountains.glb` e `village.glb` (−0,03 MB), più i due moduli nuovi `pines.ts` e `tilehouse.ts`.
- **Console**: nessun errore di pagina nelle misure e nelle schermate. Restano il `favicon.ico` 404 e l'avviso D3D `X3595` del pacchetto N8AO, già presenti dalla Tappa 1.
- **Revisione ombre (righe «prima della revisione» e «dopo revisione»)**: l'fps passa da 107,0–108,3 a 116,4–117,2 (+8–9% nella stessa sessione, sempre sopra 60); il costo CPU resta uguale dentro il rumore (1,1–1,3 ms e 2,1–2,5 ms contro 1,1 ms e 2,1–3,3 ms). I **triangoli** scendono da 938.733 a 723.021 (−215.712, −23,0%): il disegno della mappa d'ombra non include più gli 11 pini lontani (11 × 19.392 = 213.312 triangoli) e il resto viene dal taglio del frustum; la scena disegna ancora tutti e 17 i pini. Le **chiamate** salgono da 118 a 122 (+4: 8 `InstancedMesh` invece di 4, vicini e lontani divisi per tipo e parte). **Texture, geometrie, programmi e scaricato** restano invariati (125, 79, 103, 26,44 MB; una prima lettura del «dopo» dava 24,84 MB per la cache di sessione). L'**heap** passa da 54,8–56,1 a 60,6–68,1 MB, dentro l'intervallo delle sessioni della Tappa 4 (54–68 MB): le geometrie sono le stesse, in più ci sono solo le matrici dei 4 gruppi nuovi. Nessun errore di pagina.

### File toccati in Tappa 4

`src/render/venues/{clay,types}.ts`, `src/render/{bowlPlan,bowl,stands,pines,tilehouse,tarps,sky,venue,backdrop,nature,court}.ts`, `public/models/nature/{ground-clay,pine-tree-a,pine-tree-b}.glb`, `public/sky/{afternoon.hdr}`, `tests/{pines,venue,courtside,sky}.test.ts`, `tools/{build_ground.py,glb-webp.py,ez-export.mjs,shot.mjs,measure.mjs}`, `package.json` (gltfpack), `assets/CREDITS.md`, `docs/REALISMO-TAPPE.md`, `docs/screenshots/realismo/tappa4/**`, `docs/screenshots/realismo/riferimenti/pines-*.jpg`.

### Non fatto / prossimi passi

1. Pini marittimi veri a ombrello (Poly Haven *Pine Tree 01* è 950 MB: serve Blender per ridurlo) al posto o accanto alle conifere EZ-Tree.
2. Tappe successive: suoni veri, vento e condizioni, pubblico, altri circoli, versione leggera.

## Cielo e luce dei venue all'aperto (26/12, punto 1)

**Cosa è cambiato** (`src/render/sky.ts`, `public/sky/day.hdr`, `public/sky/dusk.hdr`; `afternoon.hdr` e `night.hdr` invariati). Cieli Poly Haven CC0 (vedi `assets/CREDITS.md`), totale 14,61 MB (6,18 + 5,76 + 1,46 + 1,21), sotto il tetto di 16 MB.

| Venue | Cielo | Cosa si vede | Luce |
| --- | --- | --- | --- |
| Erba (Club del giardino) | `day.hdr` = *Kloofendal 48d Partly Cloudy* (2K, 6,18 MB) al posto di *Kloofendal 43d Clear* | cielo azzurro di mezzogiorno con cumuli bianchi | sole della foto a 35,9° di azimut e 47,9° di altezza; cielo ruotato −23,8° (sole a 59,7°); chiave 0xfff8e6 × 2,6; ambiente 0,46; esposizione 0,92; sfondo 0,58 |
| Hard (Grande catino) | `dusk.hdr` = *The Sky Is On Fire* (1K, 1,46 MB) al posto di *Festival Island Dusk*, più velo arancio-rosso | tramonto arancio-rosso sopra lo skyline, con bagliore dietro il fondo (azimut 15°) | nessun sole nella foto (dopo il tramonto): luce dai faretti 0xf2f7ff × 3,3; ambiente 0,16; esposizione 1,0; sfondo 0,75; nebbia 0xa8523a |
| Terra (Circolo dei Pini) | `afternoon.hdr` = *Qwantani Late Afternoon* (invariato), più velo dorato leggero | pomeriggio caldo, foschia dorata in cielo | sole della foto a 55° di azimut, chiave rialzata a 33° di altezza, 0xffd7a0 × 3,45; ambiente 0,48; esposizione 0,94; sfondo 0,66; nebbia 0xecd0a6 |

**Velo di colore**: il rosso-arancio del hard e la foschia calda della terra vengono da `veilAt` in `src/render/sky.ts` (bagliore centrato su un azimut, più forte all'orizzonte, svanisce in alto e si annulla sotto l'orizzonte). `veiledSky` lo cuoce in una copia del cielo usata **solo come sfondo**; la luce d'ambiente resta la foto originale. Prima versione con una sfera trasparente davanti al cielo: sul hard costava ~10% di fps (97–99 contro 110–112) ed è stata buttata. Tre test nuovi in `tests/sky.test.ts` (allineamento del bagliore, forza dei veli, velo cotto che non tocca terra e luce).

**Colore del campo hard intatto** (la richiesta): il velo non tocca la luce, i faretti restano bianchi e l'ambiente cielo è basso. Ritagli del campo in TV alta (1280×720, RGB 0–255):

| Ritaglio (x, y, w, h) | Prima R/B · luminanza | Dopo R/B · luminanza |
| --- | --- | --- |
| A (300, 400, 180, 80) | 0,543 · 96,7 | 0,545 · 97,1 |
| B (780, 400, 160, 80) | 0,541 · 95,8 | 0,542 · 96,2 |
| C (500, 500, 260, 60) | 0,508 · 88,2 | 0,512 · 88,3 |

**Cielo e campi misurati** (ritagli in POV e Vicina, RGB 0–255):

| Venue e ritaglio | Prima R/B · luminanza | Dopo R/B · luminanza |
| --- | --- | --- |
| Hard POV cielo (400, 8, 520, 60) | 0,857 · 210,8 | 1,532 · 138,8 |
| Erba POV cielo (480, 10, 300, 70) | 0,654 · 119,7 | 0,854 · 162,3 |
| Terra POV cielo (330, 10, 200, 70) | 0,701 · 130,5 | 0,756 · 140,1 |
| Erba Vicina campo (360, 420, 260, 80) | 1,154 · 129,3 | 1,153 · 135,5 |
| Terra TV alta campo (420, 470, 300, 80) | 2,385 · 112,4 | 2,458 · 114,8 |

**Misure** (`tools/measure.mjs`, qualità alta, vista Lontana, 127.0.0.1, 2 misure da 2 serie da 5 s per stato; prima = commit `df878ff`, dopo = Codice finale col velo cotto; Edge headless su questo PC, macchina in carico variabile):

| Venue | Stato | fps (serie) | CPU ms (serie) | Chiamate | Triangoli | Texture | Geometrie | Programmi | Heap MB | Scaricati MB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Terra | prima | 114,2 · 113,9 | 2,22 · 2,00 | 122 | 723 021 | 125 | 79 | 103 | 59,4 | 26,47 |
| Terra | dopo | 113,8 · 114,9 | 1,99 · 2,11 | 122 | 723 021 | 126 | 79 | 103 | 77,6 | 26,46 |
| Erba | prima | 120,1 · 119,9 | 1,97 · 2,09 | 133 | 430 163 | 140 | 95 | 96 | 62,4 | 24,90 |
| Erba | dopo | 116,2 · 120,1 | 3,15 · 3,24 | 133 | 430 163 | 140 | 95 | 96 | 62,2 | 25,21 |
| Hard | prima | 104,5 · 93,4 | 3,09 · 2,92 | 136 | 494 718 | 144 | 93 | 102 | 66,6 | 21,68 |
| Hard | dopo | 98,6 · 98,2 | 3,08 · 3,41 | 136 | 494 718 | 145 | 93 | 102 | 67,0 | 21,61 |

- Nessuna geometria o chiamata in più (chiesta la sfera, il velo è cotto nello sfondo): terra e hard hanno solo +1 texture (la copia del cielo velata, 4 MB in RAM/GPU) e prestazioni in linea col prima, dentro la variabilità della macchina (altre coppie: hard 119–120 prima contro 113–117 dopo a macchina scarica; erba e terra 102–115 in momenti di carico).
- Peso scaricato: erba +0,31 MB (`day.hdr` 6,14 → 6,18 MB), hard −0,07 MB (`dusk.hdr` 1,58 → 1,46 MB), terra invariato. Nessun errore di pagina nelle 12 misure.
- **Schermate** in `docs/screenshots/realismo/cielo/`: `erba-prima|dopo-vicina.png`, `erba-prima|dopo-pov.png`, `terra-prima|dopo-vicina.png`, `terra-prima|dopo-pov.png`, `hard-prima|dopo-pov.png`, `hard-prima|dopo-tv-alta.png`; confronti con le foto del proprietario `confronto-erba.jpg` (erba/01), `confronto-terra.jpg` (terra/01), `confronto-hard.jpg` (hard/03).
- **Limiti**: in TV alta e Lontana gli spalti riempiono il bordo alto, quindi il cielo si vede solo in Vicina, POV e panoramica del replay. Non verificato su telefono vero né con GPU diverse da quella di questo PC; il colore del campo hard è misurato solo in TV alta (in POV la quota di campo è minore).
- File toccati: `src/render/sky.ts`, `public/sky/{day,dusk}.hdr`, `tests/sky.test.ts`, `assets/CREDITS.md`, `docs/REALISMO-ASSET.md`, `docs/REALISMO-TAPPE.md`, `docs/screenshots/realismo/cielo/**`, `docs/screenshots/realismo/riferimenti/proprietario-26-12/{INDICE.md,terra/07-*.jpg,terra/08-*.jpg}`.

## Riferimenti del proprietario e fonti asset (26/12)

- **22 foto di riferimento** fornite dal proprietario (le ultime due della terra il 26/12), divise per tipo di campo in `docs/screenshots/realismo/riferimenti/proprietario-26-12/` (`terra` 8, `erba` 7, `indoor` 3, `hard` 4), con descrizioni e cosa prendere in `INDICE.md`. Sono solo riferimento interno: niente marchi né nomi di tornei copiati; il colore del campo indoor e hard resta quello attuale.
- **Elenco fonti asset** per i quattro venue in `docs/REALISMO-ASSET.md`: per ogni elemento (superfici, vegetazione, spalti, tetti, luci, cielo) l'asset migliore trovato, URL, licenza (CC0 / CC BY 4.0 / MIT), qualità e peso; più le fonti da evitare e le lacune (pini marittimi, cipressi, palme, skyline con cielo rosso). I due cieli nuovi sono Poly Haven CC0, citati in `assets/CREDITS.md`.
- **Ombre dei pini** (26/12): fatta — proiettano l'ombra solo i 6 pini vicini al campo; misure rifatte nella tabella della Tappa 4 qui sopra.
- **Cielo e luce dei venue all'aperto** (26/12): fatto — vedi la sezione qui sopra.

## Prossime tappe

- Tappa 5 (suoni veri), poi vento e condizioni, pubblico, gli altri circoli, la versione leggera (`DOCUMENTO-REALTA.md` § 13).
