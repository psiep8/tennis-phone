# Crediti degli asset di terze parti

Tutti gli asset elencati qui sono rilasciati con licenza **CC0 1.0** (pubblico dominio) tranne quelli marcati **CC BY**: per quelli la licenza richiede di citare autore e fonte (basta questa pagina). I modelli Mint sono generati con AI e pubblicati come CC0 da Mint. I crediti sono riportati anche per gli asset CC0, per trasparenza.

Tutti i modelli qui sotto sono stati ricompressi nella dieta S4 (24/12): meshopt + quantizzazione (gltfpack), texture WebP 512–1024 px, mesh decimate (i triangoli indicati nelle note sono quelli dei file originali; dopo la dieta i GLB in `public/models` pesano in tutto circa 10 MB). I file non più caricati dal gioco sono stati tolti dalle tabelle; le sezioni storiche più sotto ricordano ancora qualche file poi rimosso (`pieces/`, `net/`, `stands/`, `arena/`).

## Personaggi

| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche fatte |
| --- | --- | --- | --- | --- |
| `public/models/player.glb` | Teenager (rigged) | Grab3D — https://grab3d.com/models/characters/teen-character/ | CC0 1.0 | Giocatore con maglietta, pantaloncini, calze e scarpe da ginnastica; mesh semplificata (300k → 50k triangoli), texture ridotte a 1024 px WebP, clip walk/run rimosse, scheletro (24 ossa, stessi nomi) guidato dal codice |
| `public/models/opponent.glb` | Female Athlete (rigged) | Grab3D — https://grab3d.com/models/characters/female-athlete/ | CC0 1.0 | Mesh semplificata (490k → 61k triangoli), texture ridotte a 1024 px WebP, clip walk/run rimosse, scheletro guidato dal codice |
| `public/models/characters/man-in-tshirt.glb` | Man in T-Shirt (rigged) | Grab3D — https://grab3d.com/models/characters/man-in-t-shirt/ | CC0 1.0 | F10, modello «Uomo in maglietta» del creatore: maglietta grigia, jeans blu, sneakers. 300k → 9k triangoli, texture 432 px WebP, meshopt + quantizzazione, animazioni walk/run rimosse, stesse 24 ossa del gioco (0,20 MB) |
| `public/models/characters/boxer.glb` | Boxer (rigged) | Grab3D — https://grab3d.com/models/characters/boxer/ | CC0 1.0 | F10, modello «Pugile» del creatore: pantaloncini rossi, fasce e scarpe rosse. 300k → 9k triangoli, texture 432 px WebP, meshopt + quantizzazione, animazioni rimosse, stesse 24 ossa (0,21 MB) |
| `public/models/characters/teen-girl.glb` | Teen Girl (rigged) | Grab3D — https://grab3d.com/models/characters/teen-girl/ | CC0 1.0 | F10, modello «Ragazza in felpa» del creatore: felpa verde salvia, pantaloni cargo grigi, sneakers, zaino. 300k → 9k triangoli, texture 432 px WebP, meshopt + quantizzazione, animazioni rimosse, stesse 24 ossa (0,25 MB) |
| `public/models/characters/woman-in-sweater.glb` | Woman in Sweater (rigged) | Grab3D — https://grab3d.com/models/characters/woman-in-sweater/ | CC0 1.0 | F10, modello «Donna in maglione» del creatore: maglione giallo senape a trecce, jeans blu, sneakers bianche, capelli ricci raccolti. 300k → 18k triangoli, texture 432 px WebP, meshopt + quantizzazione, animazioni rimosse, stesse 24 ossa (0,44 MB) |

### Valutati e non usati (F10, 24/12)

| Modello | Autore / fonte | Licenza | Perché non è in gioco |
| --- | --- | --- | --- |
| Universal Base Characters [Standard] (2 corpi FullBody Superhero uomo/donna + 8 acconciature, glTF/FBX, 128 MB) | Quaternius — https://quaternius.itch.io/universal-base-characters (pagina: https://quaternius.com/packs/universalbasecharacters.html) | CC0 1.0 | Scaricato il 24/12 e scartato: stile cartoon; nella versione Standard gratis ci sono solo 2 corpi in mutande, senza Regular/Teen e senza vestiti; scheletro stile Unreal (`root`, `pelvis`, `upperarm_l`, ...) diverso dalle 24 ossa del gioco; 14–15 mila triangoli per corpo più texture 1–4 MB l'una. Nessun file è stato copiato in `public/models` né nel progetto. |
| Mens Tennis Uniforms Set1 e Womens Tennis Uniforms Set1 (Paradoox Studio / paradoox-fashion, 16,5k e 19k poligoni, GLTF/FBX/BLEND, texture 4K) | CGTrader — https://www.cgtrader.com/free-3d-models/character/clothing/mens-tennis-uniforms-set1 e https://www.cgtrader.com/free-3d-models/character/clothing/womens-tennis-uniforms-set1 | **Royalty Free License (no AI)** — non open source | Valutati il 24/12 e non usati: licenza CGTrader Royalty Free (non CC0/CC BY, non si può ridistribuire il modello), download solo con account CGTrader (il sito blocca gli scaricatori automatici), e sono vestiti **statici senza scheletro**: per metterli su un personaggio servirebbe Blender per agganciarli alle 24 ossa e nascondere i vestiti già dipinti nel corpo Grab3D. Nessun file è stato scaricato né copiato nel progetto. |

## Mani articolate (A1, 24/12)

| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche fatte |
| --- | --- | --- | --- | --- |
| `public/models/characters/hands.glb` | Female Hand Pair Rigged (All-Quad PBR) | Rogue Developer — https://sketchfab.com/3d-models/female-hand-pair-rigged-all-quad-pbr-38194bb6ddf842d58c9f3d3894ca5fc3 | **CC BY 4.0** — "Female Hand Pair Rigged (All-Quad PBR)" by Rogue Developer | Coppia di mani (destra e sinistra) con scheletro delle dita delle mani, 89 KB, ricavata con `tools/hands/build_hands.py`: normalizzata (mano lunga 0,19 m dal polso alla punta del medio), posa di presa cotta nelle ossa delle dita (A1: attorno a un manico tondo di 3,5 cm; A2: ricalcolata attorno al manico a 8 facce della racchetta, apotema 1,62 cm, destra risolta e sinistra specchiata), texture WebP ridotte. Il file GLB non è cambiato in A2 (solo le rotazioni delle ossa in `src/render/grip.ts`). In gioco le mani si agganciano agli ossi `RightHand`/`LeftHand` dei 6 personaggi (`src/render/hands.ts`) e stringono il manico della racchetta GLB; i vecchi poligoni delle mani dei personaggi non vengono disegnati. |

## Palline da tennis

| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche fatte |
| --- | --- | --- | --- | --- |
| `public/models/balls/ball-grab3d.glb` | Tennis Ball | Grab3D — https://grab3d.com/models/sports/tennis-ball | CC0 1.0 | Texture 1024 WebP; in gioco viene ricentrata e scalata a 0,12 m. `?palla=grab3d` |
| `public/models/balls/ball-mint67.glb` | Tennis ball 67 mm | Mint — https://mint.gg/examples/free-model-options/tennis-ball-67mm.glb | CC0 1.0 | Texture 1024 WebP; ricentrata e scalata a runtime. Attivabile con `?palla=mint67` |
| `public/models/balls/ball-3dassets.glb` | Tennis Ball (low poly) | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-tennis-ball-0f02a733 | CC0 1.0 | Nessuna. Attivabile con `?palla=3dassets` |

## Racchette

Tutte le racchette giocabili sono state normalizzate fuori dal gioco (impugnatura a y = 0, lunghezza 0,685 m, piatto corde lungo Z) e ricompresse in WebP 1024; in gioco l'impugnatura sta nel palmo della mano articolata (socket `gripSocketR/L`, tappa A1) e il centro della testa cade sul punto di contatto del colpo. Dalla tappa A1 il gioco usa solo racchette GLB reali: non c'è più una racchetta disegnata dal codice.

