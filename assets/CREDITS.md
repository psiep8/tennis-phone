# Crediti degli asset di terze parti

Tutti gli asset elencati qui sono rilasciati con licenza **CC0 1.0** (pubblico dominio) tranne quelli marcati **CC BY**: per quelli la licenza richiede di citare autore e fonte (basta questa pagina). I modelli Mint sono generati con AI e pubblicati come CC0 da Mint. I crediti sono riportati anche per gli asset CC0, per trasparenza.

## Personaggi

| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche fatte |
| --- | --- | --- | --- | --- |
| `public/models/player.glb` | Man Base Mesh (rigged) | Grab3D — https://grab3d.com/models/characters/man-base-character/ | CC0 1.0 | Mesh semplificata (262k → 52k triangoli), texture ridotte a 1024 px WebP, clip walk/run rimosse, scheletro guidato dal codice |
| `public/models/opponent.glb` | Female Athlete (rigged) | Grab3D — https://grab3d.com/models/characters/female-athlete/ | CC0 1.0 | Mesh semplificata (490k → 61k triangoli), texture ridotte a 1024 px WebP, clip walk/run rimosse, scheletro guidato dal codice |

## Palline da tennis

| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche fatte |
| --- | --- | --- | --- | --- |
| `public/models/balls/ball-grab3d.glb` | Tennis Ball | Grab3D — https://grab3d.com/models/sports/tennis-ball | CC0 1.0 | Texture 1024 WebP; in gioco viene ricentrata e scalata a 0,12 m. `?palla=grab3d` |
| `public/models/balls/ball-mint67.glb` | Tennis ball 67 mm | Mint — https://mint.gg/examples/free-model-options/tennis-ball-67mm.glb | CC0 1.0 | Texture 1024 WebP; ricentrata e scalata a runtime. Attivabile con `?palla=mint67` |
| `public/models/balls/ball-3dassets.glb` | Tennis Ball (low poly) | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-tennis-ball-0f02a733 | CC0 1.0 | Nessuna. Attivabile con `?palla=3dassets` |

## Racchette

Tutte le racchette giocabili sono state normalizzate fuori dal gioco (impugnatura a y = 0, lunghezza 0,685 m, piatto corde lungo Z) e ricompresse in WebP 1024; in gioco l'impugnatura sta nel palmo e il centro della testa cade sul punto di contatto del colpo.

| File nel progetto | Modello | Autore / fonte | Licenza | Note |
| --- | --- | --- | --- | --- |
| `public/models/rackets/racket-grab3d.glb` | Tennis Racket (azzurra, corde gialle) | Grab3D — https://grab3d.com/models/sports/tennis-racket | CC0 1.0 | 12.888 triangoli. `?racchetta=grab3d` |
| `public/models/rackets/racket-mint.glb` | Tennis Racket (nera/rossa) | Mint — https://mint.gg/free-3d-models/tennis-racket | CC0 1.0 | 19.956 triangoli. `?racchetta=mint` |
| `public/models/rackets/racket-mint-cartoon.glb` | Cartoon Tennis Racket | Mint — https://mint.gg/free-3d-models/cartoon-tennis-racket | CC0 1.0 | 19.260 triangoli. `?racchetta=mint-cartoon`, `?avversaria=mint-cartoon` |
| `public/models/rackets/racket-vinish.glb` | Tennis Racket (nera/lime) | vinish.dev — https://vinish.dev/free-3d-models/tennis-and-racket-sports | **CC BY 4.0** — "Tennis Racket" by vinish.dev | 2.594 triangoli. `?racchetta=vinish` |
| `public/models/rackets/racket-3dassets.glb` | Tennis Racket (low poly) | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-tennis-racket-ba639ca5 | CC0 1.0 | 520 triangoli. Ruotata di 180° e riposizionata (era con la testa in basso e spostata). `?racchetta=3dassets` |
| `public/models/rackets/racket-polypizza.glb` | Tennis racket (arancione) | Poly by Google, via Poly Pizza — https://poly.pizza/m/72XCHXgHlg7 | **CC BY 3.0** — "Tennis racket" by Poly by Google | 3.136 triangoli. `?racchetta=polypizza` |
| `public/models/rackets/racket-vinish-set.glb` | Tennis Racket and Balls | vinish.dev — https://vinish.dev/free-3d-models/sports (file: https://models.vinish.dev/sports/tennis-set.glb) | **CC BY 4.0** — "Tennis Racket and Balls" by vinish.dev | 14.267 triangoli, racchetta + 2 palline: extra, non usata in partita |
| `public/models/rackets/racket-in-cover-3dassets.glb` | Tennis racket in cover (custodia) | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-tennis-racket-in-cover-1cc8a05c | CC0 1.0 | 644 triangoli: extra, non usata in partita |

