# Piano per il realismo grafico — ricerca e tappe (25/12/2026)

Documento di ricerca e piano. **Nessuna modifica al codice** in questa tappa: serve a partire con una sessione nuova, senza ripartire dall'errore del Passo 1.

## 0. Impostazione (da leggere per prima)

- **Il video di riferimento è solo il livello di realismo da raggiungere.** Non si copiano inquadrature, colori, posizioni o dettagli di quel video. Il gioco deve diventare realistico in modo suo.
- **Confronto con riferimenti veri e generici**: foto di campi veri, ritratti veri, riprese TV vere. Per ogni tappa, un'immagine del gioco affiancata a una foto vera. «Sembra bello» non basta.
- **Una tappa alla volta**, poi `npm test`, `npm run build`, schermata o video, e ci si ferma.
- **Niente persone, racchette o pubblico disegnati dal codice** (regola di `REALISMO-TOTALE.md`): arrivano da modelli esterni realistici; il codice resta solo come riserva.
- **Livelli di qualità**: bassa, media, alta e **ultra** (per PC buoni). Ogni effetto ha il suo livello.
- **Misura sempre prima e dopo**: fps, chiamate di disegno, triangoli, geometrie, texture, MB.
- **Licenze**: solo CC0, CC BY, CC BY-SA, MIT o nostro materiale, scritto in `assets/CREDITS.md`. Niente nomi, marchi o sosia di atleti veri.
- **Librerie esterne**: solo dopo il consenso del proprietario (vedi § 6). Quelle già dentro three.js si possono usare.
- `tests/diet.test.ts` non si cambia senza decisione del proprietario.

### Aggiornamento 25/12 sera (controllato al commit `11a030a`)

- **Fatte** le Tappe 0, 1, 2 e 3 (`docs/REALISMO-TAPPE.md`; aggiornamento al commit della Tappa 3). **Prossima: Tappa 4** (immagine). I §§ 1 e 6 descrivono la situazione di prima: per le decisioni vale `REALISMO-TAPPE.md`.
- Fatti anche impugnatura e mani (A1, A2 mani) e parte dei colpi (A3).
- `npm test`: 209 su 209 (al commit della Tappa 1; 225 su 225 dopo la Tappa 3).
- **Da sistemare subito:** in un clone pulito `npm ci` fallisce (`ERESOLVE`: `n8ao` chiede `postprocessing`, che vuole `three < 0.188`). Con `npm ci --legacy-peer-deps` funziona, build compresa. Correzione proposta: un file `.npmrc` con `legacy-peer-deps=true`, poi prova con `npm ci` da zero.
- Il § 9 dice cosa il video chiede come **livello** e cosa mancava in questo piano.

### Aggiornamento 25/12 notte (dopo la prova del proprietario)