| File nel progetto | Modello | Autore / fonte | Licenza | Note |
| --- | --- | --- | --- | --- |
| `public/models/rackets/racket-grab3d.glb` | Tennis Racket (azzurra, corde gialle) | Grab3D — https://grab3d.com/models/sports/tennis-racket | CC0 1.0 | 12.888 triangoli. `?racchetta=grab3d` |
| `public/models/rackets/racket-mint.glb` | Tennis Racket (nera/rossa) | Mint — https://mint.gg/free-3d-models/tennis-racket | CC0 1.0 | 19.956 triangoli. `?racchetta=mint` |
| `public/models/rackets/racket-mint-cartoon.glb` | Cartoon Tennis Racket | Mint — https://mint.gg/free-3d-models/cartoon-tennis-racket | CC0 1.0 | 19.260 triangoli. `?racchetta=mint-cartoon`, `?avversaria=mint-cartoon` |
| `public/models/rackets/racket-vinish.glb` | Tennis Racket (nera/lime) | vinish.dev — https://vinish.dev/free-3d-models/tennis-and-racket-sports | **CC BY 4.0** — "Tennis Racket" by vinish.dev | 2.594 triangoli. `?racchetta=vinish` |
| `public/models/rackets/racket-3dassets.glb` | Tennis Racket (low poly) | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-tennis-racket-ba639ca5 | CC0 1.0 | 520 triangoli. Ruotata di 180° e riposizionata (era con la testa in basso e spostata). `?racchetta=3dassets` |
| `public/models/rackets/racket-polypizza.glb` | Tennis racket (arancione) | Poly by Google, via Poly Pizza — https://poly.pizza/m/72XCHXgHlg7 | **CC BY 3.0** — "Tennis racket" by Poly by Google | 3.136 triangoli. `?racchetta=polypizza` |

Altre racchette CC BY 4.0 di qualità disponibili su Sketchfab (richiedono un account Sketchfab per il download, non incluse): "Tennis Racket" di olifta.animator (74,9k triangoli), "Tennis Racket" di rhcreations (4,6k), "Tennis racket" di noxygrimm (18,5k), "Tennis Racket & Ball" di gozdemrl (8,7k). Vedi `docs/STADI-E-REPLAY.md`.

## Sedia arbitro

| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche fatte |
| --- | --- | --- | --- | --- |
| `public/models/umpire-chair/chair-mint.glb` | Tennis Umpire Chair | Mint — https://mint.gg/free-3d-models/tennis-umpire-chair | CC0 1.0 | Texture 1024 WebP, scalata a 2,35 m, messa a lato del palo rete. **In gioco** come sedia dell'Arena antica (tinta calda), del Club del giardino (verde naturale) e del Palazzetto (tinta grafite); `?sedia=mint` la forza in ogni stadio |

## Kit di partenza per stadi e pubblico (non ancora in gioco)

| File nel progetto | Modello | Autore / fonte | Licenza | Note |
| --- | --- | --- | --- | --- |
| `public/models/stadium/scoreboard-3dassets.glb` | Court Scoreboard | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-court-scoreboard-b636b534 | CC0 1.0 | 156 triangoli. **In gioco**: tabellone segnapunti alto 3 m, su un palo dietro la tribuna di fondo (outdoor) o sulla parete di fondo della sala (indoor), rivolto verso il campo |
| `public/models/stadium/stand-vinish-stadium-floodlight-tower.glb` | Stadium Floodlight Tower | vinish.dev — https://vinish.dev/free-3d-models/stadiums-and-arenas | **CC BY 4.0** — "Stadium Floodlight Tower" by vinish.dev | 7.329 triangoli, 45,8 m. **In gioco**: 4 torri faro alte 27 m agli angoli dello stadio, lampade rivolte al campo, disegnate a istanza (solo outdoor; in indoor la sala ha le strisce di luce sul soffitto) |

## Sketchfab (scaricati con il token dell'utente, tutti CC BY 4.0)

La licenza "CC Attribution" di Sketchfab corrisponde a **CC BY 4.0**: si possono usare e modificare citando autore e fonte (basta questa pagina). Tutti i file sono stati ricompressi (texture WebP 1024, mesh semplificate dove indicato); le racchette e la sedia sono state normalizzate (impugnatura/piedi a terra, misure reali). Dopo il controllo visivo in anteprima, tre racchette Sketchfab (olifta, zoinks, bull) sono state ruotate di 180° perché la testa era in basso e l'impugnatura in alto.

### Palline
| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche |
| --- | --- | --- | --- | --- |
| `public/models/balls/ball-sf-arman.glb` | Tennis Ball | Arman.Abgaryan — https://sketchfab.com/3d-models/8f1cbc19dc414ad89097eabe063ada88 | CC BY 4.0 | Da 1.277.630 a 25.295 triangoli, texture 512 WebP. `?palla=sf-arman` |
| `public/models/balls/ball-sf-cecile.glb` | tennisball | Cécile Amstad — https://sketchfab.com/3d-models/83915826ee2d4fb79a6a28ee8ea4d0dc | CC BY 4.0 | 11.430 triangoli, texture WebP. **Predefinita** (`?palla=sf-cecile`). 24/12 (A1): texture ricompresse (WebP 1024, 1024 e 256 px), il file scende da 508 KB a 146 KB per lasciare spazio a `hands.glb` senza alzare il limite di peso |
| `public/models/balls/ball-sf-tentrox.glb` | Tennis Ball | Tentrox — https://sketchfab.com/3d-models/edc344dcc65440ea97b5eae84f1957a4 | CC BY 4.0 | 1.520 triangoli, texture WebP. `?palla=sf-tentrox` |
| `public/models/balls/ball-sf-simple.glb` | Simple Tennis Ball | photogrammetryblender3D — https://sketchfab.com/3d-models/1d1deedefdfe47e9835f0703957e576e | CC BY 4.0 | 1.600 triangoli. `?palla=sf-simple` |

### Racchette
| File nel progetto | Modello | Autore / fonte | Licenza | Triangoli / ID |
| --- | --- | --- | --- | --- |
| `public/models/rackets/racket-sf-olifta.glb` | Tennis Racket | olifta.animator — https://sketchfab.com/3d-models/edeedfedaabe4ef0b978ec4b319b4fca | CC BY 4.0 | 74.936 → 38.518. Ruotata di 180° (testa in basso). `?racchetta=sf-olifta` |
| `public/models/rackets/racket-sf-yanez.glb` | Tennis Racket | Yanez Designs — https://sketchfab.com/3d-models/c314dcce06ba488ca624957f579b8196 | CC BY 4.0 | 16.294. **In gioco**: racchetta del giocatore e dell'anteprima del creatore (`?racchetta=sf-yanez`); il telaio (materiale `02_-_Default`) viene ricolorato col colore scelto nel creatore. Anche telaio ricolorabile per `racket-vinish.glb` (`Frame_Lime`), `racket-sf-turtlemode.glb` (`MainPlasticMat`), `racket-sf-olifta.glb` (`material`) |
| `public/models/rackets/racket-sf-zoinks.glb` | Tennis Racket | Zoinks360 — https://sketchfab.com/3d-models/0825c82b87644a16a4852a40528b8c01 | CC BY 4.0 | 7.305. Ruotata di 180° (testa in basso). `?racchetta=sf-zoinks` |
| `public/models/rackets/racket-sf-rhcreations.glb` | Tennis Racket | rhcreations — https://sketchfab.com/3d-models/2204bf0424494174be995416891dcd13 | CC BY 4.0 | 2.881. **Predefinita dell'avversaria** (`?racchetta=sf-rhcreations`, `?avversaria=sf-rhcreations`) |
| `public/models/rackets/racket-sf-jakob.glb` | Tennis Racquet | Jakob Henerey — https://sketchfab.com/3d-models/8145070b505c4d16aff1c46b026c3cd3 | CC BY 4.0 | 3.559. `?racchetta=sf-jakob` |
| `public/models/rackets/racket-sf-turtlemode.glb` | Tennis racket | turtlemode — https://sketchfab.com/3d-models/a79f01ba56774f61bbe5a3196e2d7cf4 | CC BY 4.0 | 1.932. `?racchetta=sf-turtlemode` |
| `public/models/rackets/racket-sf-bull.glb` | Racket | Bull — https://sketchfab.com/3d-models/7523bb40c8f04b8a978323e4f1277f39 | CC BY 4.0 | 1.108. Ruotata di 180° (testa in basso); testa molto grande (41 cm), aspetto da pala. `?racchetta=sf-bull` |