Altre racchette CC BY 4.0 di qualità disponibili su Sketchfab (richiedono un account Sketchfab per il download, non incluse): "Tennis Racket" di olifta.animator (74,9k triangoli), "Tennis Racket" di rhcreations (4,6k), "Tennis racket" di noxygrimm (18,5k), "Tennis Racket & Ball" di gozdemrl (8,7k). Vedi `docs/STADI-E-REPLAY.md`.

## Rete

| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche fatte |
| --- | --- | --- | --- | --- |
| `public/models/net/net-3dassets.glb` | Tennis Net and Posts (12,8 m) | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-tennis-net-and-posts-9d48dd1c | CC0 1.0 | Scalata a 12,8 m e ruotata lungo l'asse z; **in gioco** al posto della rete procedurale |
| `public/models/net/net-mint.glb` | Tennis Net (sezione 1,9 m) | Mint — https://mint.gg/free-3d-models/tennis-net | CC0 1.0 | Texture 1024 WebP; solo archivio (sezione, non copre tutto il campo) |

## Sedia arbitro

| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche fatte |
| --- | --- | --- | --- | --- |
| `public/models/umpire-chair/chair-mint.glb` | Tennis Umpire Chair | Mint — https://mint.gg/free-3d-models/tennis-umpire-chair | CC0 1.0 | Texture 1024 WebP, scalata a 2,35 m, messa a lato del palo rete. **In gioco** |
| `public/models/umpire-chair/chair-3dassets.glb` | Umpire Chair (low poly) | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-umpire-chair-0422214d | CC0 1.0 | Nessuna: alternativa leggera |

## Kit di partenza per stadi e pubblico (non ancora in gioco)

| File nel progetto | Modello | Autore / fonte | Licenza | Note |
| --- | --- | --- | --- | --- |
| `public/models/stadium/stadium-mint.glb` | Tennis Stadium Court | Mint — https://mint.gg/free-3d-models/tennis-stadium-court | CC0 1.0 | 18.892 triangoli, arena quadrata con tribune |
| `public/models/stadium/bleacher-3dassets.glb` | Spectator Bleacher | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-spectator-bleacher-42aff381 | CC0 1.0 | 288 triangoli |
| `public/models/stadium/club-3dassets.glb` | Club Courts and Terrace (scena completa) | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-club-courts-and-t-578520e8-starter-scene | CC0 1.0 | 145 mesh: campo, rete, pali, panchine, tabellone, club house |
| `public/models/stadium/bench-3dassets.glb` | Courtside Bench | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-courtside-bench-a9260a2e | CC0 1.0 | 144 triangoli |
| `public/models/stadium/scoreboard-3dassets.glb` | Court Scoreboard | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-court-scoreboard-b636b534 | CC0 1.0 | 156 triangoli. **In gioco**: tabellone segnapunti alto 3 m, su un palo dietro la tribuna di fondo (outdoor) o sulla parete di fondo della sala (indoor), rivolto verso il campo |
| `public/models/stadium/floodlight-3dassets.glb` | Floodlight Mast | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-floodlight-mast-a6940231 | CC0 1.0 | 188 triangoli |
| `public/models/stadium/stand-vinish-standing-terrace.glb` | Standing Terrace | vinish.dev — https://vinish.dev/free-3d-models/stadiums-and-arenas | **CC BY 4.0** — "Standing Terrace" by vinish.dev | 10.295 triangoli, 30 × 5,2 × 8,5 m |
| `public/models/stadium/stand-vinish-covered-grandstand.glb` | Covered Grandstand | vinish.dev — https://vinish.dev/free-3d-models/stadiums-and-arenas | **CC BY 4.0** — "Covered Grandstand" by vinish.dev | 3.453 triangoli, 62 × 22,9 × 19 m |
| `public/models/stadium/stand-vinish-stadium-floodlight-tower.glb` | Stadium Floodlight Tower | vinish.dev — https://vinish.dev/free-3d-models/stadiums-and-arenas | **CC BY 4.0** — "Stadium Floodlight Tower" by vinish.dev | 7.329 triangoli, 45,8 m. **In gioco**: 4 torri faro alte 27 m agli angoli dello stadio, lampade rivolte al campo, disegnate a istanza (solo outdoor; in indoor la sala ha le strisce di luce sul soffitto) |
| `public/models/stadium/stand-vinish-football-stadium.glb` | Football Stadium | vinish.dev — https://vinish.dev/free-3d-models/stadiums-and-arenas | **CC BY 4.0** — "Football Stadium" by vinish.dev | 53.960 triangoli, 182 × 29,5 × 144 m |

