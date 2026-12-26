# Elenco fonti asset per i venue (26/12/2026)

Ricerca svolta dopo le foto di riferimento del proprietario (`docs/screenshots/realismo/riferimenti/proprietario-26-12/`, indice con le descrizioni in `INDICE.md`). Serve a scegliere **da dove** prendere gli asset veri per ogni venue, con licenza e qualità. **Nessun asset è stato ancora scaricato o aggiunto al gioco**: questo è solo l'elenco delle fonti.

Regole (da `AGENTS.md` e `docs/REALISMO-PIANO.md`): solo CC0, CC BY, CC BY-SA, MIT o materiale nostro; ogni asset in `assets/CREDITS.md` con autore, URL e licenza esatta. Le foto del proprietario sono solo riferimento: **non si copiano marchi, loghi, nomi di tornei, atleti o edifici reali** (in alcune si vedono loghi e nomi di tornei: restano fuori). Nessun nome di torneo vero nei nostri venue.

## Licenze delle fonti (verificate il 26/12 sulle pagine ufficiali)

| Fonte | Licenza | Cosa prendere | Note pratiche |
| --- | --- | --- | --- |
| **Poly Haven** (polyhaven.com) | **CC0 1.0** — https://polyhaven.com/license | HDRI, texture PBR, modelli 3D | Migliore per noi: registrare autore e URL in CREDITS. Modelli spesso pesantissimi (milioni di triangoli): vanno ridotti con Blender/gltfpack |
| **ambientCG** (ambientcg.com) | **CC0 1.0** — https://docs.ambientcg.com/license/ | Materiali PBR, decalcomanie, imperfezioni, superfici | Fino a 8K; scaricare 1K–2K e comprimere. C'è già `Concrete034` in uso |
| **3DTextures.me** | **CC0 1.0** per le texture gratuite — https://3dtextures.me/about/ | Texture PBR | I download gratuiti sono in genere 1K; 4K solo sostenitori (termini a parte) |
| **cgbookcase.com** | **CC0 1.0** — https://www.cgbookcase.com/textures | Texture PBR (legno, tessuti, pietra) | Autore: Dorian Zgraggen |
| **Sketchfab** (sketchfab.com) | **Per modello**: usare solo **CC0**, **CC BY 4.0**, **CC BY-SA 4.0** | Modelli 3D (sedute, tralicci, alberi, attrezzatura) | Scartare licenza Standard, NC e ND. CC BY: servono titolo, autore, URL, licenza e modifiche fatte in CREDITS. I conteggi triangoli qui sotto vengono dalle schede: ricontrollare al download |
| **EZ-Tree** (github.com/dgreenheck/ez-tree) | Codice **MIT**; l'esito dei modelli generati non è dichiarato esplicitamente | Pini, cerri, frassini, arbusti, pergolati | Lo usiamo già (pini del Circolo dei Pini). Preset: Oak/Ash/Aspen/Pine Small/Medium/Large, Bush 1–3, Trellis. Niente cipresso o palma |
| **Freesound** | **CC0** o **CC BY 4.0** per suono — https://freesound.org/help/faq | Ambienze, folla, applausi | Serve un account per il download; scartare CC BY-NC |
| **Wikimedia Commons** | CC0 / CC BY / CC BY-SA per singolo file | Solo foto di riferimento | Registrare autore e licenza esatti |
| **Da evitare** | ShareTextures (licenza propria "Custom CC0"), **Fab/Quixel Megascans gratuiti** (licenza Standard, non aperta), Renderpeople free, Mixamo (non ridistribuibili), Poly Pizza/Quaternius/Kenney (stili low-poly, poco realistici), modelli "AI-assisted" con provenienza dubbia | — | Non rientrano nelle regole del progetto |

## Cosa c'è già nel progetto (da non rifare)

