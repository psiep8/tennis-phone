> **Documento storico del 24/12/2026 (commit `3778533`), archiviato il 25/12/2026.** È superato da `docs/PIANO-CONTINUAZIONE.md` per stato e specifiche e da `docs/FLUSSO-TASK.md` per l'ordine dei task. Resta come traccia dei requisiti del 24/12.

# Tennis: documento unico delle prossime cose da fare (versione completa)

Per l'AI di sviluppo. Progetto `psiep8/tennis-phone`, controllato al commit `3778533` (24/12, 21:50; 197 test su 197 passano).
Sostituisce le versioni precedenti di `REALISMO.md` e `FUNZIONI-NUOVE.md`: quello che è già fatto è stato tolto, quello che resta è riportato per intero.
`MOVIMENTI-E-STADI.md` resta il riferimento per clip, stadi e strumenti.

## Regole (valgono per tutto il documento)
- Segui `AGENTS.md`. **Una tappa alla volta**, poi screenshot o video, e fermati.
- Regole di gioco in `src/sim/` (deterministica, niente `Math.random`); disegno e regia fuori. Costanti in `src/config.ts`.
- Non indebolire i test. `ball.ts` e `scoring.ts` si estendono, non si riscrivono.
- Solo materiale con licenza chiara, scritto in `assets/CREDITS.md`. Niente nomi, marchi, loghi o sosia di atleti veri.
- **Niente persone, racchette o pubblico disegnati dal codice o «da cartone»**: devono venire da modelli esterni realistici. Il codice resta solo come riserva se un file non si carica.
- Ogni tappa si confronta con una **foto o un video vero**, affiancati. «Sembra bello» non basta.
- Ogni effetto ha il suo livello di qualità; misura fps, triangoli, draw call e MB prima e dopo.
- Dove serve un telefono o una TV veri, dillo: non dichiarare provato ciò che non lo è.

## Limite da sapere
Obiettivo: a prima vista deve sembrare **una ripresa TV di una partita vera**. In un browser il fotorealismo completo non è raggiungibile ovunque: volti in primo piano e folla vicina sono i punti più difficili, e sui dispositivi vecchi servono versioni ridotte. Aggiungi un livello **«ultra»** per i PC buoni, oltre a bassa, media e alta.

**Decisione per chi possiede il progetto:** `tests/diet.test.ts` impone GLB sotto 1,25 MB l'uno e 10 MB in tutto. Giocatori con dita, completi da tennis e pubblico vario non ci stanno. Prima della Tappa 2 chiedi se si può passare a un budget **per stadio caricato a richiesta**. Non cambiare il test di tua iniziativa.

---

# Parte 0 — Stato al commit `3778533`

## Già fatto (non rifarlo)
- Ombre a contatto, antialiasing temporale, scia leggera.
- Suoni d'ambiente diversi per stadio (ancora sintetizzati).
- Gioco a rete, anche per l'IA, con passanti e pallonetti (ex F6).
- Mira, potenza e tempismo da tastiera (ex F4) e da telefono (ex F7: resta la prova su telefono vero).
- Stamina (ex F8).
- Scivolate e appoggi diversi per superficie, con polvere e segni (ex F9: è la **fisica** dello spostamento, non i passi animati di R1).
- Creatore del personaggio con 6 modelli Grab3D a 24 ossa e colore del telaio (ex F10, in forma ridotta).
- Racchette GLB vere in campo e in anteprima (`sf-yanez`, avversaria `sf-rhcreations`).
- Quattro stadi diversi, cieli HDRI, texture PBR dei muri, persone scansionate nelle prime file.

## Ancora da fare (controllato nel codice)
QR nascosto e menu a percorso (F1), tipi di partita (F2), joystick (F3), servizio con lancio e tre tipi (F5), stile dei colpi (F11), footwork a passi (R1), regia tra i punti (R2), challenge (R3), telecamera misurata (R4), suoni registrati (R5).

## Cosa si vede ancora di finto (screenshot, qualità alta)
| Cosa si vede | Causa trovata | Dove si risolve |
|---|---|---|
| Racchetta tenuta molle o rovesciata, manico che attraversa il polso | lo scheletro non ha dita; la racchetta è messa sull'osso del polso | A1 |
| Giocatore da cartone, pantaloni cargo, zaino | modelli in abiti da strada | A2 |
| La pallina non ruota | `ball.ts` in `render` imposta solo la posizione | A4 |
| Gioco a volte troppo veloce | vedi le misure in A5 | A5 |
| Poco spazio di lato e dietro | limiti del giocatore troppo stretti | A6 |
| Pubblico a coriandoli, tutti uguali | l'atlante `crowd/atlas.webp` contiene **solo 4 persone** × 3 angoli | A7 |
| Terra arancione con righe a raggi e puntini scuri | foto di fango tinta, 340 strisce, granelli di 2–7 cm | G1 |
| Erba a bande lisce | ciuffi larghi e radi | G2 |
| Piramidi chiare e forme sospese dietro le tribune, alberi a cono | geometria elementare | G5 |
| Raccattapalle e giudici come statue | modelli fermi | A7 |
| Rete a quadretti neri spessi | corde troppo grosse | G4 |

---

# Ordine di lavoro
1. **A1 Impugnatura e racchetta** (priorità)
2. **A2 Giocatori** (priorità; con A1: le dita servono a entrambe)
3. **A4 Rotazione della palla** e **A5 Velocità** (piccole, subito visibili)
4. **A6 Spazio di gioco**
5. **A3 Movimenti dei colpi** + **R1 Footwork**
6. **A7 Pubblico, arbitro, raccattapalle**
7. **G1 Terra → G2 Erba → G4 Cemento, rete**
8. **R4 Telecamere → F5 Servizio**
9. **G5 Esterno e orizzonte → G6 Luce**
10. **R2 → R3 → R5 → R6**
11. **F1 → F2 → F3 → F11 → R7**

---

# Parte A — Le richieste nuove

## A1 — Impugnatura e racchetta (priorità)

### Perché oggi è sbagliata
- `src/render/human.ts`: lo scheletro ha `LeftHand` e `RightHand`, **nessun osso delle dita**. La mano non può chiudersi.
- La mano «continua l'avambraccio»: il polso non si piega mai.
- `racket.position.copy(right.wrist)`: il manico passa **per il polso**, non per il palmo.
- `GRIP = 0.08` in `racket.ts` e `GRIP = 0.12` in `mocapArm.ts` (seconda mano) sono distanze lungo il manico, non posizioni della mano.

### Come risolvere
1. **Mani con dita.** Modelli con almeno 3 ossa per dito (vedi A2). Ripiego se si tengono i corpi Grab3D: sostituire le mani con una mano chiusa già in posa sul manico.
2. **Presa nel palmo.** Aggiungi per ogni modello un punto `gripSocket` figlio dell'osso mano: centro del palmo, con posizione **e orientamento**. La racchetta si attacca lì, non al polso.
3. **Verso giusto.** Si parte dalla racchetta nel punto di contatto, si ricava la posizione della mano, poi l'IK di spalla, gomito e **polso** la raggiunge. Il polso ruota; l'asse del manico non è il prolungamento dell'avambraccio.
4. **Dita.** Posa di chiusura attorno al manico (circonferenza circa 11 cm): indice leggermente staccato a «grilletto», pollice opposto; il fondo del manico (tappo) sporge dal lato del mignolo, contro il tallone della mano.
5. **Faccia del piatto** decisa dall'impugnatura e dalla rotazione dell'avambraccio, non «sempre verso avanti».