## Sketchfab (scaricati con il token dell'utente, tutti CC BY 4.0)

La licenza "CC Attribution" di Sketchfab corrisponde a **CC BY 4.0**: si possono usare e modificare citando autore e fonte (basta questa pagina). Tutti i file sono stati ricompressi (texture WebP 1024, mesh semplificate dove indicato); le racchette e la sedia sono state normalizzate (impugnatura/piedi a terra, misure reali). Dopo il controllo visivo in anteprima, tre racchette Sketchfab (olifta, zoinks, bull) sono state ruotate di 180° perché la testa era in basso e l'impugnatura in alto.

### Palline
| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche |
| --- | --- | --- | --- | --- |
| `public/models/balls/ball-sf-arman.glb` | Tennis Ball | Arman.Abgaryan — https://sketchfab.com/3d-models/8f1cbc19dc414ad89097eabe063ada88 | CC BY 4.0 | Da 1.277.630 a 25.295 triangoli, texture 512 WebP. `?palla=sf-arman` |
| `public/models/balls/ball-sf-cecile.glb` | tennisball | Cécile Amstad — https://sketchfab.com/3d-models/83915826ee2d4fb79a6a28ee8ea4d0dc | CC BY 4.0 | 11.430 triangoli, texture WebP. **Predefinita** (`?palla=sf-cecile`) |
| `public/models/balls/ball-sf-tentrox.glb` | Tennis Ball | Tentrox — https://sketchfab.com/3d-models/edc344dcc65440ea97b5eae84f1957a4 | CC BY 4.0 | 1.520 triangoli, texture WebP. `?palla=sf-tentrox` |
| `public/models/balls/ball-sf-simple.glb` | Simple Tennis Ball | photogrammetryblender3D — https://sketchfab.com/3d-models/1d1deedefdfe47e9835f0703957e576e | CC BY 4.0 | 1.600 triangoli. `?palla=sf-simple` |