- Persone 3D scannerizzate (`public/models/people/*.glb`), giocatori Grab3D, sedia arbitro, racchette, pallina.
- Terra: sabbia rossa **Red Sand** (Poly Haven CC0, `ground-clay.glb`), pianta `club`, muretto, casetta, pini EZ-Tree.
- Erba: prato Poly Haven "Leafy Grass" (`ground-lawn.glb`) e ciuffi da "Grass Medium 01" (`grass-tufts.glb`).
- Cemento e indoor: asfalto KTX2 Poly Haven "Asphalt Floor", cemento ambientCG `Concrete034`, mattoni Poly Haven "Red Brick 03", lamiera Poly Haven "Corrugated Iron"; cielo `day.hdr` (Kloofendal 48d Partly Cloudy, cumuli), `dusk.hdr` (The Sky Is On Fire, tramonto caldo con velo arancio-rosso in cielo), `night.hdr` (Qwantani Moonrise), `afternoon.hdr` (Qwantani Late Afternoon, pomeriggio caldo) — tutti Poly Haven CC0 (26/12: sostituiti `day.hdr` e `dusk.hdr`).

---

## 1. Terra rossa — Circolo dei Pini (riferimenti `terra/01–08`)

**Cosa chiedono le foto**: spalti verdi pieni come la foto 01, immersi in vegetazione mediterranea come la foto 02 (pini marittimi, cipressi, palme, oleandri, mare all'orizzonte); terra arancio-rossa granulosa con impronte (03–04, 07–08), polvere al rimbalzo (05), righe consumate (06–08).

| Cosa serve | Migliore scelta | Licenza | Qualità / peso | Note |
| --- | --- | --- | --- | --- |
| Terra rossa base | **Poly Haven "Cracked Red Ground"** — https://polyhaven.com/a/cracked_red_ground | CC0 | 8K, 4K ZIP 86,5 MB | Terra rossa compatta screpolata: più vicina all'arancio-rosso delle foto rispetto all'attuale Red Sand |
| Terre alternative | Poly Haven **"Red Mud Stones"** (https://polyhaven.com/a/red_mud_stones), **"Red Dirt Mud 01"** (https://polyhaven.com/a/red_dirt_mud_01), **"Terrain Red 01"** (https://polyhaven.com/a/terrain_red_01); ambientCG **Ground026** (https://ambientcg.com/view?id=Ground026) | CC0 | 8K / 4K 60–100 MB | Provare in 2K–4K su un ritaglio e confrontare con la foto 03 prima di sostituire la base |
| Grana e impronte | **ambientCG Footsteps001–006** (es. https://ambientcg.com/view?id=Footsteps001), **Clay006** (https://ambientcg.com/view?id=Clay006), **SurfaceImperfections008/020** (https://ambientcg.com/view?id=SurfaceImperfections008), **TireTracks001** (https://ambientcg.com/view?id=TireTracks001) | CC0 | 1K–12K, 1–125 MB | Impronte solo neve/sabbia: da ricolorare in rosso; Clay006 ha ditate/strisciate; si possono anche ridisegnare come decalcomanie nostre |
| Pini marittimi a ombrello | **Sketchfab "Stone Pine"** (AirSickLowLander) — https://sketchfab.com/3d-models/stone-pine-3ca8be5b8d684e5e85739fd668abb254; **"Umbrella Pine"** (rhcreations) — https://sketchfab.com/3d-models/umbrella-pine-0de584cdb07a408c8e411d892cb2c9a7 | CC BY 4.0 | Stone Pine 762k tris (fotoscan, da ridurre in Blender); Umbrella Pine 13,2k tris (stilizzato) | Poly Haven non ha pini marittimi: al momento i pini in gioco sono conifere EZ-Tree. Da provare la riduzione del fotoscan |
| Cipressi | **Sketchfab "Italian Cipres"** (ReyGuitta) — https://sketchfab.com/3d-models/italian-cipres-50efbd3872d844169783e746ebf42dac; **"Provence Cypress"** (Stuffin3D) — https://sketchfab.com/3d-models/provence-cypress-fb2100b708e147d2b0a4717a8517d1a3 | CC BY 4.0 / CC0 | 428,8k tris (da ridurre) / 25,4k tris, 2K | Il secondo è dichiarato generato con IA: valutare prima di usarlo |
| Palme | **Sketchfab "Realistic HD Mediterranean fan palm"** (PlantCatalog) — https://sketchfab.com/3d-models/realistic-hd-mediterranean-fan-palm-430-1d9955a57d8b4aa3a457f58a0a9a5688 | CC BY 4.0 | 10,1k tris, 1,7 m | Nessuna palma CC0 trovata su Poly Haven; questa è leggera |
| Fioriture / arbusti | **Sketchfab "Bougainvillea"** (BenisonS) — https://sketchfab.com/3d-models/bougainvillea-02fd760652ab48b085c5d46cf9d89676; **Poly Haven "Shrub 01/02/03/04"** (https://polyhaven.com/a/shrub_02), **"Shrub Sorrel 01"**, **"Periwinkle Plant"** | CC BY 4.0 / CC0 | Bougainvillea 163,7k tris (da ridurre); Poly Haven 3,3k–282k tris | Oleandro fotoscan trovato solo da 807k tris: troppo pesante senza riduzione |
| Cielo costiero / pomeriggio | In uso: **Qwantani Late Afternoon**; alternative Poly Haven **"Spiaggia di Mondello"** (https://polyhaven.com/a/spiaggia_di_mondello), **"Venice Sunset"** (https://polyhaven.com/a/venice_sunset), **"Blue Lagoon"** (https://polyhaven.com/a/blue_lagoon) | CC0 | 16K–24K; 4K EXR 17–20 MB | Non esiste un HDRI "costiera mediterranea + pomeriggio caldo": si può tarare il colore |
| Spalti, seggiole, verde scuro | Struttura in codice (come ora) + **Sketchfab "Low poly stadium/sports arena seats"** (https://sketchfab.com/3d-models/low-poly-stadiumsports-arena-seats-6bbe4c85d2a4489dbe5918831be5d886) + **ambientCG PaintedMetal005/006**, **Poly Haven Painted Plaster Wall** | CC BY 4.0 / CC0 | Seggiolini 3,9k tris; metallo 4K 78 MB | Pubblico: le persone 3D già in progetto, più fitte |

**Priorità terra**: 1) sostituire le conifere con pini marittimi + cipressi + palme (foto 01–02); 2) terra arancio-rossa da "Cracked Red Ground" con prova a confronto con la foto 03; 3) righe consumate e polvere al rimbalzo; 4) spalti verdi pieni e fitti attorno al campo.

---

## 2. Erba — Club del giardino (riferimenti `erba/01–07`)

**Cosa chiedono le foto**: stadio verde con tribune piene come la foto 01, edifici coperti d'edera come la foto 02, campi esterni con sedie verdi e teloni come la foto 03, prato corto con strisce di taglio e righe (04–07), cielo azzurro con cumuli.

| Cosa serve | Migliore scelta | Licenza | Qualità / peso | Note |
| --- | --- | --- | --- | --- |
| Prato rasato | **ambientCG Grass005** — https://ambientcg.com/view?id=Grass005 (alternativa Grass006) | CC0 | 1K–8K: JPG 2K 38 MB, 4K 150 MB | Prato corto pulito: corrisponde meglio delle attuali "Leafy Grass" / "Grass Ground" |
| Prato consumato / bordi | **Poly Haven "Grass Ground"** — https://polyhaven.com/a/grass_ground; **"Grass Bermuda 01"** (ciuffi 3D, pesante) — https://polyhaven.com/a/grass_bermuda_01 | CC0 | 1K–16K; 4K ZIP 95 MB | Già usato per i ciuffi "Grass Medium 01": tenere per le zone consumate |
| Alberi grandi | **EZ-Tree Oak Large / Ash Large** (https://github.com/dgreenheck/ez-tree); **Poly Haven "Jacaranda Tree"** (https://polyhaven.com/a/jacaranda_tree) | MIT / CC0 | Jacaranda 312k tris, 8K, da ridurre | Nessun faggio o platano verificato: Oak/Ash di EZ-Tree o Jacaranda ridotto |
| Edere, siepi | **Sketchfab "Ivy pack"** (LOLIPOP) — https://sketchfab.com/3d-models/ivy-pack-12-variations-lowpoly-lods-0c80d67aa8fb4688bd1187518e4cc686; **"Hedge 01"** — https://sketchfab.com/3d-models/hedge-01-a4eff014b1a84d478d7297acf4eb6160; **ambientCG LeafSet029** — https://ambientcg.com/view?id=LeafSet029 | CC BY 4.0 / CC0 | Edere 5–7k tris con LOD, 2K; Hedge 49,2k tris | L'edera è il pezzo mancante per il padiglione della foto 02 |
| Fioriere e piante | **Poly Haven "Planter Box 03"** (https://polyhaven.com/a/planter_box_03), **"Periwinkle Plant"** (https://polyhaven.com/a/periwinkle_plant), **"Potted Plant 01"** | CC0 | 13k–96k tris | Fioriere del circolo; i cesti appesi fotorealistici non sono stati verificati |
| Cielo con cumuli | **Poly Haven "Kloofendal 48d Partly Cloudy"** (versione con paesaggio) — https://polyhaven.com/a/kloofendal_48d_partly_cloudy | CC0 | 2K HDR 6,18 MB, **in uso in `day.hdr` dal 26/12** | **Fatto (26/12)**: sostituisce Kloofendal 43d Clear (senza nuvole) |
| Sedie verdi, panchine | **Poly Haven "Plastic Monobloc Chair 01"** (https://polyhaven.com/a/plastic_monobloc_chair_01), **"Modular Street Seating"** (https://polyhaven.com/a/modular_street_seating) | CC0 | 3k / 25k tris | Sedia da tintare verde; già in uso una sedia arbitro |
| Materiali verdi | **ambientCG PaintedWood009A/B**, **PaintedMetal005**; **Poly Haven "Green Rough Planks"**, **"Factory Wall"**, **"Painted Plaster Wall"**; **ambientCG Fabric066** (tela da tingere verde) | CC0 | 2K 25–34 MB | Legno e metallo verdi, teloni, intonaco |
| Segnapunti, tosaerba | **Sketchfab "Scoreboard"** (CrunchCaptain) — https://sketchfab.com/3d-models/scoreboard-a69de1385cde43cda5de7b40b4451694; **"Lawn Mower Low Poly"** — https://sketchfab.com/3d-models/lawn-mower-low-poly-be7ab00cce174ef1b6045017493591c6 | CC BY 4.0 | 4,5k / 2,2k tris | Evitare modelli con marchi veri (es. tosaerba di marca) |

**Priorità erba**: 1) prato Grass005 + strisce di taglio (foto 01, 06); 2) edere sugli edifici (foto 02); 3) cielo con cumuli; 4) sedie verdi e palazzina; 5) alberi grandi attorno.