### Sedia arbitro
| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche |
| --- | --- | --- | --- | --- |
| `public/models/umpire-chair/chair-sf.glb` | umpire chair | Batrish — https://sketchfab.com/3d-models/e5b3666377ad45f4b45bf18ec2874e76 | CC BY 4.0 | 536 triangoli, texture WebP; normalizzata a 2,48 m con i piedi a terra. **In gioco** come sedia del Grande catino (blu, con il piccolo tetto parasole); `?sedia=sketchfab` la forza in ogni stadio |

### Kit stadi, campi e pubblico
| File nel progetto | Modello | Autore / fonte | Licenza | Note |
| --- | --- | --- | --- | --- |
| ~~`spectator-sf-girl.glb`~~ | Spectator Girl Free | Ilya.Anchouz.Danilov — https://sketchfab.com/3d-models/6882f8b3a9f74180bbb3575c0949898e | CC BY 4.0 | **Rimossa** (22/12): sostituita da persone realistiche, vedi sotto |
| `public/models/people/sophia.glb` | Sophia Animated 003 - Animated 3D Woman | Renderpeople — https://sketchfab.com/3d-models/dc448c3be0e74f96a55fb475a13433cf | CC BY 4.0 | 16.475 → 14.485 triangoli, texture 1024 WebP, 1 animazione (idle). **In gioco**: 12 spettatrici realistiche animate sulle tribune, alte 1,66 m |
| `public/models/people/nathan.glb` | Nathan Animated 003 - Walking 3D Man | Renderpeople — https://sketchfab.com/3d-models/143a2b1ea5eb4385ae90a73657aca3bc | CC BY 4.0 | 21.506 → 19.458 triangoli, texture 1024 WebP. **In gioco**: 8 spettatori realistici, ognuno congelato in un punto diverso del ciclo di cammino (pose diverse), alti 1,78 m |
| ~~`public/models/people/crowd.glb`~~ | Low Detail Animated Crowd | Shahriar Shahrabi — https://sketchfab.com/3d-models/4fe76fdec12d456f9b0db06b45cc53d6 | CC BY 4.0 | **Rimossa** (22/12, terzo blocco): il pubblico è fatto solo di persone realistiche, vedi sotto |
| `public/models/crowd/atlas.webp` | Atlante foto del pubblico (fatto da noi, 23/12) | ricavato dalle scansioni restore50 già elencate (`people/seated.glb`, `windowpane.glb`, `phone.glb`, `leather.glb`) — https://sketchfab.com/restore50 | CC BY 4.0 | 1024×960, 12 celle 256×320 (4 persone sedute × 3 angoli: −23°, 0°, +23°), sfondo trasparente; disegnato con three.js e impaginato con sharp. **In gioco**: cartoncini del pubblico (`src/render/crowd.ts`), una chiamata di disegno per tutto il pubblico |
| ~~`public/models/stadium/canopy-sf.glb`~~ | TC-GA1S Gull-Wing Arched Tennis Court Canopy | Jutent Tensile Structure — https://sketchfab.com/3d-models/b866d88af91a4b5eb0b01f4db6abfde9 | CC BY 4.0 | 42.139 triangoli. **Rimosso** (22/12, terzo blocco): dietro gli spalti non ci sono più altri campi né spazi inutili |
| `public/models/stadium/umpire-figure-sf.glb` | Umpire | kurtkz — https://sketchfab.com/3d-models/6d4a3a0e3f78452dab0cffbff3bc69d9 | CC BY 4.0 | 2.498 triangoli. **In gioco** in piedi accanto alla sedia arbitro. Modifica: braccia abbassate lungo i fianchi (il modello era in posa a T; vertici delle braccia ruotati attorno alle spalle, normali aggiornate) |

### Persone e terreno naturale (22/12)
| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche |
| --- | --- | --- | --- | --- |
| `public/models/people/sophia.glb` | Sophia Animated 003 - Animated 3D Woman | Renderpeople — https://sketchfab.com/3d-models/dc448c3be0e74f96a55fb475a13433cf | CC BY 4.0 | Scansione reale animata: 14.485 triangoli, texture 1024 WebP. Vedi sopra, sezione persone |
| `public/models/people/nathan.glb` | Nathan Animated 003 - Walking 3D Man | Renderpeople — https://sketchfab.com/3d-models/143a2b1ea5eb4385ae90a73657aca3bc | CC BY 4.0 | 19.458 triangoli, texture 1024 WebP. Vedi sopra |
| ~~`public/models/nature/grass-pack.glb`~~ | Grass pack (lowpoly, game-ready) | LOLIPOP (@lolipop_1707) — https://sketchfab.com/3d-models/422f42f618d342c6958b02613dc57403 | CC BY 4.0 | **Rimosso** (22/12, quinto blocco): l'erba piatta con ciuffi solo ai lati non bastava; sostituito dal terreno fotografico Poly Haven, vedi sotto |
| ~~`public/models/nature/grass-tuft.glb`~~ | Tuft of grass from Poly by Google | IronEqual (Poly by Google) — https://sketchfab.com/3d-models/5c0ea9bd09d244fbb1b58fc6d47e81a7 | CC BY 4.0 | **Rimosso** (22/12, quinto blocco): sostituito dai ciuffi fotografici `grass-tufts.glb`, vedi sotto |
| ~~`public/models/nature/clay-soil.glb`~~ | Moist clayey soil full of straw | Tijerín Art Studio — https://sketchfab.com/3d-models/9dd25876ea8e4f7b9ca5863ebd75092a | CC BY 4.0 | **Rimosso** (22/12, quinto blocco): i dischi di terra sembravano buchi nel campo; sostituito dal terreno fotografico Poly Haven, vedi sotto |

### Terreno fotografato Poly Haven (22/12, quinto blocco)

Tutti **CC0 1.0** (pubblico dominio), da https://polyhaven.com — gli unici asset nativi GLB con photoscans PBR del terreno. Scaricati con l'API pubblica di Poly Haven, ricostruiti come piani 2 × 2 m con sole texture (nessuna mesh inutile) e ricompressi in WebP: base color 2048 px, normal 1024 px, arm (occlusione/rugosità/metallo) 1024 px.

| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche / uso |
| --- | --- | --- | --- | --- |
| `public/models/nature/ground-clay.glb` | Red Sand (Tappa 4, 26/12: prima era Red Dirt Mud 01, Rob Tuytel) | Rohit Seervi — https://polyhaven.com/a/red_sand | CC0 1.0 | Sabbia rossa fine fotografata con impronte e tracce (scan 3 m), JPG 2K di Poly Haven ridotti a WebP (colore 2048, normali 1024, ARM 1024) e impacchettati in un piano 2 × 2 m da `tools/build_ground.py`. **In gioco (solo terra)**: ripetuto ogni 2,4 m su tutto il terreno: campo spazzato (tinta mattone), bordo e terreno esterno (più scuri), con mappe normal e rugosità; sopra, overlay trasparente con righe, strisce rastrellate e zone consumate, più 560 granelli 3D |
| `public/models/nature/ground-lawn.glb` | Leafy Grass | Charlotte Baglioni — https://polyhaven.com/a/leafy_grass | CC0 1.0 | Prato vero fotografato con trifoglio e fili secchi (scan 2 m). **In gioco (solo erba)**: piano 2 × 2 m ripetuto ogni 2 m su campo (verde tagliato) e prato esterno (verde scuro), con mappe normal e rugosità; sopra, overlay con strisce di taglio, zone consumate alle basi e righe bianche |
| `public/models/nature/pine-tree-a.glb`, `pine-tree-b.glb` | Pini del Circolo dei Pini (Tappa 4): preset «Pine Large» e «Pine Medium» generati con **EZ-Tree** (Daniel Greenheck, https://github.com/dgreenheck/ez-tree, licenza MIT), texture delle foglie del progetto EZ-Tree (MIT), corteccia da ambientCG Bark001–Bark015 (CC0, vedi `LICENSE.md` del progetto). Esportati in GLB con `tools/ez-export.mjs` (dal sito EZ-Tree in Edge headless), PNG 2K → WebP 1024 con `tools/glb-webp.py` (0,91 MB), geometria compressa con `gltfpack` (meshopt): 19.392 triangoli e 1,17 / 1,20 MB per albero. **In gioco (solo terra)**: 17 pini in `src/render/pines.ts`, `InstancedMesh` per tronchi e foglie, ombre vere sulla terra | EZ-Tree: Daniel Greenheck — https://github.com/dgreenheck/ez-tree | **MIT** (codice e texture delle foglie); corteccia **CC0 1.0** (ambientCG) |
| `public/models/nature/grass-tufts.glb` | Grass Medium 01 (solo le texture) | Rob Tuytel (fotografia), Rico Cilliers (modello) — https://polyhaven.com/a/grass_medium_01 | CC0 1.0 | Atlante 1024 RGBA 2 × 2 ritagliato dall'atlante del ciuffo (4 ciuffi: 3 corti + 1 di fili lunghi), RGB riempito sotto il trasparente e schiarito per non annerire con i mipmap. **In gioco (solo erba)**: 4 mesh a croce (4 piani × 2 facce, 16 triangoli, normali verso l'alto), circa 15.000 istanze via `InstancedMesh`: ~8.300 ciuffi corti sul campo (diradati nelle zone consumate) + 1.600 lungo le righe, 4.200 sul bordo, 800 fili lunghi sul prato esterno |

### Tennis Arena (22/12, secondo blocco)

### Tribune e spalti (22/12, terzo blocco)

Tutti i modelli sono usati in modo diverso in ogni venue: vedi `docs/ASSETS.md`. Il fronte di ogni tribuna (il lato basso con i sedili) viene trovato da una mappa di altezza del modello (`detectFacing` in `src/render/stands.ts`): la rotazione è `yaw − atan2(fx, fz)` e lunghezza/profondità sono misurate perpendicolarmente e lungo il fronte, così ogni tribuna guarda il campo. I modelli iyaroslavm, lifty e Fridqeir vengono ricolorati in codice clonando i materiali: seggiolini (`PlasticRAL3018`) e telaio (`MetalPaint…`, senza la texture RAL originale) ricevono il colore della venue.

### Persone realistiche (22/12, terzo blocco)
| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche |
| --- | --- | --- | --- | --- |
| ~~`public/models/people/mei.glb`~~ | Mei Posed 001 - Female Walking Business Model | Renderpeople — https://sketchfab.com/3d-models/07f308b81bc045c8917104a72ce2ffe4 | CC BY 4.0 | **Rimossa** (22/12, quarto blocco): materiale unlit che in gioco rendeva il corpo quasi bianco; sostituita dalle scansioni restore50 |
| `public/models/people/dennis.glb` | Dennis Posed 004 - Male Standing Business Model | Renderpeople — https://sketchfab.com/3d-models/e211ffd52a96416e89c0cc415a388d61 | CC BY 4.0 | 99.964 → ~12.000 triangoli, texture 1024 WebP. **In gioco**: 2 spettatori per venue |
| `public/models/people/fabienne.glb` | Fabienne & Percy 001 - Mother and Child | Renderpeople — https://sketchfab.com/3d-models/8c9bfd4fb8a444b3a42a4fc31935a2fb | CC BY 4.0 | 199.850 → ~39.000 triangoli, texture 1024 WebP. **In gioco**: 2 mamme con bimbo in braccio per venue |
| ~~`public/models/people/elderly.glb`~~ | An Elderly Man | BELAZ — https://sketchfab.com/3d-models/60cca77799e249e39ef53e3112baa4a7 | CC BY 4.0 | **Rimosso** (22/12, quarto blocco): materiali senza texture (erano in `KHR_materials_pbrSpecularGlossiness`, non esportato) → in gioco appariva bianco; sostituito dalle scansioni restore50 |

#### Scansioni restore50 dalla collezione Body Scans di bonku (22/12, quarto blocco)

Collezione: https://sketchfab.com/bonku/collections/body-scans-622d050296f5403198f245f025d41481 — autore **restore50** (https://sketchfab.com/restore50), licenza **CC BY 4.0**. Scansioni fotogrammetriche di persone vere con vestiti e pelle fotografati: normalizzate a 1,9 m (2,0 per la coppia), semplificate a 12–14 mila triangoli, una texture base color 1024 WebP (il bagliore emissivo e le mappe normal/roughness originali sono stati tolti; la texture del colore è quella base). Tutte in gioco nel pubblico (2–3 copie ciascuna, 21 persone su 32 per venue):

| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche / uso |
| --- | --- | --- | --- | --- |
| `public/models/people/cane.glb` | Cane and Confidence | restore50 — https://sketchfab.com/3d-models/ff15dd6423504e0d8b799e12ed5f2244 | CC BY 4.0 | 233.748 → 12.000 triangoli. Anziano con bastone bianco e occhiali scuri, in piedi |
| `public/models/people/seated.glb` | Seated Gentleman in Suede Jacket | restore50 — https://sketchfab.com/3d-models/8b1101c090d4454caf9f311b3c008946 | CC BY 4.0 | 350.198 → 12.000 triangoli. Signore in giacca scamosciata, seduto (abbassato di 0,44 m per stare sul seggiolino) |
| `public/models/people/burgundy.glb` | Hotel Staff in Burgundy | restore50 — https://sketchfab.com/3d-models/84cf7de032964017890b5071e70c4108 | CC BY 4.0 | 277.394 → 14.293 triangoli. Cameriere in gilet bordeaux |
| `public/models/people/denim.glb` | Casual Denim Layered Look | restore50 — https://sketchfab.com/3d-models/f4a0825fb0e64d7998b7b669bf0dea79 | CC BY 4.0 | 267.096 → 12.000 triangoli. Giacca di jeans e camicia a quadri |
| `public/models/people/windowpane.glb` | Windowpane Confidence | restore50 — https://sketchfab.com/3d-models/910b329f69114830b757ab85a9b141af | CC BY 4.0 | 320.874 → 13.784 triangoli. Abito a quadri, seduto a gambe incrociate |
| `public/models/people/casual.glb` | Casual Confidence | restore50 — https://sketchfab.com/3d-models/3f528cdae58c4cd2a1d6e86e5cf6338d | CC BY 4.0 | 313.596 → 13.834 triangoli. Giacca di pelle nera e t-shirt bianca |
| `public/models/people/phone.glb` | Focused on the Phone | restore50 — https://sketchfab.com/3d-models/511b3ff5093c424e8c2456ecfc5dc69b | CC BY 4.0 | 295.529 → 12.000 triangoli. Seduto con un ginocchio alzato, guarda il telefono |
| `public/models/people/stride.glb` | Stride Forward | restore50 — https://sketchfab.com/3d-models/adfa2206a63d4dae8b7f8b8ca1922e66 | CC BY 4.0 | 282.505 → 13.516 triangoli. Uomo che cammina in pantaloncini |
| `public/models/people/groom.glb` | Groom in a Grey Suit | restore50 — https://sketchfab.com/3d-models/87543da8744447768b1ff9aae00c1165 | CC BY 4.0 | 169.914 → 11.999 triangoli. Abito grigio con fiore all'occhiello |
| `public/models/people/leather.glb` | Leather Jacket Portrait | restore50 — https://sketchfab.com/3d-models/e4b6a08211c746fe932e0d5041d28812 | CC BY 4.0 | 260.744 → 12.000 triangoli. Giacca di pelle marrone, seduto a gambe incrociate |
| `public/models/people/hands.glb` | Holding Hands on a Casual Walk | restore50 — https://sketchfab.com/3d-models/6853d534e6a440c2b1c00d5e40fc468a | CC BY 4.0 | 415.813 → 14.264 triangoli. Coppia che cammina tenendosi per mano |

Scartati dopo il controllo visivo: `character boy #1/#2` di BELAZ (stile anime), `old russian` (in mutande) e `oldcoat` (posa a T).

Altri tre link forniti lo stesso giorno e non usati: **TennisGameAssets** (TGamesAssets, https://sketchfab.com/3d-models/8d63d3a78d354316bf65ffee4b8eff06) ha licenza "Editorial" e non è scaricabile; **Tennis Props - PolyPack** (alstrainfinite, https://sketchfab.com/3d-models/5ff1ba02828f4ce6b11565881f7eb288) non è scaricabile e non dichiara una licenza; **Tennis Court** (spark-games, https://sketchfab.com/3d-models/58a30dc8f68843fb9b42e644e040919d) era già stato scaricato in precedenza come `court-sf-spark.glb` (archivio, non in gioco).

Scaricati e **non** importati perché troppo pesanti anche dopo la compressione: Tennis Bag (nastimafia, 430k triangoli, 11,7 MB), Tennis Ball (amhyde, 10,9 MB), Realistic Tennis Racket and Ball (ronildo.facanha, 36 MB), local.yany, Tennis Arena (xabokhlo). Estadio Parque Roca (A1905), all'inizio scartato, è poi entrato in gioco nel sesto blocco come tralicci e sedie a bordo campo (vedi sotto).

### Spalti deframmentati da 5 stadi Sketchfab (22/12, sesto blocco)

Richiesta: ritagliare dai 5 modelli indicati **solo gli spalti** (seggiolini, gradoni, ringhiere; niente canopia, tetto o pareti), usare pezzi di entrambi gli anelli di tutte le venue per riempire i 4 campi (ogni lato coperto) cambiando i colori, e aggiungere paesaggi lontani offuscati dalla nebbia per i campi non in cemento. Tutti i modelli sono **CC BY 4.0**; nessun logo o marchio, solo geometrie degli spalti. Ritaglio con `cut.mjs`: piano di taglio, weld, semplificazione meshoptimizer, texture WebP 512, ruoli materiale `seats` / `frame` / `rail` (ricolorati in codice).

| Modello sorgente | Autore / fonte | Licenza | Da cosa è stato ricavato (solo spalti) |
| --- | --- | --- | --- |
| Estadio Parque Roca (1,33 M triangoli, 78 MB) | A1905 — https://sketchfab.com/3d-models/35eff25bb57f4cf1b8209e6fd2abc164 | CC BY 4.0 | `roca-frame.glb` (traliccio d'acciaio, 2.244 triangoli). Canopia, travi e campo scartati. Scartato anche `roca-chairs.glb` (616 triangoli): il ritaglio credeva di prendere una fila di sedie a bordo campo, ma era una fila di cunei triangolari; tolto dal gioco il 22/12 |
| UFC MMA Octogon Stadium v.2. model (2,90 M triangoli, 108 MB) | migueltaran — https://sketchfab.com/3d-models/e5760405f04d49008fc99c0eceae7401 | CC BY 4.0 | `ufc-grand.glb` (gradinata ripida d'angolo dell'anello inferiore, 9.897), `ufc-upper.glb` (fila dell'anello superiore, 6.159), `ufc-floor.glb` (sedie a terra, 5.238). Anello inferiore intero e ringhiere scartati |
| Soccer Stadium (399 k triangoli, 44 MB, unità in cm) | R-LAB — https://sketchfab.com/3d-models/61b7c6e3361b49b1a76c033ff40ea859 | CC BY 4.0 | `soccer-bowl.glb` (tribuna doppio anello visto da dietro con ringhiere, 12.553 + 2.010) e `soccer-corner.glb` (angolo curvo doppio anello, 9.896 + 1.073, materiali `seats` + `Rails`) |
| Sndoor Stadium (676 k triangoli, 42 MB) | NGUYENNGHIAKK — https://sketchfab.com/3d-models/6b205fde04a3473fa12f9b30be4f1470 | CC BY 4.0 | `sndoor-stand.glb` (blocco tribuna su due livelli con ringhiere: frame 4.925 + seats 7.015 + rail 56). Tetto e pareti esterne esclusi (taglio a `wy < 16`), testata scartata dopo la prova |
| Houston Rockets Basketball Stadium (143 k triangoli, 9 MB) | alplaleli — https://sketchfab.com/3d-models/b341e223883c43b98d0671bed1dd9670 | CC BY 4.0 | `hou-stand-a.glb` (blocco sedute impilate, 10.344) e `hou-stand-b.glb` (blocco opposto, 9.983) dai 24 blocchi di sedute. Nessun logo |

Pezzi in gioco (9 file in `public/models/pieces/`, 2,4 MB in totale) e dove sono messi (`src/render/stands.ts`):

| File | Pezzo | Triangoli | In gioco |
| --- | --- | --- | --- |
| `soccer-bowl.glb` | tribuna doppio anello con ringhiere | 14.563 | terra, lato −x dietro il campo (temp. crema, telaio rosso mattone); indoor, lato +z a destra (blu, telaio antracite) |
| `soccer-corner.glb` | angolo curvo doppio anello | 10.969 | terra, angolo −x/+z (crema/rosso); indoor, lato +z a sinistra (blu/antracite); erba, angolo −x/−z (verde/bianco) |
| `ufc-grand.glb` | gradinata ripida d'angolo | 9.897 | outdoor, fondo −x dentro l'anello (grigio ardesia); terra, angolo −x/−z (bronzo scuro) |
| `ufc-upper.glb` | fila dell'anello superiore | 6.159 | terra, angolo +x/−z (bronzo); erba, fondo −x (telaio bianco, sedili crema) |
| `ufc-floor.glb` | sedie a terra | 5.238 | indoor, lato −z a destra (blu) |
| `sndoor-stand.glb` | blocco tribuna due livelli con ringhiere | 12.000 | indoor, lato −z a sinistra (blu/antracite, ringhiere argento); erba, angolo −x/+z (crema/bianco, ringhiere verdi) |
| `hou-stand-a.glb` | blocco sedute impilate | 10.344 | outdoor, lato +x (azzurro); terra, angolo +x/+z (verde acqua); erba, angolo +x/+z (verde acqua) |
| `hou-stand-b.glb` | blocco sedute impilate opposto | 9.983 | erba, angolo +x/−z (arancione) |
| `roca-frame.glb` | traliccio d'acciaio | 2.244 | terra, +z dietro le file (bronzo scuro); erba, +z dietro la quercia (verde scuro) |

#### Sfondi lontani per i campi non in cemento (22/12, sesto blocco, `public/models/backdrop/`)

Tutti CC BY 4.0, ottimizzati con `optg.mjs` (texture 1024):

| File in gioco | Modello | Autore / fonte | Licenza | Triangoli | Uso |
| --- | --- | --- | --- | --- | --- |
| `mountains.glb` | Mountain Range | MangoBuffalo9682 — https://sketchfab.com/3d-models/e4afc45b55134219811ba1228b39a21d | CC BY 4.0 | 780 | vette lontane (≈180 m) di terra e erba |
| `hills.glb` | The Hills | mhart — https://sketchfab.com/3d-models/6d7faf10658e44279da7356cbe749d56 | CC BY 4.0 | 8.192 | anello di colli a ≈120 m di terra e erba |
| `city-night.glb` | Low Poly Night City Building Skyline | 99.Miles — https://sketchfab.com/3d-models/b0035b8713b048bb8ddf311ee67c28c8 | CC BY 4.0 | 6.078 | skyline notturno fuori dalle finestre della sala indoor (finestre emissive accese) |
| `village.glb` | simple low poly village buildings | jeebs — https://sketchfab.com/3d-models/e38eae59fb714c9fa56e55f24298a566 | CC BY 4.0 | 36.128 | paese dietro gli spalti di terra e erba |
| `tree.glb` | Cypress Tree - Low Poly | Alan Zimmerman — https://sketchfab.com/3d-models/2c596282c551468ea6c6a129405e6b68 | CC BY 4.0 | 1.594 | alberi dietro gli spalti di terra e erba |

Scaricati e non usati: Terrain Low-poly PBR (MaX3Dd, https://sketchfab.com/3d-models/bd6ba272eb7b446ca103a0915f936d2a), il pezzo di testata di Sndoor (`sndoor-end`) e Stylized Clouds Pack - Vol 09 (PolyOne Studio, https://sketchfab.com/3d-models/d9c1ff67f80841c6b1d8229dca5495a5): le nuvole low-poly sembravano lastre spigolose, quindi sono state tolte e sostituite da nuvole morbide dipinte su canvas (sprite) in `src/render/backdrop.ts`.

### Arredo a bordo campo (22/12, nono blocco, `public/models/courtside/`)

Tutti CC BY 4.0, ottimizzati con `optg.mjs` (texture WebP 1024, semplificazione meshoptimizer; la fioriera, la palma e la monstera sono state alleggerite il 22/12 con `mysimp.mjs`: saldatura per sola posizione, semplificazione meshopt in due passate, vertici compattati — fioriera 43.192 → 18.074, palma 17.618 → 8.120, monstera 9.298 → 3.679; i due ragazzi usano la mappa base originale come albedo, l'emissiva nera viene tolta in codice):

| File in gioco | Modello | Autore / fonte | Licenza | Triangoli | Uso |
| --- | --- | --- | --- | --- | --- |
| `bench.glb` | Park Bench | DutraBR98 — https://sketchfab.com/3d-models/84426d6537ac4cdc837d602ccabe7036 | CC BY 4.0 | 16.000 | panchina in legno e ferro: 2 per venue (angoli +x/+z e −x/−z) |
| `umbrella.glb` | White outdoor Umbrella | Ngo.Phuoc.Truong — https://sketchfab.com/3d-models/d6c9705a4f8e421ea473196ab9910088 | CC BY 4.0 | 1.650 | ombrellone da giardino: 2 per venue, accanto alle panchine |
| `planter.glb` | Brutal outdoor concrete hexagon flower pot | matousekfoto — https://sketchfab.com/3d-models/e408169d3d3944f0a2e4488b3be25570 | CC BY 4.0 | 18.074 | fioriera esagonale in cemento: 2 per venue |
| `palm.glb` | [FREE] Dyspis Lutescens - Potted Palm | AllQuad — https://sketchfab.com/3d-models/92f75abd656049608248cf76a8c88136 | CC BY 4.0 | 8.120 | palma in vaso: 2 per venue |
| `monstera.glb` | Monstera Deliciosa Potted | Giora — https://sketchfab.com/3d-models/1ab9bf841df04c07b1819be596327629 | CC BY 4.0 | 3.679 | monstera in vaso: 2 per venue, dietro la sedia dell'arbitro |
| `camera.glb` | Studio Camera | GeniusPilot2016 — https://sketchfab.com/3d-models/5f1bcd2fdb3c41668a868357054f7203 | CC BY 4.0 | 12.176 | telecamera su cavalletto (corpo tinto grafite in codice): 1 per venue, angolo +x/−z |
| `ballkid-a.glb` | Kid Pointing to the Sky | restore50 — https://sketchfab.com/3d-models/bbaf700d91114bb7ba38692b5bf92e38 | CC BY 4.0 | 12.000 | raccattapalle che indica: al palo rete lato −z |
| `ballkid-b.glb` | Joyful Runner | restore50 — https://sketchfab.com/3d-models/bc7f80ac652345ed86d7b43f8d83f861 | CC BY 4.0 | 11.999 | raccattapalle di corsa: al palo rete lato +z |

Cartelli a bordo campo: disegnati in codice su canvas (`TENNIS`, `FAIR PLAY`), nessun marchio. Scaricati e scartati: Cafe umbrella with chairs (myhalchuk2000, https://sketchfab.com/3d-models/59328da272ba4aa1b814cd704047cc7d — bounding box nulla, modello rotto), CitrusTV Camera Model (gbradbury99, https://sketchfab.com/3d-models/c59303dfc78f480cbf10c2eceb825f20 — scansione con lastra di muro), Patio Umbrella (Andreea.Radion, https://sketchfab.com/3d-models/53f6b514220a4a6ea055c31e56ea4290 — 581 k facce, scartato per l'ombrellone bianco più pulito), Parasol Open Close (Sungebob, https://sketchfab.com/3d-models/8a7e221fcc434c2e8013a6466878a59b — aperto e chiuso insieme).

## Movimenti (motion capture, 23/12, `public/mocap/`)

File generati da `tools/mocap/build_clips.py` con `tools/mocap/bvh.py` (codice nostro, nessuna dipendenza oltre a numpy). I file BVH e glTF di origine non sono copiati nel progetto: gli script li leggono da cloni temporanei dei tre repository indicati.

| File in gioco | Contenuto | Fonte | Licenza | Obblighi / note |
| --- | --- | --- | --- | --- |
| `public/mocap/strokes.json` | 7 colpi: diritto, rovescio a una mano, rovescio a due mani, servizio, smash, volée di diritto e di rovescio (registrazioni `jgacosta_Derecha`, `astrejos_Reves`, `jarua_Reves`, `jgacosta_Servicio`, `jarua_Remate`, `jarua_VDerecha`, `jarua_VReves`) | **Tennis-MoCap** — https://github.com/jdpulgarin/Tennis-MoCap | **CC BY-SA 3.0** | Cita Pulgarin-Giraldo et al., 2017 (https://doi.org/10.1007/978-3-319-52277-7_38). Il file derivato `strokes.json` resta CC BY-SA 3.0. Nella cattura non ci sono marcatori di racchetta: la racchetta è ricostruita in codice da `RACKET_AT_CONTACT` e dal polso registrato |
| `public/mocap/gait.json` (camminata e corsetta indietro e laterale) | `walkBack`, `jogBack`, `walkRight`, `walkLeft`, `jogLeft`, `jogRight` | **100STYLE** di Ian Mason — https://ianxmason.github.io/100style/ ; cicli BVH ritagliati in **rcssmonitor-web** — https://github.com/hidehisaakiyama/rcssmonitor-web (`src/view/render3d/figures/models/`) | **CC BY 4.0** | Cita Ian Mason, 100STYLE. Da `rcssmonitor-web` sono presi solo i file BVH: il suo codice è GPL-3.0 e non è stato copiato |
| `public/mocap/gait.json` (camminata, corsa, scatto in avanti, attesa) | `walkFwd`, `jogFwd`, `sprintFwd`, `idle` | **Universal Animation Library** di Quaternius — https://quaternius.com/packs/universalanimationlibrary.html ; copia glTF https://github.com/J-Ponzo/gltf-universal-animation-library (`AnimationLibrary_Godot_Standard.gltf`) | **CC0 1.0** | Nessun obbligo di attribuzione (citato per cortesia) |

## Cieli HDRI e materiali PBR (24/12, tappa S4 §3.5)

Tutti **CC0 1.0** (nessun obbligo di attribuzione, citati per cortesia). Cieli in `public/sky/` (Radiance `.hdr` equirettangolari), texture in `public/textures/` (WebP 1024 px ricavati dai JPG 1K originali).

| File in gioco | Cosa | Fonte | Licenza |
| --- | --- | --- | --- |
| `public/sky/dusk.hdr` (1K, 1,46 MB) | Tramonto caldo sul lungomare cittadino del Grande catino, con velo di colore arancio-rosso in cielo (HDRI con paesaggio; 26/12: sostituisce Festival Island Dusk, tolto) | **Poly Haven** — The Sky Is On Fire, https://polyhaven.com/a/the_sky_is_on_fire (Greg Zaal; sfondo Rico Cilliers) | CC0 1.0 |
| `public/sky/afternoon.hdr` (2K, 5,76 MB) | Pomeriggio caldo su colline secche e lago del Circolo dei Pini, con velo dorato leggero in cielo (HDRI con paesaggio; Tappa 4, 26/12: sostituisce `sunset.hdr`, Belfast Sunset, tolto; 26/12 sera: luce e velo più caldi) | **Poly Haven** — Qwantani Late Afternoon, https://polyhaven.com/a/qwantani_late_afternoon | CC0 1.0 |
| `public/sky/day.hdr` (2K, 6,18 MB) | Cielo di mezzogiorno con cumuli bianchi sopra colline erbose del Club del giardino (HDRI con paesaggio; 26/12: sostituisce Kloofendal 43d Clear, tolto) | **Poly Haven** — Kloofendal 48d Partly Cloudy, https://polyhaven.com/a/kloofendal_48d_partly_cloudy (Greg Zaal) | CC0 1.0 |
| `public/sky/night.hdr` (1K) | Cielo notturno lunare del Palazzetto | **Poly Haven** — Qwantani Moonrise (Pure Sky), https://polyhaven.com/a/qwantani_moonrise_puresky | CC0 1.0 |
| `public/textures/concrete-color.webp`, `-normal.webp`, `-rough.webp` | Cemento: gradoni, muri, panche di pietra, grembiule dei due cementi | **ambientCG** — Concrete034 (1K-JPG), https://ambientcg.com/view?id=Concrete034 | CC0 1.0 |
| `public/textures/brick-color.webp`, `-normal.webp`, `-rough.webp` | Mattoni: muri e arcate dell'Arena antica | **Poly Haven** — Red Brick 03, https://polyhaven.com/a/red_brick_03 | CC0 1.0 |
| `public/textures/metal-color.webp`, `-normal.webp`, `-rough.webp` | Lamiera grecata: pensilina del Grande catino e tettoie del Club del giardino | **Poly Haven** — Corrugated Iron, https://polyhaven.com/a/corrugated_iron | CC0 1.0 |

## Materiali e campo (Tappa 2, 25/12, `public/textures/ground/`)

| File in gioco | Cosa | Fonte | Licenza |
| --- | --- | --- | --- |
| `public/textures/ground/asphalt-diff.ktx2`, `asphalt-nor.ktx2`, `asphalt-rough.ktx2` | Base fotografica del cemento (Grande catino e Palazzetto): asfalto fine a 1024 px, KTX2 ETC1S per colore e ruvidità, UASTC per le normali, mipmap incluse; ripetuta ogni 3 m sotto il campo dipinto, moltiplicata in luminanza e usata come normali e ruvidità. Ricavata dai JPG 2K originali | **Poly Haven** — Asphalt Floor, https://polyhaven.com/a/asphalt_floor | CC0 1.0 |

## Foto di riferimento per il confronto (A1, 24/12, solo documentazione)

Scaricate da Wikimedia Commons per le immagini di confronto in `docs/screenshots/A1-*.png` (foto vera a sinistra, scena del gioco a destra). Il gioco non le carica: servono solo come riferimento visivo per l'impugnatura. Le foto sono ritagliate e ridimensionate a 640 × 720; le parti foto restano con la licenza indicata.

| Immagine | Foto | Autore | Fonte | Licenza |
| --- | --- | --- | --- | --- |
| `docs/screenshots/A1-diritto.png` | Andy Murray 2010 Forehand (2) | johnwnguyen | https://commons.wikimedia.org/wiki/File:Andy_Murray_2010_Forehand_(2).jpg | **CC BY 2.0** |
| `docs/screenshots/A1-rovescio-una-mano.png` | Alex Peya (19047661010) | Carine06 | https://commons.wikimedia.org/wiki/File:Alex_Peya_(19047661010).jpg | **CC BY-SA 2.0** |
| `docs/screenshots/A1-rovescio-due-mani.png` | 2014 US Open (Tennis) - Tournament - Ajla Tomljanovic (14948238927) | Steven Pisano | https://commons.wikimedia.org/wiki/File:2014_US_Open_(Tennis)_-_Tournament_-_Ajla_Tomljanovic_(14948238927).jpg | **CC BY 2.0** |
| `docs/screenshots/A1-servizio.png` | 2021 Montevideo Open (tennis) - Semifinals Diane Parry vs Ekaterine Gorgodze - 01 | NaBUru38 | https://commons.wikimedia.org/wiki/File:2021_Montevideo_Open_(tennis)_-_Semifinals_Diane_Parry_vs_Ekaterine_Gorgodze_-_01.jpg | **CC BY-SA 4.0** |
| `docs/screenshots/A1-volee.png` | Colin Fleming volley | Carine06 | https://commons.wikimedia.org/wiki/File:Colin_Fleming_volley.jpg | **CC BY-SA 2.0** |

## Foto di riferimento per il confronto (Tappa 1, 25/12, solo documentazione)

Scaricate da Wikimedia Commons per le immagini di confronto in `docs/screenshots/realismo/tappa1/confronto-*.jpg` (scena del gioco a sinistra, foto vera a destra) e in `docs/screenshots/realismo/riferimenti/`. Il gioco non le carica: servono solo come riferimento visivo per luce e colore. Le foto sono state ridimensionate a 1280 px (e ritagliate a 960 × 540 nel confronto); le parti foto restano con la licenza indicata.

| Immagine | Foto | Autore | Fonte | Licenza |
| --- | --- | --- | --- | --- |
| `docs/screenshots/realismo/riferimenti/hard.jpg` | LitTennisCourtInOwenParkAB-crppd-byVernBarber | Villwock | https://commons.wikimedia.org/wiki/File:LitTennisCourtInOwenParkAB-crppd-byVernBarber.jpg | **CC0 1.0** |
| `docs/screenshots/realismo/riferimenti/clay.jpg` | Tennis court, Miesenbach bei Birkfeld | Herzi Pinki | https://commons.wikimedia.org/wiki/File:Tennis_court,_Miesenbach_bei_Birkfeld.jpg | **CC BY-SA 3.0** |
| `docs/screenshots/realismo/riferimenti/grass.jpg` | Longwood Cricket Club, Chestnut Hill MA | John Phelan | https://commons.wikimedia.org/wiki/File:Longwood_Cricket_Club,_Chestnut_Hill_MA.jpg | **CC BY-SA 3.0** |
| `docs/screenshots/realismo/riferimenti/indoor.jpg` | AEC Indoor Tennis Courts | Seyhan668 | https://commons.wikimedia.org/wiki/File:AEC_Indoor_Tennis_Courts.jpg | **CC BY-SA 4.0** |

## Atleta realistico R1 (25/12 notte) — MPFB2 / MakeHuman, CC0

Creato con **Blender 4.5.9 LTS** (portable, in `C:\Users\peppa\tools`, non incluso nel gioco) e **MPFB 2.0.18** (GPL-3.0, solo strumento). Tutti i pezzi dell'atleta vengono dai pacchetti **CC0** di MakeHuman Community; il file è ottimizzato con gltf-transform (meshopt + WebP).

| File | Pezzo | Autore / fonte | Licenza |
| --- | --- | --- | --- |
| `public/models/characters/athlete-m.glb` | Giocatore: uomo adulto atleta — mesh base MakeHuman, pelle `young_caucasian_male`, occhi `low-poly`, sopracciglia `eyebrow001`, ciglia `eyelashes01`, capelli `short02` ([MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)), t-shirt `elvs_crude_t-shirt_male` (shirts01), pantaloncini da `cortu_cargo_pants` tagliati a metà coscia (pants01), scarpe `shoes01` (shoes01). Colori del completo (bianco/blu) dati da noi nel materiale, non dal pacchetto. Mani native del modello | MakeHuman Community e autori dei pacchetti — https://static.makehumancommunity.org/assets/assetpacks/ | CC0 1.0 |
| `public/models/characters/athlete-o.glb` | Avversario: corporatura più asciutta e bassa, sopracciglia `eyebrow002`, capelli `short03`, scarpe `shoes02`, stesso kit (t-shirt blu, pantaloncini bianchi). Tutti i pezzi dai pacchetti CC0 sopra | MakeHuman Community e autori dei pacchetti | CC0 1.0 |

## Foto di riferimento per il Circolo dei Pini (Tappa 4, 26/12, solo documentazione)

Scaricate da Wikimedia Commons per i confronti in `docs/screenshots/realismo/tappa4/confronto-pines-*.jpg` (gioco a sinistra, foto vera a destra) e in `docs/screenshots/realismo/riferimenti/pines-*.jpg`. Il gioco non le carica. Foto ridimensionate a 1280 px (e ritagliate a 960 × 540 nel confronto); le parti foto restano con la licenza indicata.

| File | Didascalia originale | Autore | URL | Licenza |
| --- | --- | --- | --- | --- |
| `docs/screenshots/realismo/riferimenti/pines-club.jpg` | Tennisplatz (circolo in terra rossa a Kolbnitz) | Kmarka | https://commons.wikimedia.org/wiki/File:Tennisplatz.JPG | **CC BY-SA 3.0** |
| `docs/screenshots/realismo/riferimenti/pines-shadows.jpg` | Tereni teniskog kluba Franjo Punčec, Čakovec (campi in terra con ombre di conifere) | Silverije | https://commons.wikimedia.org/wiki/File:Tereni_teniskog_kluba_Franjo_Pun%C4%8Dec,_%C4%8Cakovec.JPG | **CC BY-SA 4.0** |

## Foto di riferimento del proprietario (26/12/2026, solo documentazione interna)

22 foto fornite dal proprietario in chat, divise per tipo di campo in `docs/screenshots/realismo/riferimenti/proprietario-26-12/` (`terra/` 8, `erba/` 7, `indoor/` 3, `hard/` 4; descrizioni in `INDICE.md` nella stessa cartella). **Non sono asset di gioco**: il gioco non le carica. Provenienza e licenza non dichiarate dal proprietario: restano solo riferimento interno e non vanno ridistribuite. Alcune mostrano marchi o nomi di tornei reali: non vanno copiati. Elenco delle fonti asset scelte per i venue: `docs/REALISMO-ASSET.md`.

## Foto di riferimento per la regia TV (Tappa 3, 25/12, solo documentazione)

Scaricate da Wikimedia Commons per le immagini di confronto in `docs/screenshots/realismo/tappa3/confronto-tv-*.jpg` (fotogramma del gioco a sinistra, foto vera a destra) e in `docs/screenshots/realismo/riferimenti/tv-*.jpg`. Il gioco non le carica: servono solo come riferimento visivo per le inquadrature delle telecamere TV (alta dietro il fondo, bassa a 1 m vicino alla rete, bassa vicino al giocatore). Foto ridimensionate a 1280 px (e ritagliate a 960 × 540 nel confronto); le parti foto restano con la licenza indicata.

| Immagine | Foto | Autore | Fonte | Licenza |
| --- | --- | --- | --- | --- |
| `docs/screenshots/realismo/riferimenti/tv-alta.jpg` | Murray's serve V Nadal | Madeleine Ball | https://commons.wikimedia.org/wiki/File:Murray%27s_serve_V_Nadal.jpg | **CC BY-SA 2.0** |
| `docs/screenshots/realismo/riferimenti/tv-bassa.jpg` | Tennis court (net) | Jim | https://commons.wikimedia.org/wiki/File:Tennis_court_(net).jpg | **CC BY-SA 2.0** |
| `docs/screenshots/realismo/riferimenti/tv-spalla.jpg` | Ernests Gulbis Serve 01 | IvanAndreevich | https://commons.wikimedia.org/wiki/File:Ernests_Gulbis_Serve_01.jpg | **CC BY 3.0** (anche GFDL 1.2) |

## Audio

Tutti i suoni sono sintetizzati da noi con `tools/make-audio.mjs` e `tools/audio-venues.mjs` (nessun file di terzi, quindi CC0): un unico audio sprite `public/audio/tennis.ogg` / `.m4a` / `.wav` con 37 suoni — corde (colpo perfetto, buono, debole, slice), rimbalzo per superficie (cemento, terra, erba, indoor), nastro e rete, passi per superficie, tre applausi, quattro giri di ambienza per stadio (cemento: boato ampio; terra: brusio caldo e cicale; erba: uccelli; indoor: brusio cupo) e la musica d'organo tra i punti del Palazzetto. Il riverbero del Palazzetto è una coda sintetica generata in codice (ConvolverNode). Libreria: Howler.js 2.2.4 (MIT), `howler` in `package.json`.

## Libreria condivisa

`three.js` (MIT) e i suoi addon (`GLTFLoader`, `EffectComposer`, `OutputPass`, `UnrealBloomPass`, `KTX2Loader`) con il transcoder Basis Universal che three.js 0.188.0 porta con sé (`public/basis/basis_transcoder.js` e `.wasm`, non modificati; Apache-2.0, https://github.com/BinomialLLC/basis_universal). `n8ao` 2.1.2 (N8python, https://github.com/N8python/n8ao, **CC0 1.0**): occlusione ambientale N8AO in `src/render/post.ts`; l'import `postprocessing` del pacchetto (usato solo dalla classe N8AOPostPass, che non usiamo) è risolto con `src/render/postprocessingShim.ts` perché `pmndrs/postprocessing` non dichiara three 0.188. Tutti gli asset di terze parti sono stati controllati prima dell'import: i file "Innerscene" sono stati scartati perché il loro link diretto restituisce un modello segnaposto con la scritta "BULK DOWNLOADS ARE NOT ALLOWED".

## Font

- **Anybody** (variable, weights 100–900, width 50–150%) — Étienne Ozeray / Google Fonts, https://fonts.google.com/specimen/Anybody — SIL Open Font License 1.1. File in gioco: `public/fonts/anybody-latin.woff2` e `public/fonts/anybody-latin-ext.woff2` (sottoinsiemi latin/latin-ext da fonts.gstatic.com), usati da TV (`src/style.css`) e telefono (`src/controller/style.css`).
- Skill di design **Impeccable** (Paul Bakaus, https://github.com/pbakaus/impeccable, Apache-2.0): copiata in `.agents/skills/impeccable/` (manuali e strumenti); usata per la revisione grafica di menu, HUD e pagina telefono (regole anti-slop, controllo del contrasto, del font e dell'allineamento). Il motore `impeccable` non è nel repository: si scarica a parte.