### Racchette
| File nel progetto | Modello | Autore / fonte | Licenza | Triangoli / ID |
| --- | --- | --- | --- | --- |
| `public/models/rackets/racket-sf-olifta.glb` | Tennis Racket | olifta.animator — https://sketchfab.com/3d-models/edeedfedaabe4ef0b978ec4b319b4fca | CC BY 4.0 | 74.936 → 38.518. Ruotata di 180° (testa in basso). `?racchetta=sf-olifta` |
| `public/models/rackets/racket-sf-yanez.glb` | Tennis Racket | Yanez Designs — https://sketchfab.com/3d-models/c314dcce06ba488ca624957f579b8196 | CC BY 4.0 | 16.294. **Predefinita del giocatore** (`?racchetta=sf-yanez`) |
| `public/models/rackets/racket-sf-zoinks.glb` | Tennis Racket | Zoinks360 — https://sketchfab.com/3d-models/0825c82b87644a16a4852a40528b8c01 | CC BY 4.0 | 7.305. Ruotata di 180° (testa in basso). `?racchetta=sf-zoinks` |
| `public/models/rackets/racket-sf-rhcreations.glb` | Tennis Racket | rhcreations — https://sketchfab.com/3d-models/2204bf0424494174be995416891dcd13 | CC BY 4.0 | 2.881. **Predefinita dell'avversaria** (`?racchetta=sf-rhcreations`, `?avversaria=sf-rhcreations`) |
| `public/models/rackets/racket-sf-jakob.glb` | Tennis Racquet | Jakob Henerey — https://sketchfab.com/3d-models/8145070b505c4d16aff1c46b026c3cd3 | CC BY 4.0 | 3.559. `?racchetta=sf-jakob` |
| `public/models/rackets/racket-sf-turtlemode.glb` | Tennis racket | turtlemode — https://sketchfab.com/3d-models/a79f01ba56774f61bbe5a3196e2d7cf4 | CC BY 4.0 | 1.932. `?racchetta=sf-turtlemode` |
| `public/models/rackets/racket-sf-bull.glb` | Racket | Bull — https://sketchfab.com/3d-models/7523bb40c8f04b8a978323e4f1277f39 | CC BY 4.0 | 1.108. Ruotata di 180° (testa in basso); testa molto grande (41 cm), aspetto da pala. `?racchetta=sf-bull` |

### Sedia arbitro
| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche |
| --- | --- | --- | --- | --- |
| `public/models/umpire-chair/chair-sf.glb` | umpire chair | Batrish — https://sketchfab.com/3d-models/e5b3666377ad45f4b45bf18ec2874e76 | CC BY 4.0 | 536 triangoli, texture WebP; normalizzata a 2,48 m con i piedi a terra. In gioco con `?sedia=sketchfab` |

