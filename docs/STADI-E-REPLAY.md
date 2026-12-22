# Stadi veri, pubblico, slow motion e replay: piano e strumenti

Documento di ricerca e piano operativo (dicembre 2026). Tutti i link sono stati controllati; le licenze sono quelle dichiarate dalla pagina del modello.

## 1. Stadio e pubblico

### Cosa è già stato scaricato (in `public/models/stadium/`)
| File | Cosa | Licenza | Uso nel piano |
| --- | --- | --- | --- |
| `stand-vinish-standing-terrace.glb` | Gradinata in piedi, 30 m × 5,2 m × 8,5 m, 10,3k triangoli | CC BY 4.0 | Modulo base: 4-6 pezzi dietro i lati del campo |
| `stand-vinish-covered-grandstand.glb` | Tribuna coperta, 62 m × 22,9 m, 3,4k triangoli | CC BY 4.0 | Lato lungo (dietro il fondocampo, vista TV) |
| `stand-vinish-stadium-floodlight-tower.glb` | Torre faro 45,8 m, 8,1k triangoli | CC BY 4.0 | 4 angoli dello stadio |
| `stand-vinish-football-stadium.glb` | Stadio completo 182 × 144 m, 54k triangoli | CC BY 4.0 | Riferimento/donatore di forma per l'anello esterno |
| `stadium-mint.glb` | Arena quadrata con tribune, 18,9k triangoli | CC0 1.0 | Prova rapida di atmosfera |
| `club-3dassets.glb` + singoli | Club completo 145 mesh (campo, rete, panchine, tabellone, club house) | CC0 1.0 | Arredi: panchine, tabellone, fari |
| `bleacher-3dassets.glb`, `bench-3dassets.glb`, `scoreboard-3dassets.glb`, `floodlight-3dassets.glb` | Gradinata, panchina, tabellone (animato), faro | CC0 1.0 | Basso numero di triangoli, ideali per lontananza |
| `stadium-sf-lowpoly.glb` | Stadio tennis low poly completo, 10,5k triangoli | CC BY 4.0 (Sketchfab, AWBMECREATIONS) | Buon punto di partenza per l'involucro |
| `seats-sf-arena.glb` | Modulo di fila di seggiolini, 3,9k triangoli | CC BY 4.0 (Sketchfab, anDDDres) | **In gioco**: ripetuto a istanza in 4 file su 3 lati del campo (`src/render/stadium.ts`) |
| `spectator-sf-girl.glb` | Spettatrice 1,2k triangoli, con scheletro e animazione | CC BY 4.0 (Sketchfab, Ilya.Anchouz.Danilov) | **In gioco**: 72 cloni animati (`SkeletonUtils.clone` + `AnimationMixer`) sulle tribune |
| `court-sf-yanez.glb`, `court-sf-rs.glb`, `court-sf-clay.glb`, `court-sf-konstantin.glb`, `court-sf-spark.glb`, `court-sf-rohit.glb` | Sei campi completi (hard, terra rossa, con animazione) | CC BY 4.0 (Sketchfab) | Alternative al campo disegnato in codice |
| `canopy-sf.glb`, `umpire-figure-sf.glb` | Campo coperto con tettoia a guscio (42k triangoli); figura di arbitro (2,5k) | CC BY 4.0 (Sketchfab, Jutent Tensile Structure; kurtkz) | **In gioco**: campo coperto dietro la tribuna di fondo; arbitro in piedi accanto alla sedia (braccia abbassate, era in posa a T) |

### Cosa è già montato in campo (dicembre 2026)
`src/render/stadium.ts` (funzione `dressStadium`, attiva di default, `?stadio=0` la spegne) monta il kit Sketchfab: tribuna di fondo (9 moduli × 4 file) e due tribune laterali (7 moduli × 4 file) fatte con il modulo `seats-sf-arena`; fino a 72 spettatrici animate di `spectator-sf-girl` in piedi sui gradoni davanti ai seggiolini, rivolte al campo; `canopy-sf` come campo coperto (40 m) dietro la tribuna di fondo; `umpire-figure-sf` in piedi accanto alla sedia arbitro. Restano da fare (piano sotto): gradinate procedurali più grandi, pubblico a cartelloni per le tribune lontane, tabellone e torri faro.

Attenzione: `stadium-mint.glb` ha misure in scala ridotta (1,9 m); va riscalato. I modelli "Innerscene" (campi e sedia arbitro realistici) sono stati **scartati**: il link di download diretto restituisce un file segnaposto con la scritta "BULK DOWNLOADS ARE NOT ALLOWED".

