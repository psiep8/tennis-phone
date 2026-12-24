# Baseline grafica e misure (24/12/2026, tappa 0)

Misure reali fatte nel browser dopo le correzioni della tappa 0. Servono come termine di confronto per le tappe successive: non sono un dato universale, valgono per questo computer e questo browser.

## Ambiente

- Commit di partenza: `4f4327d2a421a2eacc4795187a519ddac9e4e570`, più le modifiche della tappa 0 (regola licenze in `AGENTS.md`, avvisi di console, documenti).
- Browser: Chromium incorporato di Freebuff, GPU **Qualcomm Adreno X1-45** (ANGLE, Direct3D 11), schermo a 120 Hz.
- Server: Vite in sviluppo, `http://127.0.0.1:5173`.
- Qualità forzata `?qualita=alta` (e `media` dove indicato), vista **Lontana**, partita ferma al servizio, riquadro QR chiuso.
- FPS: media su 180–200 fotogrammi misurati con `requestAnimationFrame`; `p95` = 95% dei fotogrammi sotto questo tempo; `peggiore` = fotogramma più lento.
- Chiamate e triangoli: scena disegnata senza i passaggi a schermo intero (occlusione, antialiasing, bloom). In alta il contatore di three.js segna solo l'ultimo passaggio, quindi è stato letto con i passaggi spenti e poi riaccesi.

## 1280 × 720, qualità alta

| Superficie | FPS | Media ms | p95 ms | Peggiore ms | Chiamate | Triangoli | Geometrie | Texture |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Terra | 120,0 | 8,33 | 9,7 | 10,4 | 112 | 413.159 | 87 | 109 |
| Erba | 117,3 | 8,53 | 9,6 | — | 113 | 414.897 | 84 | 114 |
| Cemento | 119,4 | 8,38 | 9,8 | 16,6 | 117 | 474.865 | 82 | 115 |
| Indoor | 119,9 | 8,34 | 9,5 | 15,6 | 121 | 426.635 | 86 | 114 |

## 1920 × 1080 (TV), qualità alta

| Superficie | FPS | Media ms | p95 ms | Peggiore ms | Chiamate | Triangoli |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Terra | 92,0 | 10,87 | 13,2 | 14,8 | 112 | 413.159 |
| Erba | 91,1 | 10,98 | 12,4 | 67,4 | 113 | 414.897 |
| Cemento | 83,7 | 11,95 | 13,6 | 70,0 | 117 | 474.865 |
| Indoor | 92,0 | 10,86 | 13,7 | 39,0 | — | — |

- Indoor a 1920 × 1080, qualità **media** (renderer semplice): 102,5 FPS, 9,75 ms di media, p95 12,2 ms, peggiore 18,4 ms, 117 chiamate, 411.932 triangoli.
- I fotogrammi peggiori (39–70 ms) compaiono durante la misura e vanno seguiti nelle tappe successive: possono essere caricamenti o compilazione di materiali.
- Caricamento pagina (cemento, 1280 × 720): evento `load` a 231 ms; 151 risorse richieste, nessuna fallita.

## Controlli fatti

- `npm test`: 156 test, 156 passati.
- `npm run typecheck`: pulito.
- `npm run build`: pulito (avviso già noto: `mocapClips.js` 725 kB > 500 kB).
- Console: dopo le correzioni nessun errore e nessun avviso; nessuna richiesta di rete fallita.
- Schermate guardate il 24/12 a 1280 × 720, qualità alta: Terra, Erba, Cemento, Indoor (vista Lontana), replay erba «Venue dall'alto» e «Dagli spalti».
- **Difetti delle schermate del 22/12**: le bande nere seghettate lungo i lati del campo in terra e la struttura scura nel replay dell'erba **non ci sono più** nel codice attuale.

## Correzioni della tappa 0

- `src/render/pbr.ts`: `side` non passato vuoto a three.js (ora `FrontSide` di serie). Toglie due avvisi in console.
- `src/render/scene.ts`: tipo d'ombra `PCFShadowMap` (three.js 0.188 ha tolto `PCFSoftShadowMap`). Toglie un avviso in console.
- `AGENTS.md`: regola licenze aggiornata (CC0, CC BY, CC BY-SA, o nostro; preferire CC0, poi CC BY; asset realistici e personalizzabili).
- `README.md`: titolo e stato del progetto aggiornati, tolte istruzioni da kit di partenza, esempio nomi senza atleta reale.
- `docs/COLPI.md`: nota che le volée sono animate ma non ancora giocabili in partita.

## Non ancora misurato (da fare nelle prossime tappe)

- Partita in corso (scambi, replay, particelle, segni) e sessione di 10 minuti.
- Qualità bassa e media a vista su tutte le superfici; viste Vicina e POV; primi piani.
- Schermo 4K, TV vera, telefono vero (in questa fase si gioca con PC/TV e tastiera).
- Memoria GPU reale e tempo di compilazione degli shader.