### Kit stadi, campi e pubblico
| File nel progetto | Modello | Autore / fonte | Licenza | Note |
| --- | --- | --- | --- | --- |
| `public/models/stadium/stadium-sf-lowpoly.glb` | Lowpoly Tennis Stadium | AWBMECREATIONS — https://sketchfab.com/3d-models/99671e1efa124ad188e7d51440c45500 | CC BY 4.0 | 10.482 triangoli, stadio completo 248 × 204 × 71 unità |
| `public/models/stadium/seats-sf-arena.glb` | Low poly stadium/sports arena seats | anDDDres — https://sketchfab.com/3d-models/6bbe4c85d2a4489dbe5918831be5d886 | CC BY 4.0 | 3.876 triangoli, modulo di fila di seggiolini. **In gioco**: ripetuto a istanza (InstancedMesh) in 4 file e 3 lati del campo, scala reale (fila 3,2 m) |
| ~~`spectator-sf-girl.glb`~~ | Spectator Girl Free | Ilya.Anchouz.Danilov — https://sketchfab.com/3d-models/6882f8b3a9f74180bbb3575c0949898e | CC BY 4.0 | **Rimossa** (22/12): sostituita da persone realistiche, vedi sotto |
| `public/models/people/sophia.glb` | Sophia Animated 003 - Animated 3D Woman | Renderpeople — https://sketchfab.com/3d-models/dc448c3be0e74f96a55fb475a13433cf | CC BY 4.0 | 16.475 → 14.485 triangoli, texture 1024 WebP, 1 animazione (idle). **In gioco**: 12 spettatrici realistiche animate sulle tribune, alte 1,66 m |
| `public/models/people/nathan.glb` | Nathan Animated 003 - Walking 3D Man | Renderpeople — https://sketchfab.com/3d-models/143a2b1ea5eb4385ae90a73657aca3bc | CC BY 4.0 | 21.506 → 19.458 triangoli, texture 1024 WebP. **In gioco**: 8 spettatori realistici, ognuno congelato in un punto diverso del ciclo di cammino (pose diverse), alti 1,78 m |
| `public/models/people/crowd.glb` | Low Detail Animated Crowd | Shahriar Shahrabi — https://sketchfab.com/3d-models/4fe76fdec12d456f9b0db06b45cc53d6 | CC BY 4.0 | 18 persone in un unico file (10.064 triangoli, 1 animazione). **In gioco**: ogni persona è congelata in una posa del ciclo, cotta in geometria statica e disegnata a istanza (InstancedMesh, 1 chiamata per persona); tinte leggermente varie |
| `public/models/stadium/court-sf-yanez.glb` | Tennis Court (Animation) | Yanez Designs — https://sketchfab.com/3d-models/fab5950b1b6f441da6a73c314f0cd04e | CC BY 4.0 | 39.116 triangoli, 1 animazione, 1,4 MB |
| `public/models/stadium/court-sf-rs.glb` | Tennis Court 🎾 | RS — https://sketchfab.com/3d-models/02fae7583fb447a484ee5b7c76bef0e6 | CC BY 4.0 | 22.922 triangoli, 1,9 MB |
| `public/models/stadium/court-sf-clay.glb` | Red clay tennis court | giovax1 — https://sketchfab.com/3d-models/c629d27c111d477f95a56cc41b93c477 | CC BY 4.0 | 77.676 triangoli, 4,7 MB, campo in terra rossa |
| `public/models/stadium/court-sf-konstantin.glb` | Tennis court | Konstantin — https://sketchfab.com/3d-models/5b03a0fe8c324f35816523b8ac35eae4 | CC BY 4.0 | 2.550 triangoli |
| `public/models/stadium/court-sf-spark.glb` | Tennis Court | Spark Games — https://sketchfab.com/3d-models/58a30dc8f68843fb9b42e644e040919d | CC BY 4.0 | 1.098 triangoli |
| `public/models/stadium/court-sf-rohit.glb` | Tennis Court | rohitmalakar — https://sketchfab.com/3d-models/b64072d941ac46afb26cab8274daf5ca | CC BY 4.0 | 7.442 triangoli |
| `public/models/stadium/canopy-sf.glb` | TC-GA1S Gull-Wing Arched Tennis Court Canopy | Jutent Tensile Structure — https://sketchfab.com/3d-models/b866d88af91a4b5eb0b01f4db6abfde9 | CC BY 4.0 | 42.139 triangoli, 3,4 MB: campo coperto completo (tettoia a guscio, pali, recinzione, campo blu). **In gioco** come campo coperto dietro la tribuna di fondo, lungo 40 m |
| `public/models/stadium/umpire-figure-sf.glb` | Umpire | kurtkz — https://sketchfab.com/3d-models/6d4a3a0e3f78452dab0cffbff3bc69d9 | CC BY 4.0 | 2.498 triangoli. **In gioco** in piedi accanto alla sedia arbitro. Modifica: braccia abbassate lungo i fianchi (il modello era in posa a T; vertici delle braccia ruotati attorno alle spalle, normali aggiornate) |

### Persone e terreno naturale (22/12)
| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche |
| --- | --- | --- | --- | --- |
| `public/models/people/sophia.glb` | Sophia Animated 003 - Animated 3D Woman | Renderpeople — https://sketchfab.com/3d-models/dc448c3be0e74f96a55fb475a13433cf | CC BY 4.0 | Scansione reale animata: 14.485 triangoli, texture 1024 WebP. Vedi sopra, sezione persone |
| `public/models/people/nathan.glb` | Nathan Animated 003 - Walking 3D Man | Renderpeople — https://sketchfab.com/3d-models/143a2b1ea5eb4385ae90a73657aca3bc | CC BY 4.0 | 19.458 triangoli, texture 1024 WebP. Vedi sopra |
| `public/models/people/crowd.glb` | Low Detail Animated Crowd | Shahriar Shahrabi — https://sketchfab.com/3d-models/4fe76fdec12d456f9b0db06b45cc53d6 | CC BY 4.0 | 10.064 triangoli, 18 persone. Vedi sopra |
| `public/models/nature/grass-pack.glb` | Grass pack (lowpoly, game-ready) | LOLIPOP (@lolipop_1707) — https://sketchfab.com/3d-models/422f42f618d342c6958b02613dc57403 | CC BY 4.0 | 543 triangoli, texture 512 WebP. **In gioco (solo erba)**: 9 ciuffi verdi e 6 ciuffi alti ritagliati (alpha), fusi in due patch e sparsi a istanza su campo (corto, «millimetri d'erba») e bordo; pedana e manichino di riferimento esclusi |
| `public/models/nature/grass-tuft.glb` | Tuft of grass from Poly by Google | IronEqual (Poly by Google) — https://sketchfab.com/3d-models/5c0ea9bd09d244fbb1b58fc6d47e81a7 | CC BY 4.0 | 280 triangoli, nessuna texture. **In gioco (solo erba)**: 170 ventagli di fili d'erba a istanza, piccoli, sul campo e attorno |
| `public/models/nature/clay-soil.glb` | Moist clayey soil full of straw | Tijerín Art Studio — https://sketchfab.com/3d-models/9dd25876ea8e4f7b9ca5863ebd75092a | CC BY 4.0 | 1.536 → 1.312 triangoli, 3 texture 1024 WebP. **In gioco (solo terra)**: 56 dischi di terra fotografica (crepe, sassolini, pagliuzze) appoggiati sul campo con bordo sfumato; UV riportate in 0–1, bordo rialzato appiattito, tinta verso il rosso |