- **Regia TV opzionale**: di serie una sola vista fissa scelta dal giocatore (1–4 / C, all'avvio Lontana); la regia TV si accende con 0/T, il pulsante «Regia TV» o `?regia=tv`. La «TV pulita» vale solo in regia TV.
- **Rete** di nuovo quella di prima della Tappa 2 (griglia di corde in codice, si flette con la pallina): il cambio di aspetto non era stato chiesto.
- **Il salto di livello chiesto dal proprietario** (persone e ambiente come nel video) è in `docs/REALISMO-VIDEO.md`: ricerca, sette punti, tappe R1–R5 e le tre decisioni che servono (Blender, budget dei file, nessuna libreria nuova).

## 1. Stato di partenza (controllato nel codice il 25/12)

- three.js **0.188.0**, `WebGLRenderer`, TypeScript, Vite. Nessun motore di gioco, nessuna libreria di post-produzione esterna.
- Catena di resa attuale (`src/render/post.ts`, `postAaa.ts`, `aaa.ts`): disegno della scena una volta sola, poi occlusione ambientale a contatto (passaggio nostro), TAA con motion blur leggero della telecamera (passaggio nostro), bloom leggero, `OutputPass` per il tone mapping. Tutto attivo **solo in «alta»**. In bassa e media si usa il renderer semplice.
- Già fatto e da non duplicare: ombre a contatto, antialiasing temporale, scia della palla, 4 venue con pubblico, cieli HDRI, texture PBR, scivolate e segni (fisica), 6 personaggi Grab3D con mani articolate (`hands.glb`) e racchette GLB.
- `public/` pesa circa 27 MB.
- **Attenzione — modifiche non salvate (Passo 1, non committate)**: la sessione precedente ha scritto il «Club Open» ricalcando il video. File nuovi: `src/render/clubOpen.ts`, `clubBoard.ts`, `contactShadow.ts`, `venues/club.ts`. File modificati: `sky.ts`, `venue.ts`, `pbr.ts`, `ball.ts`, `court.ts`, `net.ts`, `stands.ts`, `backdrop.ts`, `courtsideLayouts.ts`, `venues/index.ts`, `venues/types.ts`, `cameras.ts`, `config.ts`, `ui/menu.ts`, `main.ts`, più i test e le schermate in `docs/screenshots/club-open/`.
  - **Da buttare o rifare**: telecamera `CLUB_MEDIA` alta 13 m e fov 40 scelta sui fotogrammi, colori e disposizione ricalcati, alberi a lobi bassi, teloni e tabellone fatti per assomigliare al video.
  - **Da tenere come base, se si vuole**: dettaglio del cemento (grana, ruvidità, strisciate), rete con maglia trasparente e nastro, opzione palla reale 6,7 cm / grande 12 cm (`MenuChoices.ball`, `?pallareale=1`), ombre a contatto sotto i giocatori (`contactShadow.ts`), tabellone fisico (`clubBoard.ts`), luce diurna e cielo `day.hdr`.
  - Decisione del proprietario: tenere la parte utile o buttare tutto.

### Strumenti di three.js 0.188.0 verificati nel pacchetto installato

- **Presenti**: `EffectComposer`, `RenderPass`, `OutputPass`, `SMAAPass`, `FXAAPass`, `SSAARenderPass`, `UnrealBloomPass`, `BokehPass`, `FilmPass`, `LUTPass`, `ShaderPass`, `CSM` (`examples/jsm/csm/CSM.js`), `KTX2Loader`, `HDRLoader`/`RGBELoader`, `LUTCubeLoader`.
- **Assenti in 0.188**: `GTAOPass`, `SSAOPass`, `TAARenderPass` (tolti senza fase di transizione). L'occlusione ambientale ufficiale ora esiste solo per WebGPU (nodi TSL). Per WebGL restano il nostro passaggio o **N8AO** (esterno, CC0).
- `pmndrs/postprocessing` v6.39.6 dichiara compatibilità `three >= 0.168 < 0.188`: **non va con la nostra versione** senza cambiare three.
- `LightProbe` e `LightProbeGenerator` sono deprecati in 0.188: l'ambiente si dà con `scene.environment` (HDRI filtrata con `PMREMGenerator`).
- `WebGPURenderer` (TSL) offrirebbe GTAO/SSAO, SSGI, DOF, motion blur, TRAA: è una scelta strategica, richiede di riscrivere materiali e shader (i nostri passaggi GLSL non girano lì). **Non farlo adesso.**

## 2. Ricerca per area

### 2.1 Luce e colore

| Metodo | Cosa risolve | Costo | Livello | Fonte |
| --- | --- | --- | --- | --- |
| HDRI + `PMREMGenerator` in `scene.environment` | Riflessi e luce indiretta veri; materiali meno «di plastica» | Prefiltro una tantum; poi basso | Tutti (1K–2K in bassa, 4K in alta/ultra) | [PMREM](https://threejs.org/docs/pages/PMREMGenerator.html) |
| Flusso lineare + esposizione + tone mapping | Colori spenti o bruciati; tone mapping non applicato | Nullo | Tutti | [Colori](https://threejs.org/manual/pages/color-management.html) |
| Tone mapping per stadio: **Neutral** (colori fedeli), **ACES** (cinema), **AgX** (alte luci morbide) | Bianchi bruciati, colori dei campi sbagliati | Nullo | Prova su ogni stadio e scegli con confronto fotografico | [Esempio](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_tonemapping.html) |
| Ombre: una luce chiave con frustum stretto, `PCFShadowMap`, mappa 1024/2048/4096, `normalBias` | Ombre sfocate o acne | Basso | bassa: nessuna; media 1024; alta 2048; ultra 4096 | [Ombre](https://threejs.org/manual/pages/shadows.html) |
| CSM (ombre a cascata, `three/addons/csm/CSM.js`) | Ombre lontane nette in ambienti grandi | 2–4 disegni della mappa d'ombra | Solo alta/ultra **se** la telecamera attraversa lo stadio; su un campo singolo non serve | [CSM](https://threejs.org/docs/pages/CSM.html) |
| Occlusione: nostro `AoPass` oppure **N8AO** (CC0, v2.1.2, 12/2026, metà risoluzione) | Oggetti che sembrano galleggiare, pieghe e contatti | Medio (N8AO a metà risoluzione 2–4× più veloce) | media: leggera; alta: N8AO medio; ultra: alto | [N8AO](https://github.com/N8python/n8ao) |
| Ombre a contatto sotto giocatori e palla | Palla o piedi staccati da terra | Quasi nullo | Tutti (già presente un primo passo) | [ShadowMaterial](https://threejs.org/docs/pages/ShadowMaterial.html) |
| Luci fisiche: sole `DirectionalLight`, faretti `SpotLight` con `decay = 2`, luce d'ambiente dalla HDRI | Luce piatta da studio | Una mappa d'ombra per luce che la proietta | Sole + emisferica; al massimo una seconda luce con ombra | [DirectionalLight](https://threejs.org/docs/pages/DirectionalLight.html) |
| GI con sonde (`scene.environment`, eventuale `LightProbeGrid` in 0.188) | Rimbalzi di luce locali | Basso | Alta/ultra | [LightProbe deprecato](https://github.com/mrdoob/three.js/wiki/Migration-Guide) |

### 2.2 Materiali e texture

- **Impostazioni di base**: albedo in `SRGBColorSpace`; normali, ruvidità, metallo, occlusione in `NoColorSpace`; `anisotropy` di filtro 4–8 su campo, righe e maglia; mipmap sempre; mappe AO/ruvidità/metallo impacchettate (ORM/ARM). [Texture](https://threejs.org/docs/pages/Texture.html), [MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html).
- **Fonti CC0**: [Poly Haven](https://polyhaven.com/license) (fino a 8K/16K con mappe separate e ARM), [ambientCG](https://docs.ambientcg.com/license) (materiali, decalcomanie, imperfezioni, HDR). **Non** sono state trovate texture CC0 photoscans specifiche per campo da tennis, teloni o pelle: si parte da asfalto fine, terra, tessuto, rada e si aggiungono maschere nostre.
- **Mappatura materiali**:
  - cemento acrilico: base asfalto fine ([Asphalt Floor](https://polyhaven.com/a/asphalt_floor), [Asphalt Track](https://polyhaven.com/a/asphalt_track)) tinta blu, ruvidità alta, righe dipinte, strisciate e usura;
  - erba: [Grass Ground](https://polyhaven.com/a/grass_ground), [Leafy Grass](https://polyhaven.com/a/leafy_grass);
  - recinzione: [Modular Chainlink Fence](https://polyhaven.com/a/modular_chainlink_fence), [Fence001](https://ambientcg.com/view?id=Fence001) (maglia in `alphaTest`, doppia faccia);
  - teloni: tessuto tecnico ([Fabric](https://ambientcg.com/list?category=Fabric%2CLeather)) con normali di piega, `sheen` per il tessuto, `clearcoat` leggero per il vinile;
  - legno: [Rough Wood](https://polyhaven.com/a/rough_wood); metallo: [categoria metalli ambientCG](https://ambientcg.com/list?q=metal).
- **Tecniche**: due scale di UV (dettaglio ogni 0,5–1 m + variazione larga ogni 5–10 m) contro la ripetizione; normali di dettaglio; mappe di stato/usura (R sporco, G impronta, B umidità, A usura) lette con `onBeforeCompile`; decalcomanie (`DecalGeometry`) per righe o segni locali; triplanare solo su tronchi e rocce. [onBeforeCompile](https://threejs.org/docs/pages/Material.html).
- **Materiali fisici** (`MeshPhysicalMaterial`): `sheen` per maglie e tessuti, `clearcoat` per vernici e legno lucido, `anisotropy` per metalli spazzolati, `sheen`/`clearcoat` per occhi; sottosuperficie della pelle solo per il giocatore in primo piano (l'esempio three.js usa una mappa di spessore, costo alto). [GPU Gems 3 — pelle](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-14-advanced-techniques-realistic-real-time-skin), [Marmoset — capelli e occhi](https://marmoset.co/posts/how-to-create-realistic-hair-peach-fuzz-and-eyes).
- **Capelli**: cartoncini con texture e `alphaTest`, non trasparenza ordinata; `alphaToCoverage` con MSAA. Occhi: sclera + iride + cornea lucida (clearcoat).
- **Compressione KTX2/Basis**: ETC1S per i colori, UASTC per normali e ORM; `KTX2Loader.setTranscoderPath().detectSupport(renderer)` prima di caricare; token e mipmap generati in codifica. Una texture 2048² RGBA8 occupa 16 MiB (21 MiB con mipmap) contro circa 4 MiB a 4 bpp. [Guida Khronos](https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md), [esempio KTX2](https://threejs.org/examples/webgl_loader_texture_ktx2.html).
- **Tutorial**: [Three.js Journey — Textures / Environment Maps / Realistic Render](https://threejs-journey.com/) (a pagamento), [Discover Three.js — PBR](https://discoverthreejs.com/book/first-steps/physically-based-rendering), manuale [Materiali](https://threejs.org/manual/pages/materials.html) e [Texture](https://threejs.org/manual/pages/textures.html).

### 2.3 Modelli umani e animazioni

| Fonte | Licenza | Cosa dà | Limiti | Blender serve? |
| --- | --- | --- | --- | --- |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) + [GLB per three.js](https://github.com/ch-bas/rocketbox-threejs) | MIT | 115 persone con scheletro (dita e viso), 417 animazioni, versioni GLB ottimizzate (circa 0,5–3 MB) | Non sono scansioni fotorealistiche; vestiti cuciti sul corpo; niente tennis; clip sociali | No, usando i GLB pubblicati |
| [MPFB2](https://extensions.blender.org/add-ons/mpfb/) (MakeHuman per Blender) | Programma GPL; asset di base **CC0** (pacchetti CC0 o CC BY) | Corpo realistico regolabile, pelle, occhi, capelli, vestiti (magliette, pantaloncini, gonne, scarpe, cappellini), scheletro con 5 dita × 3 ossa, rig GameEngine/Mixamo/CMU | **Serve Blender 4.2+**; base da 13.380 vertici da ridurre; niente completo tennis pronto; capelli base poco realistici | **Sì, obbligatorio** |
| [Renderpeople gratuiti](https://renderpeople.com/free-3d-people) | Licenza propria, non aperta | Scansioni fotorealistiche (posate, riggati, animati) | Vieta di rendere i file scaricabili singolarmente: rischioso in un gioco web | No per le pose GLB |
| [Mixamo](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) | Gratis con account Adobe, uso commerciale nei giochi | Auto-rig e migliaia di animazioni | Non si ridistribuiscono i file grezzi; FBX; tennis non verificato; dita possono fondersi | No |
| 3D Scan Store gratuiti | Solo uso personale | Teste e basi ad alta definizione | **Non commerciale: scartare** | — |
| Generatori IA (Meshy, Tripo, Rodin) | Variabile (spesso CC BY o diritti trattenuti) | Bozze veloci | Topologia e deformazioni deboli, licenze incerte: solo per sfondo, non per il protagonista | Spesso sì per pulire |

- **Movimenti**: [Tennis-MoCap](https://github.com/jdpulgarin/Tennis-MoCap) (CC BY-SA 3.0, già in uso, 23 giunti senza dita), [Cosindra](https://cosindra.ai/motionsmith/free-animations/tennis-volleyball) (clip tennis gratuite, licenza propria: niente ridistribuzione dei file grezzi), CMU (niente tennis), Rokoko (legato all'account), 100STYLE (CC BY 4.0, solo camminate e corse). I movimenti delle dita restano pose fatte a mano.
- **Percorso consigliato**: prima **un solo** giocatore completo (corpo → scheletro con dita → presa → abiti → pelle → capelli → occhi), confronto con una foto vera, approvazione; poi gli altri. Per il pubblico: Rocketbox o istanze leggere; per il protagonista: Rocketbox come base rapida oppure MPFB2 se si installa Blender.
- **Problematiche tecniche**: la pelle non ha un modello di sottosuperficie in glTF; capelli con `alphaTest`; occhi con clearcoat; animazioni BVH/FBX da riportare sullo scheletro con `SkeletonUtils.retargetClip`. [Documentazione Rocketbox per three.js](https://github.com/ch-bas/rocketbox-threejs/wiki).

### 2.4 Telecamera e regia

- **Regole delle riprese TV vere** ([regolamento ATP, capitolo 10](https://www.atptour.com/-/media/files/rulebook/2026/2026-rulebook-chapter-10_exhibits_19dec25.pdf)):
  - telecamera principale **alta, dietro una linea di fondo, sulla linea centrale**, ferma; obiettivo lungo con zoom; si muove solo ruotando e zoomando;
  - telecamere basse per i primi piani a circa **1,00 m** dal suolo, di lato vicino alla rete; telecamera bassa dietro la linea di fondo;
  - giocatori inquadrati **dalla testa ai piedi**, palla e campo sempre leggibili;
  - nessun taglio durante lo scambio; si cambia inquadratura tra i punti o per i replay.
- **Comportamento di gioco** (dall'open source [Pelota](https://mbkma.github.io/pelota-docs/docs/how-it-works/stadium)): la principale si allarga un poco prima del servizio se il battitore è profondo, si stringe sullo scambio, resta ferma durante lo scambio, si riposiziona tra i punti.
- **Tecniche three.js**: `MathUtils.damp` (smorzamento indipendente dai fotogrammi), zoom animando il campo visivo e non la posizione, scossea per «trauma» con rumore (GDC 2016, [Eiserloh](https://media.gdcvault.com/gdc2016/Presentations/Eiserloh_Squirrel_JuicingYourCameras.pdf)), profondità di campo (`BokehPass`) e motion blur **solo** nei replay e nei primi piani, mai sulla principale. [Unreal — dynamic third person camera](https://www.unrealengine.com/tech-blog/six-ingredients-for-a-dynamic-third-person-camera).
- **Riferimenti formativi**: [GDC — Animating Cameras for Games](https://gdcvault.com/play/1020585/Animation-Bootcamp-Animating-Cameras-for), [Epic — Camera Framework Essentials](https://dev.epicgames.com/community/learning/courses/RRr/unreal-engine-camera-framework-essentials-for-games), skill locale `camera-systems`.

### 2.5 Resa immagine e post-produzione

- **Catena consigliata per WebGL**: scena → occlusione (se attiva) → antialiasing (MSAA 4× oppure `SMAAPass`) → `OutputPass` (tone mapping e spazio colore) → correzione colore con LUT, grana e vignettatura leggere. `SMAA` **prima** di `OutputPass`, `FXAA` **dopo**. [OutputPass](https://threejs.org/docs/pages/OutputPass.html), [SMAAPass](https://threejs.org/docs/pages/SMAAPass.html).
- **Correzione colore**: `LUTPass` + `LUTCubeLoader` (tabella `.cube`), applicata dopo il tone mapping; intensità bassa. [LUTPass](https://threejs.org/docs/pages/LUTPass.html).
- **Bloom**: solo luci notturne e riflessi forti; in pieno giorno tenerlo quasi spento. **Grana**: quasi invisibile. **Aberrazione cromatica e distorsione**: evitare (gli obiettivi TV veri sono ben corretti).
- **DOF**: `BokehPass` (costa un secondo disegno della profondità) solo nei replay, nelle schermate di menu e nei primi piani. **Motion blur**: nessun passaggio pronto WebGL in 0.188: il nostro TAA ha già un blur leggero della telecamera; per i replay si può fare un passaggio a parte.
- **Antialiasing**: MSAA sulle geometrie, SMAA sugli shader; TAA di three rimosso in 0.188 (quello attuale è nostro e va tenuto); SSAA solo per fermo immagine. [TAARenderPass rimosso](https://github.com/mrdoob/three.js/pull/36049).
- **Risoluzione**: tetto al pixel ratio e risoluzione per livello (già in `quality.ts`); risoluzione dinamica in base al tempo di fotogramma, con nitidezza leggera dopo l'ingrandimento.
- **Librerie esterne**: [N8AO](https://github.com/N8python/n8ao) (CC0) per l'occlusione; `pmndrs/postprocessing` (Zlib) **non compatibile con three 0.188**; niente altre librerie senza decisione.
- **Tutorial**: [manuale three.js — post-processing](https://threejs.org/manual/pages/how-to-use-post-processing.html), [Book of Shaders](https://thebookofshaders.com/), [Three.js Journey — Post-processing](https://threejs-journey.com/lessons/post-processing).

### 2.6 Ambiente e orizzonte (da `REALISMO-TOTALE.md`, G5)

- HDRI **con paesaggio** coerente con lo stadio (non solo cielo) oppure `GroundedSkybox`; il sole della scena sta dove sta il sole nella foto.
- Alberi: [EZ-Tree](https://github.com/dgreenheck/ez-tree) (controllare il file `LICENSE`, MIT secondo il repository) o modelli Poly Haven CC0; piante, rocce, arredi Poly Haven CC0; facciate, mattoni, asfalto ambientCG CC0.
- Fuori dallo stadio, quattro anelli: 0–80 m modelli veri; 80–400 m sagome (impostor); 0,4–2 km volumi con facciate; orizzonte da HDRI.
- Togliere montagne a piramide, alberi a cono e forme sospese.

### 2.7 Competenze disponibili

- **In locale** (`.agents/skills/`): `threejs-materials-lighting`, `threejs-asset-pipeline`, `threejs-gltf-loading`, `threejs-animation`, `threejs-scene-setup`, `camera-systems`, `performance-optimization`, `tennis-characters`, `tennis-stadiums`, `tennis-performance`. Caricarle prima di lavorare sulla loro area.
- **Online**: manuale three.js (colori, texture, ombre, post-produzione), Discover Three.js (PBR), Three.js Journey (a pagamento), GPU Gems 3 (pelle), Marmoset (capelli e occhi), Khronos KTX Artist Guide, discorsi GDC sulle telecamere, wiki `rocketbox-threejs`, documentazione MPFB2.

## 3. Cosa evitare

- Ricalcare il video di riferimento (inquadrature, colori, disposizione).
- Mettere DOF, motion blur forte o aberrazione cromatica sulla telecamera di gioco.
- Aggiungere librerie esterne senza consenso; cambiare three.js o passare a WebGPU adesso.
- Persone, racchette e pubblico disegnati dal codice.
- Effetti pesanti uguali per tutti: ogni effetto ha il suo livello di qualità.
- Dichiarare «fatto» senza screenshot affiancati a un riferimento vero e misure prima/dopo.

## 4. Piano in tappe

L'ordine va dal guadagno maggiore al costo minore, e mette per ultime le tappe che dipendono dalle decisioni del proprietario.

### Tappa 0 — Fondamenta e misura
- **Cosa**: mettere in ordine le modifiche non salvate del Passo 1 (tenere o buttare); aggiungere il livello «ultra» in `config.ts`/`quality.ts`; catena di resa chiara per ogni livello; prendere il riferimento di realismo (foto vere generiche) e la misura di partenza (fps, chiamate, triangoli, MB) su ogni stadio.
- **Fatto quando**: `npm test` e `npm run build` puliti, deposito in ordine, tabella di misure «prima» scritta.

### Tappa 1 — Luce e colore (guadagno maggiore, nessun modello nuovo)
- **Cosa**: HDRI con paesaggio e sole coerente per ogni stadio; flusso colori corretto; scelta motivata del tone mapping per stadio (Neutral / ACES / AgX) con confronto fotografico; ombre più morbide con frustum stretto; occlusione aggiornata (nostro passaggio o N8AO se approvato); ombre a contatto sotto giocatori e palla; luce d'ambiente dalla HDRI invece di riempitivi piatti.
- **Verifica**: schermata affiancata a una foto vera per ogni stadio; misure prima/dopo; console senza errori; 60 fps in alta sul PC di prova.

### Tappa 2 — Materiali e campo
- **Cosa**: basi CC0 + maschere nostre per cemento, terra, erba; materiali fisici per teloni (sheen), legno (clearcoat), metalli (anisotropy); maglia della rete in `alphaTest`; righe e usura; mappe di stato legate agli appoggi veri; KTX2 per le texture pesanti; filtro anisotropo su campo e righe; luce indiretta/lucidità indoor.
- **Aggiunte dal confronto col video** (§ 9): la grana del cemento non deve leggersi come un disegno dalla vista di gioco; colori di campo e contorno meno saturi; teloni con pieghe e grinze; ogni arredo con la sua ombra di contatto.
- **Spazio attorno al campo:** oggi il giocatore arretra al massimo 2,6 m dietro la linea (`xMin −14,5`, `zLimit 4,6`). Valori per stadio in `FLUSSO-TASK.md`, Passo 7 (A6): conviene farli qui, prima di rifare arredi e telecamere.
- **Verifica**: primi piani e vista Vicina affiancati a foto vere; triangoli, chiamate, MB prima/dopo.

### Tappa 3 — Telecamera e regia
- **Cosa**: modello generale di telecamera TV (alta fissa dietro il fondo, basse a 1 m, spalla bassa) con movimenti smorzati, zoom sul campo visivo, leggero scuotimento; niente ricalco del video; stile di ripresa valido per tutti gli stadi.
- **Aggiunte dal video:** in partita la TV non mostra barra comandi, pastiglia «Telefono», orologio né suggerimenti (si richiamano con un tasto); il giocatore vicino deve potersi vedere grande nello scambio. Posizioni e tagli si decidono su riprese vere, non copiando il video.
- **Verifica**: regole ATP rispettate (inquadratura completa, nessun taglio durante lo scambio); video di 20 s giudicato da chi gioca; confronto con riprese TV vere generiche.

### Tappa 4 — Immagine
- **Cosa**: catena di post-produzione per livello (MSAA/SMAA, `OutputPass`, LUT di correzione colore, grana e vignettatura minime); bloom solo dove motivato; DOF e motion blur solo nei replay; risoluzione dinamica se serve.
- **Aggiunte dal video:** saturazione più bassa, leggera foschia sugli alberi lontani, neri non schiacciati.
- **Verifica**: fotogrammi affiancati a una foto vera; fps invariati o misurati; nessun artefatto di ghosting.

### Tappa 5 — Umani (dipende dalle decisioni del § 6)
- **Cosa**: scelto il percorso (Rocketbox per il pubblico e base rapida; MPFB2 con Blender per il protagonista), costruire **un solo** giocatore completo: corpo realistico, scheletro con dita, presa, completo tennis, pelle con ruvidità variabile (sottosuperficie solo in primo piano), capelli a cartoncini, occhi con riflesso; poi gli altri e il pubblico. Sostituire le persone disegnate dal codice.
- **Aggiunte dal video:** il primo piano dell'esultanza è la prova finale: viso con espressione, corde visibili una per una, due mani chiuse bene sul manico. Poche persone credibili (giudici seduti, raccattapalle in ginocchio) valgono più di una folla.
- **Pubblico:** l'atlante dei cartoncini ha ancora solo 4 persone × 3 angoli. Rigenerarlo con tutte le scansioni già nel progetto costa poco e non richiede di scaricare nulla: si può fare anche prima di questa tappa.
- **Verifica**: primo piano affiancato a una foto vera; nessuna piega rotta; peso dei file entro il budget concordato.

### Tappa 6 — Ambiente e orizzonte
- **Cosa**: alberi e oggetti veri (Poly Haven, EZ-Tree), anelli esterni con sagome lontane, HDRI con paesaggio; via le forme elementari.
- **Aggiunte dal video:** macchie d'ombra delle fronde sul campo negli stadi all'aperto con alberi (maschera di luce o chiome vere che proiettano ombra).
- **Verifica**: giro di 360° senza bordi, vuoti o oggetti sospesi; confronto con foto vere.

### Tappa 7 — Rifinitura e prestazioni
- **Cosa**: livello «ultra», caricamento dello stadio solo quando serve (barra di avanzamento), dieta dei file e KTX2, misure finali, prova su TV e telefono veri.
- **Verifica**: 60 fps in alta sul PC di prova, 30 fps in bassa su dispositivo vecchio; elenco di ciò che non è stato provato.

## 5. Ordine di lavoro consigliato

Tappa 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7. Le tappe 1–4 non richiedono decisioni (salvo N8AO) e cambiano subito l'aspetto. La Tappa 5 richiede budget GLB e, per MPFB2, Blender.

## 6. Decisioni aperte per il proprietario

1. **Budget GLB**: oggi `tests/diet.test.ts` impone file sotto 1,25 MB, 40–65 file, 10 MB in tutto. Si passa a un budget per stadio caricato a richiesta? Senza, i modelli umani realistici non entrano.
2. **Blender**: si può installare Blender 4.2 o successivo per MPFB2 (corpi e vestiti CC0)? Senza, restano Rocketbox e Mixamo.
3. **N8AO**: si accetta la libreria esterna N8AO (CC0) per l'occlusione, oppure si usano solo three.js e i nostri passaggi?
4. **Modifiche non salvate del Passo 1**: si tiene la parte utile (cemento, rete, palla 6,7 cm / 12 cm, ombre a contatto, tabellone, luce diurna) o si butta tutto?

Altre decisioni già previste da `docs/FLUSSO-TASK.md`: regia automatica default, HUD TV, replay del punto intero, trailer.

## 7. Fonti principali

- three.js: [gestione colori](https://threejs.org/manual/pages/color-management.html) · [tone mapping (esempio)](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_tonemapping.html) · [PMREM](https://threejs.org/docs/pages/PMREMGenerator.html) · [CSM](https://threejs.org/docs/pages/CSM.html) · [OutputPass](https://threejs.org/docs/pages/OutputPass.html) · [SMAAPass](https://threejs.org/docs/pages/SMAAPass.html) · [LUTPass](https://threejs.org/docs/pages/LUTPass.html) · [BokehPass](https://threejs.org/docs/pages/BokehPass.html) · [MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) · [onBeforeCompile](https://threejs.org/docs/pages/Material.html) · [KTX2Loader](https://threejs.org/examples/webgl_loader_texture_ktx2.html) · [guida alla migrazione](https://github.com/mrdoob/three.js/wiki/Migration-Guide)
- Post-produzione: [N8AO](https://github.com/N8python/n8ao) · [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) · [manual — post-processing](https://threejs.org/manual/pages/how-to-use-post-processing.html)
- Texture: [Poly Haven](https://polyhaven.com/textures) · [ambientCG](https://ambientcg.com/list?licensed=CC0) · [Khronos KTX Artist Guide](https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md)
- Persone e animazioni: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) · [rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs) · [MPFB2](https://extensions.blender.org/add-ons/mpfb/) · [pacchetti MPFB](https://static.makehumancommunity.org/assets/assetpacks.html) · [licenza MakeHuman](https://static.makehumancommunity.org/about/license.html) · [Tennis-MoCap](https://github.com/jdpulgarin/Tennis-MoCap) · [Cosindra](https://cosindra.ai/motionsmith/free-animations/tennis-volleyball) · [Renderpeople](https://renderpeople.com/free-3d-people) · [Mixamo](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html)
- Telecamera: [ATP — regolamento, capitolo 10](https://www.atptour.com/-/media/files/rulebook/2026/2026-rulebook-chapter-10_exhibits_19dec25.pdf) · [Pelota — telecamera TV](https://mbkma.github.io/pelota-docs/docs/how-it-works/stadium) · [Eiserloh, GDC 2016](https://media.gdcvault.com/gdc2016/Presentations/Eiserloh_Squirrel_JuicingYourCameras.pdf) · [Epic — Camera Framework Essentials](https://dev.epicgames.com/community/learning/courses/RRr/unreal-engine-camera-framework-essentials-for-games)
- Materiali speciali: [GPU Gems 3 — pelle](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-14-advanced-techniques-realistic-real-time-skin) · [Marmoset — capelli e occhi](https://marmoset.co/posts/how-to-create-realistic-hair-peach-fuzz-and-eyes)
- Corsi e guide: [Three.js Journey](https://threejs-journey.com/) · [Discover Three.js — PBR](https://discoverthreejs.com/book/first-steps/physically-based-rendering) · [Book of Shaders](https://thebookofshaders.com/) · [EZ-Tree](https://github.com/dgreenheck/ez-tree)
- Documenti del progetto: `REALISMO-TOTALE.md` (in `Downloads`), `docs/FLUSSO-TASK.md`, `docs/PIANO-CONTINUAZIONE.md`, `docs/PERSONAGGIO.md`, `docs/STADI-E-REPLAY.md`, `docs/QUALITA-E-SUONI.md`, `docs/BASELINE.md`, `docs/VIDEO-RIFERIMENTO.md`.

## 8. Non verificato

- Nessuna prova nel gioco dei metodi elencati: è un piano di ricerca.
- Costi in fps dei singoli effetti: stime, da misurare sul PC di prova.
- Compatibilità di N8AO con three 0.188: da provare al momento dell'installazione.
- Qualità e licenze dei modelli MPFB2, Rocketbox e Cosindra: da controllare aprendoli.
- Altezza esatta in metri e focale della telecamera TV principale: il regolamento ATP dà solo le posizioni relative e gli zoom; i valori vanno calibrati con misura.

## 9. Il video «Club Open» come livello di realismo (integrazione del 25/12 sera)

Fotogrammi, tempi e numeri sono già in `docs/VIDEO-RIFERIMENTO.md` (§1–§7: è lo stesso filmato da 46 s). Qui c'è solo **che cosa lo fa sembrare vero**, tradotto in prove valide per tutti i nostri stadi.
Dove `FLUSSO-TASK.md` (Passo 1) e `VIDEO-RIFERIMENTO.md` chiedono di rifare il Club Open «come nel video», vale il § 0 di questo piano: **non si copia**.

### 9.1 Confronto col gioco di oggi (`tappa1/dopo-hard-alta.png`, Grande catino)
Sono stadi e inquadrature diversi: si confrontano le qualità, non la disposizione.

| Nel video | Da noi | Tappa |
| --- | --- | --- |
| Una luce dominante: ombre lunghe e macchie sul campo che danno profondità | campo illuminato quasi in modo uniforme | 1 (ritocco), 6 |
| Colori smorzati | contorno arancione e cartelloni molto saturi | 2, 4 |
| Superficie opaca, grana quasi invisibile | grana che si legge come un motivo | 2 |
| Poche persone, pose naturali | pubblico a coriandoli, addetti rigidi | 5 |
| Giocatore adulto in completo sportivo | ragazzo in abiti da strada | 5 |
| Nello scambio il giocatore è grande e leggibile | piccolo, lontano | 3 |
| Solo punteggio e schede del colpo | barra viste, riga comandi, «Telefono», orologio | 3 |

### 9.2 Il movimento (conta quanto la grafica)
Il video ammette di avere un footwork ancora debole: quello è il minimo.
1. **Preparazione presto:** la racchetta va indietro mentre ci si sposta, non all'ultimo.
2. **Peso:** nel recupero largo (colpo 11) la gamba si allunga, il busto scende, il braccio libero fa da contrappeso, poi si risale e si torna al centro.
3. **Appoggi:** split step e passetti; piedi che non scivolano se non in scivolata.
4. **Finale completo** dopo ogni colpo, senza scatto verso l'attesa.

Prova: rallentatore di lato a 0,35× di un recupero largo e di un passante in corsa, approvato da chi gioca. Specifiche: `FLUSSO-TASK.md` Passo 7 (R1, chiusura A3).

### 9.3 Cose che questo piano grafico non copriva
| Cosa | Stato al `11a030a` | Proposta |
| --- | --- | --- |
| Rotazione visibile della palla (A4) | `ball.ts` aggiorna solo la posizione | subito dopo la Tappa 2: piccola e molto visibile |
| Ritmo di gioco (A5): scala del tempo 1,0 / 0,88 / 0,78 | assente | insieme ad A4 |
| Footwork (R1) | assente | insieme alla Tappa 3 |
| Servizio (F5) | circa 61–85 km/h; nel video il servizio slice segna 143 | dopo A5 |
| Suoni veri (R5): silenzio nello scambio, impatti secchi, applausi a fine punto | sintetizzati | dopo la Tappa 5 |

Nei colpi da fondo il video segna 90–110 km/h, il nostro piatto 93 e il topspin 86: la distanza grande è nel servizio.

### 9.4 Prossimo incarico da dare all'AI
> Leggi `AGENTS.md` e `docs/REALISMO-PIANO.md` (§ 0, aggiornamento del 25/12 sera e § 9). Prima correggi `npm ci` in un clone pulito. Poi fai **solo la Tappa 2**, con le aggiunte indicate. Il video è il livello di realismo: non copiarne disposizione, colori, inquadrature o nomi. Mostra schermate affiancate a foto vere, misure prima e dopo, `npm test` e `npm run build`, aggiorna `REALISMO-TAPPE.md` e fermati.

### 9.5 Limiti
- Il confronto usa una schermata salvata nel progetto: non ho riprovato il gioco in movimento, su TV o telefono.
- Anche il video ha volti un po' artificiali: in un browser il fotorealismo pieno non è garantito.