---

## 3. Indoor — Palazzetto (riferimenti `indoor/01–03`)

**Cosa chiedono le foto**: arena scura ad anfiteatro piena di pubblico, soffitto nero a tralicci con molte luci, cubo schermo e anelli led, luce blu/calda sugli spalti. **Colore del campo: non toccarlo** (resta l'ardesia attuale).

| Cosa serve | Migliore scelta | Licenza | Qualità / peso | Note |
| --- | --- | --- | --- | --- |
| Luce d'ambiente arena | **Poly Haven "Circus Arena"** — https://polyhaven.com/a/circus_arena | CC0 | 17K; 4K EXR 21,7 MB | Migliore HDRI d'arena trovato: luci calde e fari blu; non è un'arena da tennis |
| Alternativa indoor | **Poly Haven "Studio Small 07"** — https://polyhaven.com/a/studio_small_07 | CC0 | 16K; 4K EXR 22,2 MB | Luce artificiale dura e contrastata: utile per riflessi |
| Tralicci / copertura | **Sketchfab "3D Space Frame Roof Structure"** — https://sketchfab.com/3d-models/3d-space-frame-roof-structure-af84fa5d377242138c23544f86658ab6; **"AH Roof Truss"** — https://sketchfab.com/3d-models/ah-roof-truss-7871cb9fb1bb4c2fba77e0d584ba88cb | CC BY 4.0 | 103,6k tris (da ridurre/istanziare) / 5,1k tris | Il soffitto a tralicci è il dettaglio che rende l'arena della foto 01–02 |
| Sedute e spalti | **Sketchfab "Low poly stadium/sports arena seats"** (anDDDres) — https://sketchfab.com/3d-models/low-poly-stadiumsports-arena-seats-6bbe4c85d2a4489dbe5918831be5d886; **"Stadium Seating Bowl"** (r.hudson) — https://sketchfab.com/3d-models/stadium-seating-bowl-162612bea4a84decb5c52c4607b6d3b4 | CC BY 4.0 | 3,9k tris / 25,9k tris | I conteggi vengono dalle schede, non da un download di prova |
| Fari e luce | **Sketchfab "Stadium Light"** (thundermind) — https://sketchfab.com/3d-models/stadium-light-425625d154084a29a194dd2b0bb52fd5 | CC BY 4.0 | 67,5k tris | Si può anche usare un emissivo in codice + luci tre.js |
| Schermi, anelli led | Fatti in codice (canvas emissivo) | nostro | — | Niente loghi o scritte di tornei veri |
| Materiali | **ambientCG** (calcestruzzo, metallo, `PaintedMetal005`, `Fabric066`) e le texture già in progetto (`Concrete034`, `Corrugated Iron`) | CC0 | 2K | Capriate e gradoni scuri |
| Pubblico e suono | Persone 3D già in progetto; **Freesound CC0** ("Sports Crowd Various Sounds" 324756, "Crowd Ambience" 324757) | CC0 | WAV 13–58 MB | Evitare cori o inni riconoscibili |

**Priorità indoor**: 1) soffitto a tralicci con file di luci (foto 01); 2) HDRI Circus Arena; 3) cubo schermo e anelli led in codice; 4) spalti più ripidi e fitti.