### Tennis Arena (22/12, secondo blocco)
| File nel progetto | Modello | Autore / fonte | Licenza | Modifiche |
| --- | --- | --- | --- | --- |
| `public/models/arena/arena-net.glb` | Tennis Arena (solo le 4 mesh della rete del campo, materiale `M_TC_Material_004`) | xabokhlo — https://sketchfab.com/3d-models/04841dd82e1048e993dd1cf4c6b22dab | CC BY 4.0 | 76.800 triangoli, maglia nera a diamante; UV rimosse; in gioco: allargata a 12,8 m tra i pali e curvata a catenaria (centro 0,914 m, pali 1,07 m) come la rete procedurale. **In gioco** come maglia della rete al posto di `net-3dassets.glb` (che resta come riserva se questo file non si carica); nastro bianco, pali e tirante restano procedurali |
| `public/models/arena/arena-stands.glb` | Tennis Arena (gradinate dell'arena, `Ice Hockey Arena.001_M_TC_Stands_0`) | xabokhlo — https://sketchfab.com/3d-models/04841dd82e1048e993dd1cf4c6b22dab | CC BY 4.0 | 41.198 → 37.798 triangoli, texture 1024. **In gioco** (solo outdoor): un anello di spalti che circonda al 100% tutti i campi (campo principale, campo coperto e torri): apertura interna 78 × 38,4 m, ingombro 104,8 × 63,7 m, altezza 8 m nel modello; in gioco scala (1,218 × 0,8 × 0,885) e centro (20,5; 0; 0), così il bordo interno resta dietro la telecamera e fuori da tribune e torri. Aggiunto un prato più largo sotto l'anello |

Altri tre link forniti lo stesso giorno e non usati: **TennisGameAssets** (TGamesAssets, https://sketchfab.com/3d-models/8d63d3a78d354316bf65ffee4b8eff06) ha licenza "Editorial" e non è scaricabile; **Tennis Props - PolyPack** (alstrainfinite, https://sketchfab.com/3d-models/5ff1ba02828f4ce6b11565881f7eb288) non è scaricabile e non dichiara una licenza; **Tennis Court** (spark-games, https://sketchfab.com/3d-models/58a30dc8f68843fb9b42e644e040919d) era già stato scaricato in precedenza come `court-sf-spark.glb` (archivio, non in gioco).

Scaricati e **non** importati perché troppo pesanti anche dopo la compressione: Tennis Bag (nastimafia, 430k triangoli, 11,7 MB), Tennis Ball (amhyde, 10,9 MB), Realistic Tennis Racket and Ball (ronildo.facanha, 36 MB), local.yany, Tennis Arena (xabokhlo), Estadio Parque Roca (A1905).

## Libreria condivisa

`three.js` (MIT) e i suoi addon (`GLTFLoader`). Tutti gli asset di terze parti sono stati controllati prima dell'import: i file "Innerscene" sono stati scartati perché il loro link diretto restituisce un modello segnaposto con la scritta "BULK DOWNLOADS ARE NOT ALLOWED".