### Altre fonti gratuite (non ancora scaricate)
| Fonte | Cosa | Licenza | Note |
| --- | --- | --- | --- |
| Grab3D — https://grab3d.com/models/buildings/stadium/ | Football Stadium 125 × 96 × 35 m, 20k/38k triangoli, GLB 1,5–2,8 MB | CC0 1.0 | Il link `/dl/football-stadium/football-stadium.glb` dà 404: prendere il link dalla pagina |
| Mint — https://mint.gg/free-3d-models/collection/sports-fields-and-stadiums | 29 arene sportive (compresa "Stadium Bleacher Stand") | CC0 1.0 | Generati con AI, controllare le forme |
| vinish.dev — https://vinish.dev/free-3d-models/stadiums-and-arenas | 10 modelli in scala reale: stadi, tribune, tabellone LED, cancelli | CC BY 4.0 | Modelli componibili, i migliori per un campo da tennis |
| Quaternius — https://quaternius.com/packs/backgroundposedhumans.html | 28 persone (20 pose + capelli) per spettatori seduti/in piedi | CC0 sul pacchetto | FBX/OBJ/Blend (non GLB); licenza generale del sito da verificare |
| Kenney — https://kenney.nl/assets/mini-arena | 20 pezzi arena | CC0 | Tema antico, poco adatto |
| Sketchfab (filtro "Downloadable" + licenza) | Molti stadi e persone | per modello (spesso CC BY 4.0) | Serve account Sketchfab; **non fidarsi del tag `cc0`**: vale la licenza mostrata |
| Mint 3D Stadium Builder — https://mint.gg/3d-stadium-builder | Costruttore di stadi nel browser (ovale, calcio, baseball), esporta GLB/STL/3MF | licenza dell'output non dichiarata | Niente pubblico; utile per l'involucro esterno |

### Piano consigliato (procedurale + moduli, in 4 passi)
1. **Anello dello stadio in codice**: generare in three.js le gradinate come gradoni attorno al campo (funzione unica `posti()` che dà sia la geometria dei gradoni sia le posizioni di ogni spettatore). Moduli CC0/CC BY solo per gli elementi di contorno (tribuna coperta, torri faro, tabellone, panchine).
2. **Pubblico a strati**:
   - primi 2-3 fili: 300-800 spettatori veri a bassissimo numero di triangoli con `InstancedMesh` (2-3 sagome, colore per istanza);
   - tribune medie e lontane: 8.000-20.000 cartelloni (billboard) animati in uno shader (salti e "ola" a costo quasi zero, una sola chiamata di disegno);
   - pubblico che guarda la pallina: nei modelli vicini basta ruotare la testa verso la palla; per il resto basta il suono dello stadio.