---

## 4. Hard outdoor — Grande catino (riferimenti `hard/01–04`)

**Cosa chiedono le foto**: stadio serale con campo blu (colore attuale da **non toccare**), tribune enormi piene, tetto ad archi/tralicci, fari accesi, skyline in silhouette e cielo arancio-rosso del tramonto.

| Cosa serve | Migliore scelta | Licenza | Qualità / peso | Note |
| --- | --- | --- | --- | --- |
| Cielo con skyline al crepuscolo | **Poly Haven "Joburg Central Sunset"** — https://polyhaven.com/a/sunset_jhbcentral | CC0 | 24K; 4K EXR 18,2 MB | Skyline + crepuscolo, ma rosa/freddo: non arancio-rosso. Colorare in motore o usare solo la silhouette |
| Cielo al tramonto | **Poly Haven "The Sky Is On Fire"** (https://polyhaven.com/a/the_sky_is_on_fire) — **in uso in `dusk.hdr` dal 26/12**; alternative provate e scartate perché troppo fredde o poco arancio: "Cedar Bridge Sunset 2", "Joburg Central Sunset", "Venice Sunset", "Shanghai Bund" | CC0 | 1K HDR 1,46 MB (sta nel tetto di 16 MB dei cieli insieme agli altri tre) | **Fatto (26/12)**: nessun HDRI ha "skyline + cielo rosso fuoco"; il rosso-arancio viene da un velo di colore in cielo (solo sfondo, non luce) e la luce resta ai faretti, così il blu del campo non cambia |
| Archi e tetto | **Sketchfab "3D Space Frame Roof Structure"** (https://sketchfab.com/3d-models/3d-space-frame-roof-structure-af84fa5d377242138c23544f86658ab6), **"AH Roof Truss"** (https://sketchfab.com/3d-models/ah-roof-truss-7871cb9fb1bb4c2fba77e0d584ba88cb); **"ITALIAN STADIUM STEEL ROOF STRUCTURES"** (https://sketchfab.com/3d-models/italian-stadium-steel-roof-structures-f2b9bfc0f5f64f698990b2493ad901ce) | CC BY 4.0 | 103,6k / 5,1k tris (moduli); 534,9k tris (solo riferimento, troppo pesante) | Archi del tetto: si può partire da un modulo di traliccio e piegarlo in codice |
| Fari | **Sketchfab "Stadium Light"** (thundermind) — https://sketchfab.com/3d-models/stadium-light-425625d154084a29a194dd2b0bb52fd5; **"Stadium Light (RealityCapture)"** (JFN) — https://sketchfab.com/3d-models/stadium-light-realitycapture-fe1d1254cbf449849b825e5553c06e17 | CC BY 4.0 | 67,5k / 69,2k tris | Banchi di luce emissivi + poche luci vere per non pesare |
| Sedute, pubblico, suono | Come indoor: seggiolini Sketchfab 3,9k, persone già in progetto, Freesound CC0 | CC BY 4.0 / CC0 | — | — |
| Skyline | Silhouette lontane fatte in codice o da HDRI | nostro / CC0 | — | Niente edifici o marchi reali riconoscibili |

**Priorità hard**: 1) cielo serale/tramonto con skyline e colori arancio-rosso (in codice + HDRI); 2) tetto ad archi/tralicci; 3) banchi di luce; 4) spalti pieni (persone già in progetto).