### Impugnature per colpo (destrimane; per il mancino si specchia)
Il manico ha 8 facce; si indica dove poggia la nocca alla base dell'indice.

| Colpo | Impugnatura | Faccia |
|---|---|---|
| Servizio, smash, volée, slice | Continental | 2 |
| Diritto classico | Eastern | 3 |
| Diritto in topspin | Semi-western | 4 |
| Rovescio a una mano | Eastern di rovescio | 1 |
| Rovescio a due mani | destra Continental, sinistra sopra | destra 2, sinistra 6 |
| Attesa | destra sul manico, sinistra che sostiene il cuore della racchetta | — |

Il passaggio da un'impugnatura all'altra avviene nella preparazione (la mano sinistra gira la racchetta).
Fonti: [HEAD](https://www.head.com/en_BG/rs/stories/how-to-hold-a-tennis-racquet), [Wikipedia](https://en.wikipedia.org/wiki/Grip_(tennis)).

### Racchetta
- Le GLB Sketchfab CC BY 4.0 già presenti vanno bene come base. Controlla da vicino: corde visibili (texture con trasparenza e mipmap, non un piatto pieno), manico ottagonale con grip avvolto, tappo, lucido della vernice.
- Se il manico del modello è tondo o corto, sostituisci solo il manico con uno ottagonale e grip PBR ([ambientCG](https://ambientcg.com), CC0: cuoio o nastro).
- Nessun marchio sul telaio o sulle corde.
- Misure: lunghezza 0,685 m (già normalizzata).

**Fatto quando** (con test dove possibile):
1. Il centro del manico resta entro 1 cm dal `gripSocket` in ogni fotogramma di ogni colpo (test).
2. Nessun dito attraversa il manico, il manico non attraversa polso o avambraccio.
3. Al contatto il piatto colpisce la palla con il centro corde.
4. Primi piani di diritto, rovescio a una e due mani, servizio e volée affiancati a foto vere.

## A2 — Giocatori veri (priorità)

### Cosa c'è e perché non basta
I 6 modelli Grab3D sono persone in abiti da strada, senza dita, con texture da 432 px.

### Fonti, in ordine di prova
| Fonte | Licenza | Cosa dà | Limiti |
|---|---|---|---|
| [MPFB2](https://extensions.blender.org/add-ons/mpfb/) + [pacchetti](https://static.makehumancommunity.org/assets/assetpacks/index.html) | asset di base CC0 (programma GPL) | corpo realistico e regolabile, pelle, capelli, scheletri tra cui uno «game engine» | serve Blender; **non c'è un pacchetto sportivo** |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | MIT | 115 personaggi con scheletro, FBX, 417 animazioni | verificare che ci siano abiti sportivi; repository molto grande, scarica solo ciò che serve |

Capi nei pacchetti MPFB: magliette `Shirts 01` (CC0), gonne `Skirts 01` (CC0), scarpe `Shoes 01` (CC0) o sneaker `Shoes 02` (CC BY), pantaloncini `Pants 03` (CC BY), cappellini `Hats 01` (CC0), pelli `Skins 01/02` (CC0).

**Scartati:** completi CGTrader (licenza non aperta e senza scheletro), Universal Base Characters (stile cartone), modelli di campioni veri in vendita (vietati da `AGENTS.md`).

### Cosa deve avere un giocatore
- Proporzioni da atleta, 1,70–1,93 m; uomo e donna.
- Maglia tecnica o top, pantaloncini o gonna-pantalone, calzini, scarpe da tennis con suola piatta, fascia o cappellino, polsini. Completo modellato sul corpo in Blender, senza pelle che buca.
- Scheletro unico per tutti, **con dita**; tabella dei nomi in `retarget.ts`.
- 20–40 mila triangoli; texture 1024 (2048 per il viso in «ultra»); LOD a 8 mila per «bassa».
- Pelle con ruvidità variabile, sudore che cresce con la stanchezza (`stamina.ts`), occhi con riflesso, palpebre, capelli a «card».
- Espressioni: sforzo, delusione, esultanza. Respiro visibile. Maglia che si muove un poco (ossa extra).
- Creatore: sesso, carnagione (6), capelli (taglio e colore), maglia, pantaloncini o gonna, scarpe, accessori, racchetta. Carnagione e colori sono tinte dei materiali.

**Come procedere:** prima **un solo** giocatore completo (modello → dita → retarget → A1), confronto con una foto vera, approvazione; poi gli altri.
**Fatto quando:** in un primo piano non si scambia per un cartone e tutti i colpi si animano senza pieghe rotte a spalle, gomiti e anche.

## A3 — Movimenti dei colpi

Ogni colpo è una catena: **gambe → anche → spalle → braccio → polso → racchetta**. Se le parti partono insieme sembra un burattino.

| Colpo | Preparazione | Contatto | Finale |
|---|---|---|---|
| Diritto topspin | spalle girate, sinistra tesa di lato, racchetta alta, gambe piegate | davanti all'anca sinistra, braccio quasi disteso, piatto verticale, traiettoria dal basso in alto | sopra la spalla sinistra o attorno al busto |
| Diritto piatto | uguale, anello più piccolo | più avanti, traiettoria quasi orizzontale | lungo verso il bersaglio |
| Rovescio due mani | due mani, spalla destra verso la rete | davanti all'anca destra, braccia vicine al corpo | sopra la spalla destra |
| Rovescio una mano | sinistra sul cuore della racchetta, spalle oltre 90° | braccio teso, davanti al piede destro; sinistra va indietro | alto, petto di lato |
| Slice | racchetta alta sopra la spalla, piatto aperto | dall'alto in basso, piatto appena aperto | lungo in avanti, basso |
| Volée | split step, preparazione cortissima, racchetta davanti | pugno davanti al corpo, polso fermo | quasi nessuno |
| Pallonetto | come il colpo di partenza | piatto più aperto, da sotto | molto alto |
| Palla corta | finge lo stesso colpo | tocco morbido, piatto aperto | corto |
| Smash | di fianco, sinistra che indica la palla | più in alto possibile, davanti | diagonale verso il basso |

**Servizio**, secondo il modello in 3 fasi e 8 momenti di [Kovacs ed Ellenbecker](https://pmc.ncbi.nlm.nih.gov/articles/PMC3445225): preparazione (partenza, rilascio della palla, carico, caricamento della racchetta), accelerazione (spinta e contatto), seguito (decelerazione e chiusura). Valori di controllo medi da una [revisione di studi](https://frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2024.1432030/pdf): al punto più basso della racchetta spalla ruotata indietro di circa 130°; al contatto spalla alzata di circa 110° e gomito piegato di circa 30°.

**Regole per tutti**
- Il punto di contatto è quello della simulazione: il corpo si adatta (IK), la palla non salta.
- Varianti per altezza della palla (bassa, media, alta) e per distanza (comoda, stretta, in allungo, in corsa).
- Testa ferma sul punto di contatto per almeno 0,1 s dopo l'impatto.
- Braccio libero sempre attivo per l'equilibrio.
- Fusione tra corsa e colpo di almeno 0,15 s; dopo il finale si torna in attesa passando dal recupero, mai di scatto.
- La preparazione inizia appena si conosce il lato (vedi R1).

**Registrazioni**
| Fonte | Contenuto | Licenza |
|---|---|---|
| Tennis-MoCap (già in uso) | tutti i colpi | CC BY-SA 3.0 |
| [3DTennisDS](https://tennisdb.cs.pollub.pl) | diritto, rovescio, volée di professionisti in movimento, file C3D | nessuna licenza nominata: chiede di citare la fonte. **Scrivi agli autori prima di ridistribuire i file** |
| [KIT Motion Database](https://motion-database.humanoids.kit.edu/list/motions/?page=112) | diritto e smash | controllare i termini; parte dei file è protetta |

Nessuna di queste è stata verificata per i movimenti delle dita: le dita si animano con pose fatte a mano.
**Fatto quando:** per ogni riga della tabella c'è un video al rallentatore, di lato e da dietro, approvato.

## A4 — Rotazione visiva della palla

La fisica ha già il vettore di rotazione `ball.w`. Il disegno lo ignora.

1. `BallView.update(x, y, z, w, dt)`: ruota la mesh con un quaternione attorno all'asse di `w`.
2. Nel gioco la topspin gira a circa 2500 giri al minuto, cioè circa 40 al secondo: a 60 fps la palla sembrerebbe ferma o girare al contrario. Mostra la rotazione **rallentata** (circa 0,15–0,25 di quella vera, al massimo 8 giri al secondo), mantenendo l'asse giusto.
3. Sopra una soglia sfuma la cucitura in strisce (texture mossa) per dare l'idea di velocità.
4. La cucitura deve essere ben leggibile: controlla la GLB scelta.
5. Dopo il rimbalzo si usa la nuova `w`: si deve vedere il cambio.

| Colpo | Cosa si deve vedere |
|---|---|
| Topspin | ruota in avanti, veloce; curva che scende; salta dopo il rimbalzo |
| Slice | ruota all'indietro; galleggia, resta bassa e frena |
| Piatto | rotazione lenta, traiettoria tesa |
| Pallonetto | in avanti, arco alto |
| Palla corta | all'indietro, quasi si ferma |
| Servizio slice / kick | asse inclinato: curva di lato / salto alto verso l'esterno |

In più: scia breve solo sui colpi forti, lanugine all'impatto, deformazione minima al rimbalzo. Opzione «Palla: reale (6,7 cm) | grande (12 cm, di oggi)».
**Fatto quando:** al rallentatore si riconosce il colpo guardando solo la palla. Test: segno dell'asse per topspin e slice.

## A5 — Velocità per tipo di colpo

### Misure nel gioco di oggi (contatto a x = −12 m, altezza 1 m, qualità e profondità medie)
| Colpo | Partenza | Altezza sulla rete | Rimbalzo dopo | Dopo il rimbalzo | Rotazione |
|---|---|---|---|---|---|
| Piatto | 93 km/h | 1,92 m | 1,03 s | 46 km/h | 573 giri/min |
| Topspin | 86 km/h | 2,46 m | 1,12 s | 50 km/h | 2483 |
| Slice | 69 km/h | 2,25 m | 1,36 s | 29 km/h | 1623 |
| Pallonetto | 70 km/h | 11,4 m (punto massimo) | 2,89 s | 42 km/h | 1146 |
| Palla corta | 49 km/h | 1,36 m | 1,35 s | 25 km/h | 1146 |
| Servizio | circa 61–85 km/h (dalle costanti) | | | | |

### Riferimenti dei professionisti uomini
| Dato | Valore | Fonte |
|---|---|---|
| Diritto, media ATP | circa 121 km/h, 2713 giri/min | [ATP](https://www.atptour.com/en/news/forehand) |
| Rovescio, media ATP 2024 | circa 109 km/h, 1775 giri/min | [ATP](https://www.atptour.com/en/news/medvedev-infosys-atp-beyond-the-numbers-september-2024) |
| Rovescio sopra la rete, media | 0,73 m sopra il nastro | stessa fonte |
| Servizio piatto / slice / kick | circa 187 / 167 / 146 km/h e 1200 / 2200 / 3200 giri/min | [studio Yandell](https://old.tennisplayer.net/members/mystheavyball/john_yandell/spin_rates_axis_of_rotation/) |

Per slice, pallonetto e palla corta non ho trovato medie affidabili.

### Cosa vuol dire
I colpi da fondo del gioco sono **già più lenti** di quelli veri. La sensazione di fretta quindi non viene solo dalla velocità di partenza. Cause probabili, da verificare: camera vicina e bassa (R4), poche pause (R2), passi e preparazione che scattano (R1, A3), piatto poco teso e superfici che si distinguono poco.

### Cosa fare
1. **Scala del tempo** per il «Ritmo di gioco»: moltiplica il `dt` che alimenta il passo fisso (Realistico 1,0 · Comodo 0,88 · Facile 0,78). Rallenta tutto insieme senza cambiare traiettorie, fisica né test. È la prima cosa da fare.
2. **Distinguere di più i colpi** in `SHOT_TABLE` e tarare l'angolo di lancio (valori di partenza proposti da me, da regolare giocando):

| Colpo | Partenza | Sopra il nastro | Sensazione |
|---|---|---|---|
| Piatto | 95–110 km/h | 0,4–0,6 m | teso, poco margine |
| Topspin | 85–95 km/h | 0,9–1,4 m | alto, poi accelera e salta |
| Slice | 62–70 km/h | 0,3–0,6 m | lento, basso, scivola |
| Pallonetto | 60–70 km/h | punto massimo 8–11 m | tempo per recuperare |
| Palla corta | 40–50 km/h | 0,3–0,5 m | muore vicino alla rete |

3. **Servizio** oggi è molto lento rispetto al vero: con F5, proporre piatto 140, slice 120, kick 105 km/h, scalati dalla difficoltà. Serve alzare il contatto da 2,3 m verso 2,7 m (stima da verificare), altrimenti la palla non può partire tesa.
4. **Superfici più diverse**: oggi dopo il rimbalzo erba e cemento danno quasi gli stessi numeri. Erba bassa e veloce, terra alta e frenata, cemento in mezzo.
5. Uno script `tools/shot-report.mjs` stampa la tabella sopra per ogni colpo e superficie; i test fissano gli intervalli.

**Fatto quando:** chi gioca distingue i cinque colpi senza leggere la scritta e a «Comodo» non sente fretta.

## A6 — Spazio attorno al campo

### Il problema
- Il giocatore si ferma a `xMin = −14,5`: solo **2,6 m** dietro la linea di fondo.
- `zLimit = 4,6`: 4,6 m dal centro. La linea del singolo è a 4,1 m e quella del doppio a 5,5 m: di lato resta mezzo metro.
- Panchine, ombrelloni, fioriere e telecamere di `courtsideLayouts.ts` occupano il contorno.

### I campi veri
| Campo | Dietro la linea di fondo | Di lato (dalla linea del doppio) | Fonte |
|---|---|---|---|
| Minimo ITF internazionale | 6,40 m | 3,66 m | [ITF](https://www.itftennis.com/media/9026/court-size-org-requirements.pdf) |
| Stadio (ATP, finali a squadre) | 8,23 m | 4,57 m | [Swiss Tennis](https://www.swisstennis.ch/media/12802/tennisplaetze_erforderliche_distanzen_f.pdf) |
| Rod Laver Arena | 10,05 m | non trovato | [SuperTennis](https://www.supertennis.tv/News/Eventi-internazionali/US-Open-Arthur-Ashe-Stadium-dimensioni-fuori-righe) |
| Philippe-Chatrier | 9,75 m | circa 6,4 m | SuperTennis; [confronto](https://www.menstennisforums.com/threads/why-is-philippe-chatrier-bigger-than-all-the-other-clay-courts-or-is-it.996788/) |
| Wimbledon Centre Court | 8,23 m | circa 6,7 m | stesse fonti |
| Arthur Ashe | 8,23 m | circa 5,2 e 6,4 m | stesse fonti |

Le misure laterali dei grandi stadi vengono da una discussione che riporta un articolo: trattale come indicative.

### Valori da usare
| Stadio del gioco | Dietro | Di lato | `INNER.x` | `INNER.z` |
|---|---|---|---|---|
| Arena antica (terra) | 9,75 m | 6,4 m | 21,6 | 11,9 |
| Club del giardino (erba) | 8,23 m | 6,5 m | 20,1 | 12,0 |
| Grande catino (cemento) | 9,0 m | 5,8 m | 20,9 | 11,3 |
| Palazzetto (indoor) | 8,23 m | 4,6 m | 20,1 | 10,05 |

Oggi `INNER` è uno solo (18,5 × 10,05): rendilo **per stadio**.

- `PLAYER.xMin`: circa −18 (terra −19); `PLAYER.zLimit`: circa 7,5. Lasciare sempre almeno 0,8 m dal telone.
- `COURT.runBack` e `runSide`: per stadio, coerenti con la tabella.
- Il movimento automatico deve **usare** lo spazio: sul kick e sulle palle profonde arretra, sugli angoli stretti esce oltre la riga del doppio.
- L'IA: aggiorna i limiti e il taglio a ±5,2 m del bersaglio solo se si vuole mirare più largo (resta dentro il campo).
- Arredi: panchine e sedia arbitro ai lati della rete ma **fuori dalla corsia di corsa** (entro 1 m dal telone); telecamere e fioriere negli angoli o dietro i teloni.
- Tribune, teloni, giudici e raccattapalle si spostano di conseguenza; controlla tutte le viste, soprattutto «Vicina».

**Fatto quando:** test che il giocatore raggiunge una palla profonda e una molto angolata senza fermarsi contro un muro invisibile; nessun oggetto entra nell'area di corsa.

## A7 — Pubblico, arbitro, raccattapalle veri

### Cosa c'è già
Persone scansionate restore50 e Renderpeople (CC BY 4.0), ottime, ma quasi tutte ferme; in lontananza cartoncini ricavati da **4 sole persone**.

### Primo passo, senza scaricare nulla
Rigenera l'atlante con **tutte** le oltre 20 persone già presenti: 5 angoli, variazioni di colore degli abiti, posti vuoti, altezze diverse. Atlante 2048 o 4096.

### Animazioni e modelli esterni
| Fonte | Cosa | Licenza |
|---|---|---|
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | adulti con scheletro e animazioni | MIT. Prima scelta per pubblico animato, arbitro e giudici; controlla quali clip ci sono per seduti e applausi |
| [Free mocap pack 04, Anderson Rohr](https://andersonrohr.gumroad.com/l/mocap_pack4) | 22 clip di applausi, esultanze, telefono | licenza **non indicata** nella pagina che ho letto: controllare prima dell'uso |
| [Mocap Online, Stadium Crowd](https://mocaponline.itch.io/crowd-anims) | 108 animazioni, sedute e in piedi | **a pagamento**; di norma non si possono mettere i file in un repository pubblico. Solo se si decide di comprare |

### Per distanza
| Distanza | Cosa | Movimento |
|---|---|---|
| Prime 3–5 file | personaggi con scheletro, 20–40 varianti | guardano la palla, applaudono, si alzano, bevono, telefono, ventaglio |
| File medie | istanze con animazione leggera o animazione cotta in texture | testa e braccia, sfasati |
| Lontano | impostor fotografati dai modelli veri | ondeggiamento, almeno 2 pose |

- Nessuna fila perfetta: posti vuoti, gente sulle scale, altezze, posture, vestiti, cappelli, occhiali diversi.
- Per le istanze animate: [`@three.ez/instanced-mesh`](https://github.com/agargaro/instanced-mesh) (MIT).
- Il pubblico segue la palla con la testa, tace al servizio, esplode sui punti importanti (R5).

**Arbitro:** sul seggiolone, segue la palla, microfono, annuncia il punteggio, scende a controllare il segno sulla terra.
**Giudici di linea:** piegati con le mani sulle ginocchia durante il punto; braccio teso per «fuori», palmi giù per «buona».
**Raccattapalle:** due a rete inginocchiati, quattro agli angoli; scattano a prendere la palla, la fanno rotolare, la porgono, portano l'asciugamano. Oggi sono due scansioni adulte o ferme: servono modelli proporzionati da ragazzo in divisa, con scheletro (MPFB2 permette di regolare l'età).

**Fatto quando:** in un fermo immagine non si trovano due vicini identici, nessuno è immobile come una statua, e da lontano non sembrano coriandoli.

---

# Parte B — Terra, erba, cemento, ambiente, luce

## G1 — Terra battuta
In cima a un campo vero c'è solo un velo di mattone tritato: circa 1–2 mm a Roland Garros, sopra calcare compatto. Quindi: **superficie finissima e compatta, polvere sopra, niente sassi**.

**Base**
- Sostituisci `Red Dirt Mud` e la tinta 2,3× con una sabbia o terra **finissima** CC0 ([ambientCG](https://ambientcg.com), [Poly Haven](https://polyhaven.com)), ricolorata a mattone partendo da un campione di una foto vera.
- Togli i 560 granelli 3D e le 340 strisce a raggi.
- Due scale insieme: dettaglio ogni 0,5 m (grana, normal map) e variazione larga ogni 5–10 m (chiazze chiare e scure) per non vedere la ripetizione.
- Segni della rete da trascinare: linee parallele sottili, leggermente curve, appena visibili.
- Pochi puntini chiari di calcare, millimetrici, solo da vicino.
- Righe: nastro bianco appena in rilievo, un po' sporco di polvere rossa ai bordi.
- Umidità: dopo l'annaffiatura più scura e un poco lucida, poi asciuga e schiarisce.

**Mappa di stato del campo** (texture dinamica, una per partita)
| Canale | Significato | Effetto |
|---|---|---|
| R | polvere smossa | più chiara, grana grossa |
| G | impronta / compressione | avvallamento nella normal map |
| B | umidità | colore scuro, meno ruvida |
| A | usura fino al calcare | chiazze chiare |

Ogni appoggio stampa la **suola** (forma e spina di pesce), la scivolata lascia due scie con un bordino di polvere accumulata, la palla un ovale allungato secondo velocità e angolo. Si legge nel materiale del terreno (`onBeforeCompile` su `MeshStandardMaterial`). Spazzata a fine set con animazione.

**Polvere**
- Nuvole di particelle morbide color mattone a scivolate, partenze e rimbalzi forti: crescono, derivano col vento, si depositano in 1–2 s.
- Calzini e scarpe si sporcano di rosso durante la partita; la palla diventa rossiccia.
- Sprite di fumo o polvere: cerca pacchetti CC0 (es. Kenney Particle Pack) e controlla la licenza.

**Fatto quando:** un fotogramma dalla vista Vicina, accanto a una foto TV vera, ha colore e grana simili; dopo dieci scambi si leggono impronte e scivolate.

## G2 — Erba (stile Wimbledon)
L'erba di Wimbledon è loglio perenne tagliata a **8 mm**. A 20–30 metri i singoli fili **non si distinguono**: si vedono le bande del rullo, la terra dove è consumata e il gesso delle righe. I fili servono da vicino. Tre livelli:

| Livello | Dove | Tecnica |
|---|---|---|
| 1. Fondo | tutto il campo, sempre | PBR verde; le bande **cambiano luminosità con l'angolo di vista** (secondo la direzione in cui l'erba è piegata) |
| 2. Spessore | entro circa 20 m | «shell texturing»: 6–10 strati trasparenti sovrapposti per 8 mm totali |
| 3. Fili veri | entro circa 6 m dalla camera o dai piedi, replay, POV | fili istanziati (3 triangoli), a blocchi con LOD |

- Densità di partenza, da regolare misurando: 2.000–4.000 fili/m² nel livello 3 (circa 150–450 mila triangoli in vista); «ultra» di più, «bassa» solo livello 1.
- Ogni filo varia per altezza (6–9 mm), tinta, inclinazione; punta più chiara, base in ombra.
- I fili si **piegano sotto i piedi** (mappa di stato) e si rialzano lentamente.
- Usura: fondo campo che vira a verde-giallo e poi terra battuta chiara. Scelta a inizio partita: «primo giorno» o «finale».
- Scivolata: erba schiacciata e scura; colpo forte: zolletta e qualche filo in volo.
- Palla sulla riga: piccolo sbuffo di gesso.
- Togli i ciuffi alti fuori dal campo: anche il contorno è prato rasato.
- Riferimenti tecnici: [fili istanziati](https://al-ro.github.io/projects/grass), [erba con alpha](https://tympanus.net/codrops/2025/02/04/how-to-make-the-fluffiest-grass-with-three-js/). Si prendono le idee; controlla la licenza prima di copiare codice. Grassworks è a pagamento: non usarlo.

**Fatto quando:** nel primo piano di un replay si vedono i fili; in vista Vicina si leggono bande e usura; 60 fps sul PC di prova in «alta».

## G4 — Cemento, indoor, righe, rete, palla
- **Cemento:** acrilico con grana di sabbia fine (normal), ruvidità non uniforme, strisciate di gomma dove si frena, lanugine.
- **Indoor:** riflessi morbidi delle luci, lucido ma non specchio.
- **Rete:** corde molto più sottili, texture con trasparenza e mipmap, nastro bianco con pieghe, cinghia centrale, pali veri.
- **Palla:** feltro e cucitura da vicino, scia di movimento breve. Oggi è di 12 cm contro circa 6,7 veri: offri «Palla: reale | grande». Rotazione: vedi A4.

## G5 — Stadio, attrezzature, esterno, orizzonte

**Dentro lo stadio**
- Seggiolini con schienale, braccioli, numeri di fila; scale, corrimano, uscite, balaustre.
- Panchine con ombrellone, frigo, bottiglie, asciugamani, borsoni, racchette di riserva, orologio, rilevatore di velocità, microfoni, telecamere con operatori, buca dei fotografi.
- Fioriere vere (per l'erba fiori viola e bianchi, edera e siepi), tabellone che mostra il punteggio vero.

**Fuori, in quattro anelli**
| Anello | Distanza | Contenuto | Tecnica |
|---|---|---|---|
| 1 | 0–80 m oltre le tribune | viali, chioschi, persone, auto, lampioni, aiuole, sassi, siepi | modelli 3D istanziati |
| 2 | 80–400 m | case, palazzi, alberi, strade | LOD e [impostor](https://github.com/agargaro/octahedral-impostor) (licenza da controllare) |
| 3 | 0,4–2 km | profilo della città, grattacieli, colline | volumi semplici con facciate fotografiche, foschia |
| 4 | orizzonte e cielo | paesaggio e nuvole veri | HDRI completo |

| Stadio | Cosa c'è fuori |
|---|---|
| Arena antica (terra) | città mediterranea: tetti in cotto, pini e cipressi, rovine, colline |
| Club del giardino (erba) | periferia inglese: case in mattoni, campanile, grandi alberi, altri campi |
| Grande catino (cemento) | metropoli: grattacieli, finestre accese al tramonto, ponti |
| Palazzetto (indoor) | niente fuori; solo un'inquadratura esterna notturna per la presentazione |

**Fonti**
- Alberi: [EZ-Tree](https://github.com/dgreenheck/ez-tree), generatore per three.js (licenza MIT secondo la pagina del repository: controlla il file `LICENSE`).
- Piante, rocce, arredi, HDRI: [Poly Haven](https://polyhaven.com), CC0.
- Facciate, mattoni, asfalto, tetti: [ambientCG](https://ambientcg.com), CC0.
- Case e grattacieli: volumi costruiti nel codice con facciate CC0. Evita edifici riconoscibili.

**Orizzonte.** I cieli di oggi sono «Pure Sky», solo cielo. Usa HDRI **con paesaggio**, coerenti con lo stadio, oppure `GroundedSkybox` di three.js; poi togli le montagne a piramide. Il sole della scena deve stare dove sta il sole nella foto.

**Fatto quando:** ruotando la camera a 360° non si vedono bordi, vuoti, forme elementari o oggetti sospesi.

## G6 — Luce e «aspetto TV»
*Già fatto: ombra a contatto, antialiasing temporale, scia. Resta il resto; non duplicare ciò che c'è in `src/render/aaa.ts`.*
- Sole allineato all'HDRI, ombre a cascata (addon CSM di three.js), ombra a contatto sotto piedi e palla.
- Occlusione ambientale: [N8AO](https://github.com/N8python/n8ao) con [postprocessing](https://github.com/pmndrs/postprocessing) e antialiasing SMAA.
- Tone mapping e correzione colore per stadio; bloom leggero; profondità di campo solo nei replay.

## Budget e caricamento
- Oggi `public/` pesa 27 MB. Carica ogni stadio solo quando serve, con barra di avanzamento; obiettivo sotto 60 MB per stadio.
- Texture in KTX2 (Basis) per occupare meno memoria video.
- Obiettivi: «alta» 60 fps su PC medio; «bassa» 30 fps su dispositivi vecchi. Prova su un dispositivo vero.

---

# Parte C — Movimento, punto, replay, telecamere, suoni, POV

# R1 — Footwork, spostamenti, busto

## Perché oggi non sembra vero
In `gait.json` il passo laterale registrato va a **1,52 m/s**, la corsa indietro a **1,06 m/s**. `mocapRun.ts` lascia il posto al passo procedurale oltre 2,6 volte quella velocità: sopra circa **4 m/s di lato** e **2,8 m/s all'indietro** il mocap ha peso zero. Il gioco va fino a 7 m/s, quindi negli scambi si vede soprattutto `movePose` (`poses.ts`): gambe mosse da un seno, busto quasi fermo.

Ho controllato anche le registrazioni Tennis-MoCap: i giocatori restano in circa 1–2 metri. Contengono bene gambe e busto **dentro il colpo**, non le corse per il campo. Non ho trovato un archivio libero di footwork da tennis. Quindi il footwork va **costruito**: non accelerare i clip lenti.

## Soluzione: passi pianificati + piedi bloccati a terra
Nuovo `src/render/footwork.ts` (puro, con test). Ogni piede è in **appoggio** o in **volo**. In appoggio resta fermo nel mondo; in volo va al prossimo punto con un arco. Gambe risolte con IK a due ossa. Il bacino segue la posizione della simulazione.

| Fase | Quando | Cosa si vede |
|---|---|---|
| Attesa | palla lontana | base larga, ginocchia piegate, peso sugli avampiedi, piccoli rimbalzi |
| Split step | mentre l'avversario colpisce | saltello di 5–10 cm, atterraggio largo proprio al contatto |
| Primo passo | subito dopo | passo d'apertura verso la palla, il busto parte prima |
| Passo accostato | fino a circa 2 m | piedi che non si incrociano, busto verso la rete |
| Incrociato / scatto | oltre 2 m | un incrocio, poi corsa vera con anche verso la direzione |
| Passetti | ultimi 0,8 m | 2–4 passi brevi per mettersi alla distanza giusta |
| Appoggio | prima del colpo | piede esterno piantato (open stance) o passo dentro (neutral) |
| Recupero | dopo il colpo | incrociato e poi accostato verso il centro |
| Indietro (smash, lob) | palla alta | gira di fianco e va a passi incrociati, mai camminando all'indietro di fronte |
| Avanti, a rete | palla corta | corsa, split step prima della volée |

La scelta usa distanza, direzione e tempo disponibile, che la simulazione conosce (`predictArrival`).

## Busto (stesso peso delle gambe)
- **Unit turn:** appena si sa il lato, spalle ruotate di 80–100° e anche di 45°, **prima** che parta il braccio.
- Torsione anche/spalle che si carica in preparazione e si scarica nel colpo.
- Inclinazione legata all'**accelerazione**: in partenza si piega verso la palla, in frenata indietro.
- Palla bassa: si piegano le ginocchia, non solo la schiena.
- Testa sulla palla fino al contatto.
- Respiro e spalle più basse quando è stanco.
- Distribuisci la rotazione su `Spine02`, `Spine01`, `Spine` (oggi la posa procedurale tiene la schiena rigida).

## Riferimenti
- Registra un tennista vero (tuo video o con permesso): split step, accostati, incrociati, recupero, scivolata. 60 fps o più, camera ferma, figura intera. Converti con gli strumenti di `MOVIMENTI-E-STADI.md` 1.8.
- I video di partite in TV servono solo a guardare i tempi, non a estrarne animazioni.

## Tempi misurati sul video di riferimento
Uno scambio completo del giocatore vicino, in secondi dal colpo dell'avversario (stime a occhio, ±0,1 s):

| Tempo | Gambe | Busto e racchetta |
|---|---|---|
| 0,0 | split step: base larga, ginocchia piegate | frontale, due mani sulla racchetta |
| +0,3 | spinta e primo passo, anche che si girano | si inclina verso la palla |
| +0,35 → +0,9 | corsa vera | racchetta già portata indietro circa 0,45 s prima del contatto |
| +1,0 | appoggio molto largo (open stance), basso | spalle cariche |
| +1,15 | contatto, piedi fermi | ruota il busto, le gambe no |
| +1,3 → +1,9 | resta piantato, poi spinge con la gamba esterna | chiude il colpo, torna frontale |
| +1,9 → +2,2 | passi accostati e incrociati verso il centro | sempre rivolto alla rete |
| +2,3 | nuovo split step | |

Nel rovescio basso il ginocchio posteriore scende quasi a terra e il busto si piega in avanti; il finale passa sopra la spalla. Velocità di punta osservata: circa 7 m/s.

## Fatto quando
1. In appoggio il piede si sposta meno di 2 cm (test automatico).
2. Nessuna posa salta: ogni giunto meno di 5 cm per passo di simulazione.
3. Split step entro ±80 ms dal colpo avversario.
4. Le spalle sono già girate quando inizia lo swing.
5. Video di 20 secondi di scambio, ripreso di lato e da dietro, approvato da chi gioca.

---

# R2 — Ritmo del punto (nessuna fretta)
Oggi dopo il punto passano circa 1,7 s (ancora così) (`MATCH.pointPause`). Serve un **regista** (`src/ui/director.ts`) che tiene ferma la simulazione finché la sequenza non è finita.

| Momento | Durata | Cosa succede |
|---|---|---|
| Palla morta | 1–2 s | la palla continua a rotolare, i giocatori rallentano |
| Reazione | 2–3 s | pugno, testa bassa, sguardo al segno; il pubblico reagisce |
| Challenge | 4–6 s | solo se la palla era vicina alla riga (R3) |
| Replay | 4–10 s | solo per punti belli o importanti |
| Ritorno | 3–5 s | camminano alla posizione, asciugamano, corde |
| Punteggio | 2 s | voce dell'arbitro |
| Silenzio e palleggi | 2–4 s | il pubblico tace, poi il servizio |

- Un tasto salta la parte in corso. Impostazione «Ritmo: TV | Rapido».
- Cambi campo con panchine. Punti banali: sequenza più corta.
- **Fatto quando:** un game intero scorre senza tagli bruschi e il salto funziona sempre.

---

# R3 — Replay e challenge

**Replay:** 2–3 inquadrature (lato rete, dietro, primo piano), rallentatore 0,35× solo attorno ai colpi, dissolvenze in entrata e uscita, piedi compresi nell'inquadratura.

**Challenge:** la simulazione conosce il punto esatto del rimbalzo.
1. Calcola il margine tra l'impronta della palla e il bordo esterno della riga, con la stessa geometria che decide la chiamata.
2. Se è entro 8 cm, parte la scena: campo disegnato pulito, la camera segue la traiettoria, plana sul punto, l'impronta ovale si stampa.
3. Scritta «FUORI di 14 mm» oppure «BUONA», con attesa del pubblico (battimani ritmato, poi boato o «ohh»).
4. Opzionale: 3 richieste per set, chi sbaglia ne perde una.

Sulla terra si può mostrare anche il segno vero a terra. Non usare il nome «Hawk-Eye».
**Fatto quando:** test su palle a ±1 mm dalla riga, scena e punteggio sempre coerenti.

---

# R4 — Telecamere

## Vista «Vicina»: misurata sul video di riferimento
Registrazione dello schermo di 30 s di uno scambio in Top Spin 4 (terra). Posizione ricavata dalle righe del campo (errore 1,7 px su 992×558). **La camera non si sposta: ruota soltanto** a destra e sinistra.

Nelle coordinate del gioco (x = lunghezza del campo, z = larghezza, giocatore a x negativa):

| Valore | Misura |
|---|---|
| Posizione | `(-32.6, 8.9, 0)`, fissa |
| Punto guardato a riposo | `(-3.0, 0, 0)` (inclinazione 16,7° verso il basso) |
| `fov` verticale | 18.9° |
| Rotazione laterale | al massimo ±3,9° (circa ±2 m sul punto guardato) |
| Zoom | si allarga di circa 4,5% quando il giocatore va circa 2 m dietro la linea di fondo |

**Quando si muove.** Il bersaglio cambia circa 0,25 s dopo il colpo **dell'avversario**, verso il lato dove arriva la palla. Poi resta lì, anche mentre colpisci e recuperi, fino al colpo avversario successivo. (Regola dedotta dai tempi del video, da confermare giocando.)

**Come si muove.** Curva a S: parte piano, accelera fino a circa 7°/s, rallenta a lungo arrivando. Tre filtri in cascata con costante 0,28 s riproducono la curva misurata con errore di circa 0,2°:
```ts
const TAU = 0.28, MAX_YAW = 3.9 * Math.PI / 180;
const stage = [0, 0, 0]; // kept between frames, reset only on scene cuts

/** targetZ: lateral arrival point of the incoming ball (from the sim), updated 0.25 s after the opponent's hit */
export function broadcastCamera(cam: PerspectiveCamera, targetZ: number, dt: number) {
  let goal = MathUtils.clamp(targetZ / 3, -1, 1) * MAX_YAW; // full turn from 3 m off centre (to tune)
  const a = 1 - Math.exp(-dt / TAU);
  for (let i = 0; i < 3; i++) { stage[i] += (goal - stage[i]) * a; goal = stage[i]; }
  cam.position.set(-32.6, 8.9, 0);
  cam.lookAt(-3, 0, 29.6 * Math.tan(stage[2]));
  // TODO zoom-out: smoothly widen fov by ~4.5% when the player is ~2 m behind the baseline
  if (cam.fov !== 18.9) { cam.fov = 18.9; cam.updateProjectionMatrix(); }
}
```
Sostituisce l'attuale «vicina» (3,3 m dietro il giocatore). Con i nuovi margini di A6 ricontrolla che la camera resti davanti al muro o passi sopra. Controlla il segno di z a schermo: la camera deve girare **verso** il lato della palla.

## Media e lontana
Ferme a metà campo; se il giocatore esce oltre la riga laterale ruotano un poco, con lo stesso filtro ma più lente (0,45 s). Mai scatti, mai attraversare spalti o teli.

**Fatto quando:** un video del gioco messo accanto a quello di riferimento mostra le stesse righe nello stesso punto dello schermo e la stessa frenata.

---

# R5 — Suoni veri e pubblico
*Parziale: ogni stadio ha già un ambiente diverso, ma sintetizzato. Vanno messe le registrazioni.*

Oggi **tutti** i suoni sono sintetizzati (`tools/make-audio.mjs`). Vanno sostituiti con registrazioni.

## Fonti
| Cosa | Fonte | Licenza |
|---|---|---|
| Colpi | [pacchetto «Tennis» di jamesdrake89](https://freesound.org/people/jamesdrake89/sounds/662263/) | CC0 (verificato su questo file) |
| Colpi di un professionista | [jacklilley](https://freesound.org/people/jacklilley/sounds/338122/) | CC0 |
| Colpo singolo | [kletton97](https://freesound.org/people/kletton97/sounds/710041/) | CC0 |
| Serie di colpi | [rasskot](https://freesound.org/people/rasskot/sounds/245428/) | CC0 |
| Passi con scarpe da tennis (su piastrelle) | [SpliceSound](https://freesound.org/people/SpliceSound/sounds/170500/) | CC0 |
| Esultanza di folla (partita sportiva) | [FoolBoyMedia](https://freesound.org/people/FoolBoyMedia/sounds/397434/) | da controllare sulla pagina |

Da Freesound si scarica con un account gratuito: li scarica l'utente in `assets/audio-raw/`.
**Non mettere in un repository pubblico** file di Sonniss GDC o Pixabay: le licenze permettono l'uso dentro un'opera ma limitano la ridistribuzione dei file singoli.

## Da registrare di persona
Non ho trovato archivi liberi con colpi distinti per topspin, slice e piatto, né urli di sforzo con licenza verificata. Basta un telefono in un campo vero:
- 10 colpi per tipo: piatto, topspin, slice, volée, smash, servizio; forte e piano;
- scivolata sulla terra, stridio sul cemento, passi sull'erba;
- 3 voci per gli urli di sforzo, e l'arbitro («fuori», «fallo», punteggi).

## Motore audio
- `tools/build-audio.mjs`: taglia, normalizza e crea lo sprite dai file veri (ffmpeg).
- Almeno 6 varianti per tipo, mai due uguali di fila. Scelta per colpo, potenza e superficie.
- Posizione stereo e volume secondo distanza dalla camera; riverbero diverso per stadio (`ConvolverNode`).

## Pubblico legato alla partita
Stati: brusio → **silenzio** (dal palleggio al servizio) → «ohh» (palla vicina) → mormorio crescente oltre 8 colpi → applauso o boato secondo l'importanza (break, set, match point) → brusio ai cambi campo.
Audio e animazione degli spalti usano lo stesso stato. Il silenzio è parte del suono.
**Fatto quando:** nessun suono sintetizzato nella partita e a occhi chiusi si capisce se è stato un punto normale o un match point.

---

# R6 — Segni sul campo
*Parziale: polvere e segni di scivolata esistono in `effects.ts`. Resta la mappa di stato persistente (come in G1).*

Una texture dinamica (canvas) che copre il campo, usata dal materiale del terreno.

| Superficie | Segni |
|---|---|
| Terra | strisce di scivolata con bordo di polvere, impronte, segno ovale della palla allungato secondo velocità e angolo; spazzata a fine set |
| Erba | usura progressiva sulla riga di fondo, erba schiacciata dopo la scivolata, piccola zolla sui colpi forti |
| Cemento / indoor | strisciate di gomma leggere, lanugine della palla |

I segni nascono dagli appoggi veri di R1, non a caso. Aggiorna solo il riquadro cambiato.
**Fatto quando:** dopo un set si vede dove si è giocato e gli fps restano uguali.

---

# R7 — POV
[`kevinz917/pov-tennis`](https://github.com/kevinz917/pov-tennis) non è un gioco: trasforma un video di partita in un replay in prima persona dentro Unreal (prototipo per Windows). Non ho visto un file di licenza: **non copiarne il codice**. Le idee utili:
- occhi agganciati alla testa, con il movimento filtrato;
- sguardo sulla palla, anch'esso filtrato;
- vicino al contatto lo sguardo si aggancia alla posa del corpo;
- racchetta e braccia in vista, passaggi sfumati di circa 0,25 s.

In più: campo visivo 70–80°, piccolo movimento della testa a ogni appoggio (disattivabile, per la nausea), inclinazione nelle corse laterali, mai vedere l'interno del modello, indicatore del punto di rimbalzo ai livelli facili.

**Col telefono:** il telefono resta la racchetta e la TV mostra il POV. Fare da schermo e da racchetta insieme non funziona: mentre fai lo swing non puoi guardarlo. Una modalità con POV sul telefono e comandi a tocco è una tappa a parte.

---

# Parte D — Funzioni di gioco ancora da fare

## Resti di funzioni già fatte
- **Telefono (ex F7):** prova con un telefono vero: su 20 colpi mirati almeno 15 vanno dalla parte voluta. Va fatta da una persona. La TV scrive il colpo riconosciuto e la rotazione si vede sulla palla (A4).
- **Scivolate (ex F9):** la fisica c'è; controlla che si **veda** la posa (affondo, IK sui piedi) e non un corpo che trasla rigido. Vedi R1.
- **Personaggio (ex F10):** mancano carnagione, capelli e vestiti a scelta. Vedi A2.

## F1 — Menu iniziale e QR
Schermate:
```
Home:  Gioca · Impostazioni · Comandi
Gioca: Dispositivo (Tastiera | Joystick | Telefono)
       → Giocatori (1 | 2) → Tipo di partita → Stadio → Difficoltà
       → [solo Telefono] Collega il telefono (QR) → Partita
Impostazioni: Personaggio · Stile dei colpi · Qualità · Audio · Vista
Pausa (Esc / Start): Riprendi · Comandi · Impostazioni · Esci al menu
```
- Il QR esiste **solo** nella schermata di collegamento e nella pausa per telefono scollegato. In partita il riquadro `#pair` è nascosto del tutto, non ridotto a icona.
- Con Tastiera o Joystick non si apre nemmeno la connessione PeerJS.
- Il menu si usa per intero con tastiera, mouse, joystick e telefono.
- Cambiare stadio **non** deve ricaricare la pagina: libera la scena vecchia e costruisci la nuova.
- Scelte salvate in `localStorage` (con `try/catch`). I parametri nell'indirizzo restano validi.

**Fatto quando:** da tastiera si arriva in partita senza mai vedere un QR; col telefono, dopo il collegamento il QR sparisce; si cambia stadio senza ricollegare.

## F2 — Tipi di partita
| Nome | Regola |
|---|---|
| Tie-break | Ai 7 punti, scarto di 2 |
| Super tie-break | Ai 10 punti, scarto di 2 |
| Partita lampo | Al meglio di 3 game |
| Set corto | Ai 4 game, tie-break sul 3-3 |
| Un set | Ai 6 game (quello di oggi) |
| Al meglio di 3 set | Classica |

Aggiungi un `format` a `newMatch`; il valore predefinito lascia il comportamento attuale. Tabellone e servizio si adattano al formato.
**Fatto quando:** un test per formato arriva alla vittoria con il punteggio giusto.

## F3 — Comandi e joystick
Crea `src/input/actions.ts`: tastiera, joystick e telefono producono le stesse azioni (`muovi`, `mira`, `caricaColpo`, `colpisci`, `lancia`, `pausa`).
Joystick con la [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API) del browser: nessuna libreria. Il browser lo vede dopo la prima pressione di un tasto: scrivilo nel menu («Premi un tasto del joystick»).

| Azione | Tastiera | Joystick |
|---|---|---|
| Muovi / mira | WASD o frecce | levetta sinistra |
| Topspin | Spazio | A |
| Slice | J | B |
| Piatto | K | X |
| Pallonetto | L | Y |
| Palla corta | I | RB |
| Scatto | Shift | RT |
| Pausa | Esc | Start |

Mostra le icone dei tasti del dispositivo usato ([Kenney Input Prompts](https://kenney.nl/assets/input-prompts), CC0).

## F5 — Servizio
1. **Rimbalzi:** il giocatore palleggia a terra finché non parti.
2. **Lancio** (primo tasto): la mano alza la palla, che sale e scende con fisica vera.
3. **Colpo** (secondo tasto): il momento migliore è al punto più alto raggiungibile. La barra lo mostra.

| Tipo | Tasto | Effetto |
|---|---|---|
| Piatto | K / X | Il più veloce, poco margine sulla rete |
| Slice | J / B | Curva laterale, rimbalzo basso |
| Kick | Spazio / A | Rimbalzo alto verso l'esterno, il più sicuro |

La mira si sceglie dentro il riquadro di servizio durante il lancio. Col telefono: tocco su «Lancia», poi swing; il tipo viene dal gesto.
**Fatto quando:** i tre servizi si distinguono a occhio per traiettoria e rimbalzo; falli e doppi falli funzionano.

## F11 — Stile dei colpi
In Impostazioni si sceglie un preset per colpo, con anteprima animata. Nomi inventati, mai di atleti veri.
Registrazioni in Tennis-MoCap con swing puliti (da aggiungere alla tabella `STROKES` di `build_clips.py`):

| Colpo | Candidati |
|---|---|
| Diritto | `jgacosta`, `jarua_Derecha_18seg`, `cferrero`, `adorozco` |
| Rovescio a una mano | `astrejos`, `jsguevara_Reves_10seg` |
| Rovescio a due mani | `jarua`, `jgacosta`, `secheverri`, `mrios` |
| Servizio | `jgacosta`, `secheverri`, `jsgiraldo`, `jdescobar` |
| Smash | `jarua`, `jpcardona`, `lvargas` |
| Volée | da scegliere insieme (diritto e rovescio della stessa persona) |

Ho controllato solo che il programma trovi swing puliti, **non** che gli stili si vedano diversi. Genera i clip, guardali in `/mocap-preview.html` e tieni 3 preset per colpo, quelli davvero distinguibili. `astrejos`, `jangel`, `lvargas` e `mrios` sono donne: utili per il personaggio femminile.
Lo stile cambia solo l'aspetto, non la forza del colpo. Licenza CC BY-SA 3.0 (già in uso).

---

# Prompt da dare all'AI insieme a questo file
> Leggi `AGENTS.md` e questo documento. Il codice è al commit `3778533` o successivo: controlla prima cosa è cambiato. Lavora **solo sulla prima tappa non fatta** dell'«Ordine di lavoro». Scrivi un piano breve, implementa, esegui `npm test` e `npm run build`, mostra screenshot o video affiancati a un riferimento vero, aggiorna `assets/CREDITS.md`, poi fermati. Non disegnare persone, racchette o pubblico con geometria fatta a mano. Se un asset richiede un account, un pagamento o ha licenza dubbia, chiedimelo.

## Non verificato
- Nessuna prova su telefono o TV veri.
- Qualità, abiti e dita dei modelli MPFB2 e Rocketbox: da controllare aprendoli.
- Licenze di 3DTennisDS, KIT e del pacchetto mocap di Rohr.
- Misure laterali dei grandi stadi: fonti indirette.
- Velocità e margini proposti per il gioco sono punti di partenza, da regolare giocando.