3. **Riferimenti tecnici utili**: FIFACHER (~27.000 spettatori in una sola chiamata, simulazione fissa a 120 Hz: https://github.com/acherm/fifacher), Pelota (gioco di tennis nel browser, pubblico a blocchi con LOD e teste che seguono la palla: https://mbkma.github.io/pelota-docs/docs/how-it-works/stadium), esempio three.js `PersonGenerator.js` (persone procedurali a basso costo).
4. **Prestazioni**: attivare il pubblico solo nei livelli di qualità alti (`RENDER.pixelRatioCap`, numero di spettatori e dimensione texture in `src/config.ts`), lontananza con nebbia già presente.

Tool per la creazione custom: non esiste un generatore di pubblico gratuito pronto per il browser; le strade pratiche sono three.js con istanziazione (consigliata) oppure Blender con Geometry Nodes ("People Going Places", gratuito: https://ogjee.gumroad.com/l/kjvpp) e poi esportare in GLB. Tool a pagamento per Blender: Tidebone Stadium (8-16 $, https://superhivemarket.com/products/tidebone-stadium/docs) e Stadium Generator (9-90 $).

## 2. Slow motion, replay e registrazione

### Cosa c'è già nel gioco
- Simulazione a passo fisso (`DT` = 1/240 s) separata dal disegno: perfetta per rallentare senza toccare la fisica.
- `MatchRewindBuffer` (`src/sim/matchRewind.ts` + `rewind.ts`): anello di 48 stati (200 ms) per giudicare lo swing del telefono. È il germe del replay.
- `THREE.Timer` già collegato al documento (`connect(document)`).

### Slow motion (bullet time)
- Non cambiare mai `DT`: moltiplicare il tempo accumulato per il fattore di rallentamento (`acc += dt * fattore`) e continuare a eseguire passi da `DT`. Il disegno interpola tra stato precedente e attuale come oggi.
- Per le animazioni collegate a `AnimationMixer`: `mixer.timeScale = fattore` (`0` = pausa); le nostre pose sono già guidate da `t`, quindi basta il fattore sull'accumulatore.
- Effetto "azione": prima del contatto si rallenta a 0,25×, si torna a 1× dopo il colpo; audio rallentato di conseguenza (o in muto).
- Tre.js consiglia `Timer.setTimescale()` per il tempo di gioco generico; per una simulazione a passi fissi conviene il fattore sull'accumulatore.

### Replay istantaneo (consigliato: fotografie in anello)
1. Aumentare l'anello a 8-12 s: 1.200-1.800 fotogrammi; ogni fotogramma = `Float32Array` con palla (posizione, velocità, rotazione), posizione e stato dei due giocatori (z, swingT, serveT, mood, moodT, lato dello swing), punteggio/eventi. Circa 150-250 KB in tutto, nessuna allocazione per frame.
2. Durante il replay: simulazione ferma, si legge l'anello a un tempo `tReplay` che avanza con velocità variabile (es. 1 → 0,15 → 0,4 → 1), interpolando tra due fotogrammi vicini; gli eventi registrati (colpo, rimbalzo, nastro, riga) fanno partire i suoni.
3. Telecamera fuori dall'anello: si calcola in funzione del tempo di replay. Quattro inquadrature bastano:
   - regia TV (quella attuale),
   - bassa dal palo rete,
   - orbita lenta attorno al rimbalzo conteso (`CatmullRomCurve3` + `getPointAt`),
   - dall'alto sulla riga.
4. Scia della pallina: gli ultimi 20-40 punti dell'anello disegnati come sfera/striscia che sfuma (costo minimo, grande effetto).
5. Alla fine si torna esattamente allo stato vivo salvato, senza ricalcolare il tempo perso. Un replay "dopo il punto" può usare lo stesso anello con campioni più radi per tutto il punto.
6. In composizione: `R` = rivedi ultimo punto, `T` = rallentatore (0,3×), `C` = cambia inquadratura.

### Registrare un video (per condividerlo)
| Strumento | Come | Note |
| --- | --- | --- |
| `MediaRecorder` + `canvas.captureStream(fps)` | API del browser, zero dipendenze | Semplice ma in tempo reale: gli scatti del PC finiscono nel video. Usare `captureStream(0)` + `requestFrame()` per controllo dei fotogrammi |
| WebCodecs `VideoEncoder` + **Mediabunny** (muxing MP4/WebM, MPL-2.0, https://mediabunny.dev/guide/introduction) | Alta qualità, slow motion "cotto" nel video | `VideoEncoder` non è ancora disponibile ovunque: controllare con `isConfigSupported` e ripiegare su MediaRecorder |
| **CCapture 2** (MIT, https://github.com/spite/ccapture.js) | Orologio virtuale + WebCodecs + muxer MP4: registra il replay fotogramma per fotogramma | La scelta migliore per un replay perfetto; attenzione ai canvas cross-origin |
| Threepipe `CanvasRecorderPlugin` | Plugin di registrazione | Utile solo se si usa già Threepipe (non è il nostro caso) |

### Librerie e plugin: cosa serve davvero
- **Nessuna libreria pronta** registra e riproduce lo stato di un gioco three.js: anello + macchina a stati del replay vanno scritti a mano (poche centinaia di righe).
- **GSAP 3.13** (gratis anche commercialmente, https://gsap.com/blog/3-13): comodo per curve di velocità e movimenti di telecamera, purché guidato dal tempo di replay; non necessario.
- **Theatre.js** (https://www.theatrejs.com): editor visuale di sequenze e telecamere; utile solo se si vuole montare a mano un replay cinematografico; pesante per il nostro caso.
- **three.js** (MIT): `AnimationMixer.setTime()`, `AnimationMixer.timeScale`, `CatmullRomCurve3`, `InstancedMesh` coprono tutto il resto.

### Ordine di lavoro suggerito (prossime tappe)
1. Rallentatore semplice (fattore sull'accumulatore + tasto) — mezza giornata.
2. Anello esteso a 10 s + replay ultimo punto con 4 inquadrature + scia pallina.
3. Stadio procedurale con pubblico a strati e qualità regolabile.
4. Esportazione video con CCapture 2 o MediaRecorder.

## Fonti principali
- Three.js `Timer`: https://threejs.org/docs/pages/Timer.html · `InstancedMesh`: https://threejs.org/docs/pages/InstancedMesh.html · `AnimationMixer`: https://threejs.org/docs/pages/AnimationMixer.html.md
- Fix Your Timestep (passo fisso + accumulatore): https://www.gafferongames.com/post/fix_your_timestep/
- Replay da stato disegnato: https://gamecrew.ai/techniques/three/drawn-state-instant-replay
- MediaRecorder: https://developer.mozilla.org/en-US/docs/Web/API/MediaStream_Recording_API · `captureStream`: https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream · WebCodecs: https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API
- Modelli Sketchfab scaricati con il token dell'utente (tutti CC BY 4.0, elenco completo in `assets/CREDITS.md`): palline (Arman.Abgaryan, Cécile Amstad, Tentrox, photogrammetryblender3D), 7 racchette (olifta.animator, Yanez Designs, Zoinks360, rhcreations, Jakob Henerey, turtlemode, Bull), sedia arbitro (Batrish), stadio e tribune low poly, spettatrice animata, sei campi, copertura e figura di arbitro. Per scaricarne altri: token API da https://sketchfab.com/settings/password salvato in `sketchfab-token.txt` nella cartella del progetto (file ignorato da Git) e script `/tmp/tennis-char/sfdl.mjs`.