---

## Ordine di lavoro consigliato

1. **Pini del Circolo dei Pini** — **fatto (26/12)**: l'ombra è accesa solo ai 6 pini più vicini al campo (`src/render/pines.ts`), misure rifatte nella Tappa 4 di `docs/REALISMO-TAPPE.md`.
2. **Cielo e luce dei tre venue all'aperto** — **fatto (26/12)**: erba con cumuli (Kloofendal 48d Partly Cloudy), hard con tramonto arancio-rosso in cielo e colore del campo invariato, terra con pomeriggio caldo; misure e schermate nel diario `docs/REALISMO-TAPPE.md`.
3. **Terra**: pini marittimi, cipressi, palme e oleandri (foto 01–02); terra arancio-rossa (foto 03–04, 07–08); righe consumate e polvere al rimbalzo (foto 05–06); spalti verdi pieni attorno al campo.
4. **Erba**: prato corto con strisce, edere, sedie verdi (il cielo con cumuli è già fatto).
5. **Indoor e hard**: tralicci, luci, HDRI e skyline; senza toccare il colore dei campi.

## Limiti di questa ricerca

- Nessun asset è stato scaricato né provato in gioco; misure, pesi e conteggi triangoli vengono dalle schede dei siti (in parte da estratti di ricerca, non da pagine ricontrollate una per una).
- Per Sketchfab i conteggi triangoli sono quelli mostrati dalla scheda: verificare licenza e download prima dell'uso.
- Mancano fonti CC0 per: pini marittimi fotorealistici, cipressi, palme, oleandri, faggi/platani, skyline con cielo rosso-arancio, HDRI di stadio gremito di sera. Serviranno riduzione in Blender, ricoloritura o lavoro in codice.
