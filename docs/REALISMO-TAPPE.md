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

## Prossime tappe

- **Tappa 2 — Materiali e campo**: basi fotografiche CC0 e maschere nostre per cemento, terra, erba (colori di base della terra e del prato da avvicinare alle foto qui sopra), materiali fisici, maglia rete, righe, usura, KTX2, filtro anisotropo.
- **Tappa 3 — Telecamera e regia**, poi Tappa 4 (immagine), Tappa 5 (umani: qui servono il budget GLB per stadio e Blender 4.2+ per MPFB2), Tappa 6, Tappa 7.
