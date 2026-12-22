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
| `public/models/balls/ball-grab3d.glb` | Tennis Ball | Grab3D — https://grab3d.com/models/sports/tennis-ball | CC0 1.0 | Texture 1024 WebP; in gioco viene ricentrata e scalata a 0,12 m. **Predefinita** |
| `public/models/balls/ball-mint67.glb` | Tennis ball 67 mm | Mint — https://mint.gg/examples/free-model-options/tennis-ball-67mm.glb | CC0 1.0 | Texture 1024 WebP; ricentrata e scalata a runtime. Attivabile con `?palla=mint67` |
| `public/models/balls/ball-3dassets.glb` | Tennis Ball (low poly) | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-tennis-ball-0f02a733 | CC0 1.0 | Nessuna. Attivabile con `?palla=3dassets` |

## Racchette

Tutte le racchette giocabili sono state normalizzate fuori dal gioco (impugnatura a y = 0, lunghezza 0,685 m, piatto corde lungo Z) e ricompresse in WebP 1024; in gioco l'impugnatura sta nel palmo e il centro della testa cade sul punto di contatto del colpo.

| File nel progetto | Modello | Autore / fonte | Licenza | Note |
| --- | --- | --- | --- | --- |
| `public/models/rackets/racket-grab3d.glb` | Tennis Racket (azzurra, corde gialle) | Grab3D — https://grab3d.com/models/sports/tennis-racket | CC0 1.0 | 12.888 triangoli. **Predefinita del giocatore** (`?racchetta=grab3d`) |
| `public/models/rackets/racket-mint.glb` | Tennis Racket (nera/rossa) | Mint — https://mint.gg/free-3d-models/tennis-racket | CC0 1.0 | 19.956 triangoli. `?racchetta=mint` |
| `public/models/rackets/racket-mint-cartoon.glb` | Cartoon Tennis Racket | Mint — https://mint.gg/free-3d-models/cartoon-tennis-racket | CC0 1.0 | 19.260 triangoli. **Predefinita dell'avversaria** e `?racchetta=mint-cartoon` |
| `public/models/rackets/racket-vinish.glb` | Tennis Racket (nera/lime) | vinish.dev — https://vinish.dev/free-3d-models/tennis-and-racket-sports | **CC BY 4.0** — "Tennis Racket" by vinish.dev | 2.594 triangoli. `?racchetta=vinish` |
| `public/models/rackets/racket-3dassets.glb` | Tennis Racket (low poly) | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-tennis-racket-ba639ca5 | CC0 1.0 | 520 triangoli. `?racchetta=3dassets` |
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
| `public/models/stadium/scoreboard-3dassets.glb` | Court Scoreboard | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-court-scoreboard-b636b534 | CC0 1.0 | 156 triangoli, con animazione |
| `public/models/stadium/floodlight-3dassets.glb` | Floodlight Mast | 3dassets.dev — https://3dassets.dev/assets/tennis-club-and-courts-floodlight-mast-a6940231 | CC0 1.0 | 188 triangoli |
| `public/models/stadium/stand-vinish-standing-terrace.glb` | Standing Terrace | vinish.dev — https://vinish.dev/free-3d-models/stadiums-and-arenas | **CC BY 4.0** — "Standing Terrace" by vinish.dev | 10.295 triangoli, 30 × 5,2 × 8,5 m |
| `public/models/stadium/stand-vinish-covered-grandstand.glb` | Covered Grandstand | vinish.dev — https://vinish.dev/free-3d-models/stadiums-and-arenas | **CC BY 4.0** — "Covered Grandstand" by vinish.dev | 3.453 triangoli, 62 × 22,9 × 19 m |
| `public/models/stadium/stand-vinish-stadium-floodlight-tower.glb` | Stadium Floodlight Tower | vinish.dev — https://vinish.dev/free-3d-models/stadiums-and-arenas | **CC BY 4.0** — "Stadium Floodlight Tower" by vinish.dev | 8.149 triangoli, 45,8 m |
| `public/models/stadium/stand-vinish-football-stadium.glb` | Football Stadium | vinish.dev — https://vinish.dev/free-3d-models/stadiums-and-arenas | **CC BY 4.0** — "Football Stadium" by vinish.dev | 53.960 triangoli, 182 × 29,5 × 144 m |

## Libreria condivisa

`three.js` (MIT) e i suoi addon (`GLTFLoader`). Tutti gli asset di terze parti sono stati controllati prima dell'import: i file "Innerscene" sono stati scartati perché il loro link diretto restituisce un modello segnaposto con la scritta "BULK DOWNLOADS ARE NOT ALLOWED".
