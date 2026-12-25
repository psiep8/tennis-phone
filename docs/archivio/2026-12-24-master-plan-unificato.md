> **Documento storico del 24/12/2026, archiviato il 25/12/2026.** Riferimento di dettaglio per realismo, superfici (G1, G2, G4), ambiente (G5, G6), persone (A7), footwork (R1), camere (R4), suoni (R5), segni (R6) e POV (R7). Per stato attuale, priorità e ordine di lavoro valgono `docs/FLUSSO-TASK.md` e `docs/PIANO-CONTINUAZIONE.md`: se un punto qui sotto li contraddice, vince il piano nuovo.

# TENNIS PHONE — MASTER PLAN UNIFICATO
## Funzioni, realismo visivo e simulativo, superfici fotorealistiche, stadi e ambiente completo

**Documento operativo per l'IA di sviluppo**  
**Repository:** https://github.com/psiep8/tennis-phone  
**Data della verifica web:** 24 dicembre 2026  
**Obiettivo:** unire integralmente `FUNZIONI-NUOVE.md` e `REALISMO.md`, mantenendone contenuti, requisiti, tabelle, formule, ordine e criteri di accettazione, e aggiungere un programma tecnico vincolante per portare il gioco al massimo livello di realismo visivo e comportamentale ottenibile nel browser.

---

# PARTE 0 — ISTRUZIONE GENERALE E OBIETTIVO ASSOLUTO

Agisci come un team senior multidisciplinare composto da technical director, sviluppatori Three.js/WebGL, gameplay programmer, esperti di biomeccanica del tennis, character artist, technical artist, environment artist, specialisti PBR e shader, animatori, esperti di motion capture, lighting artist, sound designer, specialisti di crowd simulation, QA e performance engineering.

La missione è trasformare Tennis Phone in un videogioco di tennis 3D con **massimo realismo umano, sportivo, materico, ambientale e audiovisivo**, mantenendo l'esperienza attuale: il computer/TV mostra la partita e il telefono può funzionare da racchetta tramite QR e riconoscimento del movimento.

## 0.1 Che cosa significa “100% realismo” in questo progetto

“100% reale” è il requisito artistico e qualitativo di riferimento: il risultato deve essere il più vicino possibile a una ripresa televisiva di una partita vera, non un gioco cartoon, low-poly, arcade o stilizzato.

Non dichiarare però una fedeltà fisica assoluta o impossibile. Traduci l'obiettivo in criteri misurabili e verificabili:
- nessun elemento principale deve apparire come un primitivo, un cartoncino piatto o un manichino quando è visibile dalla telecamera di gioco;
- personaggi, movimenti, superfici e illuminazione devono reggere inquadrature televisive e ravvicinate;
- ogni materiale deve reagire alla luce in modo plausibile;
- ogni interazione visibile deve avere una causa coerente nella simulazione;
- il dettaglio deve degradare gradualmente con distanza e qualità grafica, senza pop-in evidente;
- non sacrificare la giocabilità, il frame time o la compatibilità per aggiungere dettaglio invisibile.

L'obiettivo non è aggiungere indiscriminatamente poligoni. È costruire una pipeline coerente di geometria, materiali PBR, texture, shader, animazione, fisica, illuminazione, audio e regia.

## 0.2 Le tre superfici sono il fondamento del gioco

La priorità visiva e simulativa numero uno è:

1. **Terra rossa (clay):** deve sembrare vera anche in primo piano e durante scivolate, frenate, rimbalzi e impatti. Deve avere una superficie granulare stratificata, polvere rossa fine, particelle, segni, impronte, scie, accumuli e variazioni causate dal gioco.
2. **Erba naturale (grass):** deve sembrare un vero campo in erba rasata da tennis, con milioni di fili/lamine d'erba rappresentati in modo efficiente, orientamento, densità, variazioni cromatiche, strisce di taglio, vento, ombre, usura e interazione con scarpe e pallina. Il riferimento estetico è un campo da tennis naturale di livello Wimbledon, senza copiare marchi o loghi.
3. **Cemento (hard court):** deve avere materiale acrilico/sportivo credibile, grana fine, rugosità, microvariazioni, segni d'uso, linee integrate nel materiale, ombre di contatto e risposta coerente della pallina e delle scarpe.

Queste superfici non possono essere soltanto una texture piatta più qualche particella. Devono essere sistemi di rendering e interazione.

## 0.3 Vincoli inderogabili

Prima di qualsiasi modifica:
- leggere integralmente `AGENTS.md` e le skill pertinenti;
- esaminare il master corrente e il codice reale, non soltanto i documenti;
- non riscrivere il progetto da zero;
- non cambiare stack o introdurre un motore/physics engine senza approvazione esplicita;
- mantenere TypeScript strict, Vite, Three.js, WebGLRenderer come prima scelta, PeerJS e Howler.js;
- mantenere `src/sim/` pura e deterministica: niente Three.js, DOM o `Math.random`; rispettare fixed timestep e test;
- estendere `ball.ts` e `scoring.ts`, non riscriverli;
- non indebolire o cancellare test;
- una milestone alla volta, con file toccati, piano di verifica e prova visiva prima di proseguire;
- nessun asset di licenza ignota;
- registrare ogni asset in `assets/CREDITS.md`, con URL, autore, licenza esatta, modifiche e condizioni;
- non usare nomi, marchi, loghi o identità di tornei/atleti reali;
- non affermare che un test, una misura FPS o una verifica visiva sia stata eseguita se non è stata realmente eseguita.

## 0.4 Prima fase obbligatoria: audit dello stato attuale

I due documenti sorgente fotografano commit differenti:
- `FUNZIONI-NUOVE.md`: commit `a356692`, 114 test passati.
- `REALISMO.md`: commit `11bfbae`, 127 test passati.

Il master pubblico consultato il 24/12/2026 è più avanti di entrambi in alcune aree. Il README attuale documenta le tappe M0–M5, nove skill `tennis-*`, dodici skill esterne, cartelle `src/`, `tests/`, `assets/`, `docs/`, `public/`, `worker/` e `third-party-licenses/`. Il `package.json` pubblicato dichiara `three` ^0.188.0, `typescript` ^7.1.2 e `vite` ^8.4.5, con script `test`, `typecheck` e `build`.

Il master contiene documentazione più recente in `docs/ASSETS.md`, `docs/MOVIMENTO-E-VISTE.md`, `docs/STADI-E-REPLAY.md`, `docs/QUALITA-E-SUONI.md` e `docs/COLPI.md`. Queste pagine contengono già elementi non presenti o superati nei due file sorgente. In particolare:
- modelli di palline e racchette, rete, sedia arbitro, tribune e pubblico sono già importati;
- sono documentate quattro superfici e parametri fisici distinti;
- sono documentati effetti di polvere/zolle, segni sul terreno e ombre;
- sono documentati stadi, anello di spalti, seggiolini, tabellone, torri faro e pubblico;
- sono documentati quattro punti di vista e replay;
- sono documentati livelli di qualità e un sistema audio già presente.

**Attenzione: le pagine del repository non sono tutte necessariamente sincronizzate tra loro.** Per esempio, le descrizioni del pubblico e dei test variano tra documenti. Il codice effettivo del branch `master` e i test correnti sono la fonte di verità. L'IA deve creare una matrice “presente / parziale / assente / obsoleto / da verificare” per ogni funzionalità, citando file e simboli reali.

### Audit da produrre prima di programmare

1. Rilevare SHA completo del commit `master` esaminato e data/ora della verifica.
2. Leggere `AGENTS.md`, `README.md`, `PRODUCT.md`, `DESIGN.md`, `package.json`, `assets/CREDITS.md`, tutte le skill e tutti i documenti `docs/` pertinenti.
3. Esaminare i sorgenti di `src/sim/`, `src/render/`, `src/audio/`, `src/ui/`, `src/controller/`, `src/net/`, `worker/` e `tests/`.
4. Eseguire, se l'ambiente lo consente, `npm test`, `npm run typecheck` e `npm run build`, registrando output, numero di test, errori e commit.
5. Confrontare i risultati con i numeri riportati nei documenti, senza assumere che siano ancora attuali.
6. Aprire il gioco nel browser e produrre screenshot/video di tutte le superfici e viste disponibili.
7. Ispezionare il campo da vicino e dalla telecamera TV: terra, erba, cemento, linee, rete, scarpe, rimbalzi e scivolate.
8. Misurare FPS e frame time su hardware dichiarato, risoluzione e browser dichiarati. Non usare un solo dato di sviluppo come benchmark universale.
9. Controllare che ogni GLB/texture/audio sia presente, effettivamente caricato, correttamente orientato, in scala e licenziato.
10. Consegnare un report con gap analysis e piano ordinato prima di modificare file.

## 0.5 Risultati più recenti emersi da `docs/ASSETS.md` del master

La lettura delle sezioni più recenti del documento `docs/ASSETS.md` modifica in modo importante la gap analysis: **terra, erba, stadi e ambiente non partono da zero**. Il master documenta già un lavoro concreto e progressivo.

Elementi documentati nelle sezioni più recenti:
- Terra rossa: `ground-clay.glb` da photoscan PBR Poly Haven, base color 2048, normal/ARM 1024, overlay trasparente 4096 con strisce rastrellate, zone consumate, granelli e linee; inoltre 560 granelli 3D con `InstancedMesh`.
- Erba: `ground-lawn.glb` da photoscan PBR, overlay con strisce di taglio e zone consumate, più circa 15.000 ciuffi fotografici a croce. Questo è un primo livello di dettaglio, ma non equivale ancora a un tappeto di lamelle individuali dense e deformabili come richiesto in questo master plan.
- Paesaggio: terreno esteso fino a 520 × 520 m, colline, montagne, paesi, skyline notturno, nuvole, cielo, sole e anelli di alberi istanziati.
- Stadi: anello procedurale, quattro venue distinte, seggiolini modellati, ringhiere, cartelloni senza marchi reali, tabelloni, torri faro e una club house con torre dell'orologio per il campo in erba.
- Arredo a bordo campo: panchine, ombrelloni, fioriere, palme, monstere, telecamera e due modelli di raccattapalle statici/di posa. Questo non prova ancora un ciclo comportamentale completo dei raccattapalle.
- Pubblico: scansioni umane e atlante fotografico per le sagome lontane, ma la documentazione descrive ancora un numero limitato di persone 3D animate rispetto alla capienza delle tribune. L'obiettivo successivo è varietà e animazione credibile, non soltanto aumentare il numero di copie.
- Rete: ricostruita in codice, con corde, nastro, pali, deformazione e vibrazione al contatto.
- Ultima sezione consultata: tappa S1 del Club del giardino, datata 24/12, con `src/render/venues/grass.ts`, gradinate rettangolari, tettoie, club house, siepi e tabellone manuale.
- La documentazione riporta 128 test passati per il blocco del Club del giardino, con typecheck e build puliti. Questo è un risultato documentato nel file, non una nuova esecuzione dei test da parte di chi redige questo piano.

### Discrepanze da non ignorare

`docs/ASSETS.md` contiene sezioni storiche e successive che riportano quantità diverse di spettatori, test e asset. Per esempio, una sezione descrive 32 persone per venue, un'altra 52, un'altra 72; il numero dei test varia tra 58, 105, 110, 126, 127 e 128 in momenti diversi. Questi numeri non devono essere sommati o trattati come contemporanei. L'IA deve leggere il codice corrente e la cronologia delle sezioni per stabilire lo stato effettivo.

### Conseguenza per il piano

Non ricostruire da zero `src/render/nature.ts`, `backdrop.ts`, `stadium.ts`, `bowl.ts`, `stands.ts`, `courtside.ts`, `venues/` o i materiali già presenti. Prima misurare e confrontare il risultato corrente con i criteri P0. Il lavoro nuovo deve essere incrementale: sostituire/estendere ciò che non raggiunge la qualità richiesta, conservando ciò che funziona e i relativi test.

---

---

# PARTE 1 — REQUISITI AGGIUNTIVI DI REALISMO TOTALE

Questa parte aggiunge requisiti ai due documenti originali. Non sostituisce né accorcia le specifiche F1–F11 e R1–R8 riportate integralmente nelle appendici.

## 1.1 Terra rossa fotorealistica — priorità P0

### Aspetto del materiale
Realizzare la terra come superficie di particelle minerali/brick dust compattate, non come un semplice piano rosso:
- colore base con variazioni sottili tra rosso mattone, ocra, terra umida e polvere asciutta;
- microgranularità visibile nelle inquadrature ravvicinate;
- texture PBR tileable ad alta qualità: albedo/base color, normal, roughness, height/displacement e AO dove disponibile;
- variazione macro e micro a scale diverse, senza pattern ripetuto evidente;
- impronte, righe di scivolata, solchi, zone compattate e accumuli laterali;
- polvere fine che si stacca da scarpe, frenate, scivolate e impatti;
- segni di rimbalzo della pallina con forma, orientamento e intensità coerenti;
- pulizia/spazzatura del campo tra set o secondo il ritmo di gioco, se implementata.

### Geometria e shader
Valutare una soluzione ibrida:
1. terreno base con materiale PBR;
2. normal/height microdetail nello shader;
3. decal o texture dinamica per impronte e scie;
4. particelle GPU/CPU per polvere e granelli;
5. eventuali piccoli granuli geometrici solo in aree vicine e selezionate, mai milioni di mesh indipendenti;
6. mappa dinamica del campo aggiornata solo nelle regioni modificate;
7. variazione di ruvidità e compattazione guidata dagli eventi di simulazione.

La polvere deve essere composta da particelle con dimensione, massa apparente, velocità, gravità, drag, colore e opacità variabili. Deve essere illuminata coerentemente e non apparire come pallini luminosi o coriandoli. La scia deve nascere dalla zona di contatto e seguire la direzione della scivolata.

### Interazione e comportamento
- Le scivolate devono lasciare una scia allungata, non una macchia circolare.
- Il piede deve spostare la polvere in direzione coerente.
- La palla deve lasciare un'impronta ellittica coerente con velocità e angolo d'impatto.
- Le zone calpestate devono cambiare temporaneamente colore, roughness e micro-rilievo.
- La polvere deve decadere nel tempo e non restare sospesa senza motivo.
- Le particelle non devono essere generate a ogni frame in modo casuale e non deterministico: gli eventi devono derivare dalla simulazione e usare seed riproducibili.
- Gli effetti visivi non devono alterare la fisica di `src/sim/ball.ts` o la deterministica simulazione, salvo una modifica fisica esplicitamente progettata e testata.

### Riferimenti open source iniziali
- Poly Haven `Red Mud Stones`: https://polyhaven.com/a/red_mud_stones — texture CC0; verificare se la sua natura “mud stones” è adatta come dettaglio secondario, non usarla automaticamente come materiale principale di un campo professionale.
- Poly Haven `Raked Dirt`: https://polyhaven.com/a/raked_dirt — CC0, terreno rastrellato; utile per variazione e dettaglio, ma non è una texture specifica di terra rossa da tennis.
- Poly Haven `Dirt Aerial 02`: https://polyhaven.com/a/dirt_aerial_02 — CC0, terreno compatto/eroso, utile per macrovariazione.
- ambientCG `Ground026`: https://ambientcg.com/view?id=Ground026 — CC0, clay/flat ground/mud, acquisizione fotogrammetrica.
- ambientCG `Ground025`: https://ambientcg.com/view?id=Ground025 — CC0, clay/dirt/mud, acquisizione fotogrammetrica.

L'IA deve cercare ulteriori texture CC0 che rappresentino specificamente terra battuta rossa, brick dust, crushed brick, red clay court, fine granular clay e tennis clay. Se non esiste un asset CC0 adatto, creare un materiale originale procedurale o una texture derivata da fotografie realizzate appositamente e autorizzate. Non spacciare una texture generica di fango per una scansione di terra rossa professionale.

### Riferimenti fisici
La documentazione ITF descrive strati costruttivi per campi in terra e in erba. Per la terra, il top layer è fine crushed aggregate; la fonte tecnica ITF indica una stratigrafia con strati granulari e una pendenza per il drenaggio. La composizione varia da campo a campo: non inventare una composizione universale.
- ITF Court Construction: https://www.itftennis.com/media/2234/courts-court-construction.pdf
- Approfondimento sulla terra rossa e polvere di mattone: https://www.atptour.com/en/news/clay-court-converts-2024-inside-the-game

Usare questi riferimenti per la plausibilità visiva, non per cambiare arbitrariamente i coefficienti fisici già calibrati nel gioco.

## 1.2 Erba naturale fotorealistica — priorità P0

### Obiettivo visivo
Il campo deve leggere come erba naturale tagliata e curata per tennis professionistico:
- tappeto fitto e continuo;
- fili/lamine d'erba individualmente leggibili nelle inquadrature vicine;
- varietà controllata di tonalità verdi e leggere variazioni di salute/umidità;
- strisce di taglio e direzione delle fibre coerenti;
- ombre e auto-occlusione tra fili;
- movimento sottile al vento;
- erba schiacciata, piegata o consumata in prossimità delle zone di gioco;
- bordi e aree esterne più alte e irregolari, se coerenti con il luogo;
- linee bianche integrate nel manto e non semplicemente fluttuanti sopra di esso.

### Dato reale di riferimento
Wimbledon dichiara che l'erba dei Championships è composta al 100% da perennial ryegrass e viene mantenuta a un'altezza di taglio di 8 mm. La stessa fonte spiega che il rimbalzo dipende in larga parte dal terreno sottostante, non soltanto dall'erba.
Fonte ufficiale: https://www.wimbledon.com/en_GB/about/grass_courts.html

Quindi il gioco deve rappresentare un tappeto da tennis molto corto: non ciuffi da prato ornamentale alti 2–5 cm sul rettangolo di gioco. Le singole lamelle possono avere una geometria visibile e leggermente variabile, ma l'altezza media del tappeto deve rispettare il riferimento di circa 8 mm per l'ambientazione ispirata ai campi di Wimbledon. Non usare marchi o loghi Wimbledon nel gioco.

### Rendering dei fili d'erba
Non creare ogni filo come Mesh indipendente. Implementare e confrontare:
- GPU instancing / `InstancedMesh` o `InstancedBufferGeometry`;
- blade geometry a pochi triangoli con base ancorata al terreno;
- densità distribuita deterministicamente con seed;
- variazione di lunghezza, inclinazione, curvatura, colore e orientamento;
- shader vertex per vento, piegamento e ritorno elastico;
- shader fragment con translucenza/subsurface approximation e variazione per altezza;
- LOD per distanza e dimensione sullo schermo;
- culling per celle/patch e frustum;
- densità massima concentrata nelle zone che la telecamera vede e nelle aree di gioco;
- normal map e roughness map del terreno sottostante;
- ombre di contatto semplificate per evitare un costo eccessivo.

Il riferimento richiesto è “migliaia o milioni di fili percepiti”, non milioni di draw call o oggetti JavaScript. L'implementazione deve essere GPU-friendly.

### Interazione erba-scarpe-palla
- I passi devono piegare e comprimere localmente i fili d'erba.
- La zona di atterraggio deve restare schiacciata per un breve tempo e poi recuperare.
- Le scivolate devono lasciare una traccia di erba appiattita o consumata, non una nuvola di polvere rossa.
- I cambi di direzione devono avere una risposta visiva coerente con l'appoggio e con la perdita di aderenza.
- La pallina deve interagire con il manto e il sottosuolo: non attribuire all'erba da sola tutto il comportamento del rimbalzo.
- La direzione del taglio deve influire sull'aspetto del manto e, se giustificato e calibrato, su una componente minima di attrito.

### Riferimenti open source iniziali
- Poly Haven `Leafy Grass`: https://polyhaven.com/a/leafy_grass — CC0, mappe diffuse, displacement, mask, normal e roughness; materiale di superficie, non sostituisce la geometria dei fili.
- Poly Haven `Sparse Grass`: https://polyhaven.com/a/sparse_grass — CC0, utile per aree esterne e variazioni del terreno, non per il tappeto fitto del campo.
- Poly Haven `Withered Grass`: https://polyhaven.com/a/withered_grass — CC0, utile per aree usurate o secche.
- Demo di instancing Three.js con 100.000 copie: https://al-ro.github.io/projects/grass/ — riferimento tecnico, verificare la licenza del codice e degli asset prima di riutilizzare qualsiasi parte.
- Esempio Zephyr: https://github.com/RetherSzu/zephyr — riferimento di architettura shader/instancing; verificare licenza del repository prima di copiare codice.
- Grass Shader Template: https://github.com/FeliDipi/Grass — codice e demo Three.js/R3F, verificare licenza e compatibilità; non introdurre React Three Fiber se il progetto non lo usa.
- `threejs-grass-water-shaders`: https://github.com/boona13/threejs-grass-water-shaders — esempio shader Three.js, verificare licenza, dipendenze e compatibilità con Three.js 0.188.
- Documentazione `InstancedMesh`: https://threejs.org/docs/pages/InstancedMesh.html
- Documentazione `ShaderMaterial`: https://threejs.org/docs/pages/ShaderMaterial.html

### Test visivi obbligatori dell'erba
- screenshot macro a livello del terreno;
- telecamera bassa che mostra le lame e il contatto scarpa-erba;
- vista televisiva dall'altra parte del campo;
- confronto prima/dopo una partita completa;
- confronto con e senza vento;
- prova con qualità bassa/media/alta;
- misurazione di draw calls, triangoli, GPU time e frame time.

## 1.3 Cemento realistico — priorità P1

- Materiale acrilico da campo sportivo con roughness e microgranularità.
- Variazioni cromatiche e usura non uniformi ma molto sottili.
- Linee dipinte con spessore e bordo coerenti.
- Segni di gomma e scivolata in aree di frenata.
- Piccole tracce di feltro e polvere della pallina.
- Ombre di contatto sotto scarpe, pallina, rete e oggetti.
- Risposta della pallina e attrito calibrati sulla superficie, mantenendo i test fisici.

Usare mappe CC0 di cemento/asfalto/acrilico soltanto dopo aver verificato che rappresentino una superficie sportiva plausibile. Evitare crepe, macchie e sporco eccessivi: un campo professionale è mantenuto.

## 1.4 Personaggi principali — fotorealismo umano P0

I due atleti devono essere credibili da vicino e in vista TV:
- anatomia, proporzioni, muscolatura e postura naturali;
- volto, occhi, palpebre, denti, orecchie e capelli;
- pelle con microvariazioni, roughness, tonalità e dettagli non plastici;
- mani con dita correttamente modellate e presa della racchetta;
- vestiti sportivi con cuciture, pieghe, tensioni e movimento;
- scarpe da tennis con suola e dettagli;
- accessori coerenti;
- differenze fisiche e di stile tra personaggi, senza stereotipi;
- sudore solo se visivamente e tecnicamente credibile;
- nessun clipping visibile tra pelle, capelli, vestiti, racchetta o corpo.

La scelta di MPFB/MakeHuman va valutata come pipeline di generazione e authoring, non come garanzia automatica di fotorealismo. Il modello va controllato, rifinito e ottimizzato in Blender e poi esportato in glTF/GLB.

Fonti:
- MPFB: https://www.makehumancommunity.org/mpfb/index.html
- Repository MPFB2: https://github.com/makehumancommunity/mpfb2
- Blender: https://www.blender.org/
- Blender Extensions MPFB: https://extensions.blender.org/add-ons/mpfb/

Controllare la licenza del software, dei dati base, dei vestiti, delle texture, delle acconciature e degli output separatamente. La licenza GPL del plug-in non equivale automaticamente alla licenza di ogni asset o contenuto creato.

## 1.5 Animazione umana e biomeccanica — priorità P0

Integrare e mantenere le specifiche R1 e F9:
- split step temporizzato sul colpo avversario;
- primo passo esplosivo;
- passi accostati e incrociati;
- corsa vera, non gambe mosse da un seno;
- foot locking;
- IK a due ossa;
- appoggi, frenate, rotazioni di bacino e spalle;
- unit turn prima dello swing;
- preparazione e recupero della racchetta;
- testa e sguardo sulla pallina;
- flessione delle ginocchia sulle palle basse;
- scivolate specifiche per terra;
- passi corti e baricentro basso sull'erba;
- split step e arresto più netto sul cemento;
- stanchezza che cambia postura e respirazione;
- retargeting con mappatura delle ossa;
- blending senza scatti;
- nessun foot sliding, compenetrazione o teleport.

Motion capture: preferire registrazioni autorizzate e riprese originali a 60 fps o più, camera ferma e figura intera. Le riprese di partite TV possono servire come riferimento temporale, ma non si devono estrarre animazioni o contenuti protetti senza permesso.

## 1.6 Personale in campo — priorità P1

Oltre ai due atleti, creare persone credibili e con ruoli distinti:
- arbitro principale sulla sedia;
- giudici di linea, se previsti dal formato dello stadio;
- raccattapalle ai lati e dietro il campo;
- addetti al campo e personale di servizio;
- eventuale personale medico o organizzativo sullo sfondo.

Ogni ruolo deve avere:
- posizione corretta e coerente con le regole del tennis;
- abbigliamento neutro, senza marchi reali;
- animazioni contestuali e non ripetute in loop evidente;
- attenzione visiva alla palla e ai giocatori;
- comportamenti durante servizio, scambio, punto morto, cambio campo e replay;
- LOD e animazione semplificata a distanza.

I raccattapalle devono avere movimenti naturali: attesa, accovacciamento, raccolta della pallina, passaggio/rotolamento della palla al giocatore, ritorno alla posizione. Non devono muoversi durante lo scambio in modo incongruo.

L'arbitro deve restare seduto in modo plausibile, muovere testa e busto, chiamare il punteggio e reagire ai punti. Non deve essere una figura statica o in posa a T.

## 1.7 Pubblico e tribune — priorità P1

Obiettivo: tribune che sembrino occupate da persone vere, non da una massa di copie.
- modelli umani con varietà di età adulta, corporatura, carnagione, capelli e abbigliamento;
- posizioni sedute e in piedi;
- animazioni di attesa, applauso, sorpresa, reazione, conversazione discreta, uso del telefono e cambio postura;
- testa e sguardo che seguono l'azione per i personaggi più vicini;
- reazioni sincronizzate allo stato audio e agli eventi della partita;
- nessuna sincronizzazione perfetta e innaturale tra tutti gli spettatori;
- niente ripetizione visibile di pochi modelli nelle prime file;
- LOD per distanza: personaggi 3D vicino, modelli semplificati a media distanza, crowd cards o shader solo molto lontano e non riconoscibili come sagome piatte dalla camera di gioco;
- evitare che la folla lontana abbia un aspetto “cartonato” nelle inquadrature televisive.

La crowd simulation deve essere deterministica dove necessario e leggera. Usare `InstancedMesh`, atlanti, animazioni a gruppi, clip condivisi e LOD. Non creare migliaia di AnimationMixer indipendenti se non è sostenibile.

## 1.8 Stadio e ambiente completo — priorità P1/P2

Realizzare un luogo completo, non un campo sospeso nel vuoto:
- tribune e gradinate con seggiolini individuali e variazioni credibili;
- corridoi, scale, parapetti, ringhiere, coperture e strutture;
- tabelloni, orologi, segnaletica inventata, fari e impianti;
- panchine giocatori, sedie, asciugamani, borse, bottiglie, contenitori di palline;
- recinzioni, cancelli, rete perimetrale e pali;
- vialetti, aiuole, fiori, siepi, prati, alberi e arbusti;
- case, club house, edifici di servizio, palazzi e grattacieli dove coerenti con la location;
- parcheggi, strade, lampioni e arredi urbani;
- colline, montagne, skyline e orizzonte;
- cielo fisicamente plausibile, sole, nuvole e foschia atmosferica;
- indoor con struttura, soffitto, travi, pannelli, luci e pareti;
- dettagli ambientali coerenti con il tipo di impianto e con la distanza.

Non inserire elementi casuali solo per riempire la scena. Costruire un contesto geografico/architettonico coerente per ogni stadio. L'orizzonte deve essere composto da geometria e/o skyline credibile, non da un fondale nero o da sagome casuali.

## 1.9 Oggetti di scena e materiali

Ogni oggetto visibile deve avere:
- scala reale o plausibile;
- pivot e orientamento corretti;
- materiale PBR coerente;
- texture con scala fisica corretta;
- ombre e contatto con il terreno;
- dettagli appropriati alla distanza;
- licenza verificata.

Includere: sedie, panchine, borse, asciugamani, bottiglie, cestini, tubi per palline, raccattapalle, cartelloni neutri, pali, reti, cavi, faretti, fiori, vasi, pietre, ghiaia, mattoni, legno, metallo, vetro, cemento, asfalto e vegetazione.

## 1.10 Illuminazione, cielo e atmosfera

- HDRI/sky coerente con l'ambiente.
- Direzione e temperatura del sole plausibili.
- Ombre morbide ma leggibili.
- Contact shadows per gli oggetti vicini.
- Esposizione coerente tra campo e spalti.
- Nebbia atmosferica con distanza e colore realistici, non una foschia che nasconde difetti.
- Illuminazione artificiale con intensità, decadimento e temperatura corretti.
- Nessun bloom esagerato o saturazione da arcade.
- Gestione corretta del tone mapping e dello spazio colore.
- Replay con profondità di campo o motion blur soltanto se non compromettono la leggibilità.

Fonti tecniche:
- Three.js `ShaderMaterial`: https://threejs.org/docs/pages/ShaderMaterial.html
- Three.js `InstancedMesh`: https://threejs.org/docs/pages/InstancedMesh.html
- Three.js `GLTFLoader`: https://threejs.org/docs/pages/GLTFLoader.html

## 1.11 Audio realistico e sincronizzazione audiovisiva

Mantenere e ampliare R5 e le specifiche audio già presenti:
- suono delle corde per tipologia e potenza del colpo;
- rimbalzo distinto per terra, erba e cemento;
- passi e scivolate specifici per superficie;
- impatto sulla rete;
- respiro e sforzo;
- raccattapalle e personale, se appropriato;
- pubblico che tace prima del servizio, reagisce durante gli scambi e applaude secondo il punto;
- riverbero specifico per stadio;
- ambienza esterna e interna;
- suoni sincronizzati con le animazioni e gli eventi reali.

Utilizzare registrazioni originali o audio CC0/compatibile, verificando la licenza del singolo file. Non assumere che la licenza generale di una piattaforma si applichi a ogni singolo audio.

## 1.12 Prestazioni e qualità grafica

Il realismo deve essere scalabile:
- **Bassa:** gioco fluido, silhouette e materiali leggibili; ridurre particelle, ombre, folla e densità di erba, ma non compromettere la leggibilità del campo.
- **Media:** superfici PBR, ombre essenziali, erba istanziata a densità controllata, pubblico ibrido e segni principali.
- **Alta/Ultra:** massima densità di fili d'erba percepita, microdettaglio terra, particelle, ombre, pubblico animato e materiali completi.

Aggiungere benchmark ripetibili:
- risoluzione e device pixel ratio;
- browser e GPU;
- FPS medio, 1% low e frame time p50/p95;
- draw calls;
- triangoli visibili;
- memoria texture/GPU stimata;
- tempo di caricamento;
- tempo di compilazione shader;
- comportamento in 10 minuti di partita;
- prove con TV 1080p e 4K quando disponibili.

Il numero di triangoli non è da solo una misura di qualità o prestazione. Dare priorità a frame time, draw calls, overdraw, fill rate, memoria e stabilità.

---

# PARTE 2 — RICERCA WEB E RISORSE OPEN SOURCE

Queste sono risorse iniziali emerse dalla ricerca, non un elenco di asset automaticamente approvati. Prima dell'uso l'IA deve riaprire la pagina ufficiale, verificare la licenza della singola risorsa e annotare la versione/data.

## 2.1 Materiali e texture

| Risorsa | Uso candidato | Licenza dichiarata / verifica |
|---|---|---|
| [Poly Haven](https://polyhaven.com/) | Texture PBR, HDRI, modelli ambientali | Tutti gli asset dichiarati CC0 dalla pagina licenza |
| [Poly Haven license](https://polyhaven.com/license) | Verifica condizioni | CC0; uso commerciale e redistribuzione consentiti |
| [Red Mud Stones](https://polyhaven.com/a/red_mud_stones) | Microvariazione di terra rossa/mud | CC0; verificare idoneità visiva |
| [Raked Dirt](https://polyhaven.com/a/raked_dirt) | Microdettaglio terreno | CC0 |
| [Dirt Aerial 02](https://polyhaven.com/a/dirt_aerial_02) | Macrovariazione suolo | CC0 |
| [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Materiale base erba | CC0 |
| [Sparse Grass](https://polyhaven.com/a/sparse_grass) | Aree esterne e bordi | CC0 |
| [Withered Grass](https://polyhaven.com/a/withered_grass) | Zone usurate/secche | CC0 |
| [ambientCG Ground026](https://ambientcg.com/view?id=Ground026) | Argilla/terreno piatto fotogrammetrico | CC0 |
| [ambientCG Ground025](https://ambientcg.com/view?id=Ground025) | Terra/argilla/fango | CC0 |

## 2.2 Personaggi e strumenti 3D

| Risorsa | Uso candidato | Licenza / attenzione |
|---|---|---|
| [Blender](https://www.blender.org/) | Modellazione, retopology, UV, rig, bake, export | Software open source; verificare separatamente gli asset |
| [MPFB](https://www.makehumancommunity.org/mpfb/index.html) | Generazione personaggi umani | Software GPL; controllare licenze dei dati e asset |
| [MPFB2 GitHub](https://github.com/makehumancommunity/mpfb2) | Sorgente e pipeline Blender | Repository open source; licenza GPL indicata nel progetto |
| [MakeHuman Community](https://www.makehumancommunity.org/) | Generazione e asset umani | Verificare singoli contenuti |
| [Mesh2Motion](https://mesh2motion.org/) | Rigging/animazione e pipeline personaggi | Verificare versione e licenza effettiva dei singoli contenuti |

## 2.3 Erba GPU e shader

| Risorsa | Uso candidato | Attenzione |
|---|---|---|
| [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) | Molte copie della geometria con poche draw call | API ufficiale; usare la versione installata |
| [Three.js ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial.html) | Shader custom per lame d'erba e terreno | API ufficiale; compatibilità WebGLRenderer |
| [Instancing grass demo](https://al-ro.github.io/projects/grass/) | Esempio 100.000 copie con shader e vento | Riferimento tecnico; verificare licenza del codice e texture |
| [Zephyr grass renderer](https://github.com/RetherSzu/zephyr) | Esempio GPU instancing e vento | Verificare licenza e dipendenze prima di riutilizzare |
| [FeliDipi Grass](https://github.com/FeliDipi/Grass) | Shader grass in Three.js | Verificare licenza; non adottare R3F senza approvazione |
| [threejs-grass-water-shaders](https://github.com/boona13/threejs-grass-water-shaders) | Shader grass/wind/interazione | Verificare licenza e compatibilità Three.js 0.188 |

## 2.4 Modelli ambientali

| Risorsa | Uso candidato | Attenzione |
|---|---|---|
| [Quaternius](https://quaternius.com/) | Modelli 3D CC0, vegetazione e props | Verificare la licenza del pack specifico e lo stile; molti pack sono stilizzati |
| [KayKit Forest Nature Pack](https://kaylousberg.com/game-assets/forest-nature-pack) | Alberi, cespugli, rocce, erba | CC0 dichiarato, ma stile low-poly/stilizzato: usare solo se adatto a elementi lontani o non usarlo |
| [Kenney](https://kenney.nl/assets) | Props e UI | Verificare licenza CC0 del pack specifico; diversi asset sono stilizzati |
| [Stuffin3D Nature](https://stuffin3d.com/free-nature-3d-models) | Possibili modelli PBR naturali | Verificare singolo asset, licenza e qualità prima dell'integrazione |
| [glTF 2.0](https://registry.khronos.org/glTF/) | Formato di scambio per modelli, materiali e animazioni | Standard aperto |

## 2.5 Ricerca obbligatoria ulteriore

Prima di chiudere la progettazione, cercare almeno 30 risorse realmente pertinenti, se ne esistono 30 valide. Non raggiungere il numero includendo asset stilizzati o con licenza dubbia solo per riempire la lista.

Cercare separatamente:
- texture clay tennis court, crushed brick, red brick dust, fine clay particles;
- texture acrylic hard court, sports surface, outdoor court;
- grass blades scans, ryegrass, perennial ryegrass, lawn close-up, turf PBR;
- modelli umani realistici e abbigliamento sportivo;
- animazioni tennis e mocap sportivo;
- modelli di arbitri, raccattapalle e spettatori;
- stadi tennis, tribune, seggiolini, panchine, tabelloni e fari;
- alberi, fiori, rocce, case, club house, edifici e skyline;
- HDRI di cielo e ambienti sportivi;
- audio CC0 per tennis e pubblico.

Per ogni risultato registrare:
1. nome e autore;
2. URL della pagina ufficiale e URL di download;
3. licenza SPDX o nome legale completo;
4. prova della licenza della singola risorsa;
5. uso commerciale consentito;
6. modifica consentita;
7. redistribuzione consentita;
8. attribuzione richiesta;
9. formato, dimensioni, texture e polycount;
10. compatibilità con Three.js/glTF;
11. motivo della scelta o dello scarto.

---

# PARTE 3 — ROADMAP DI INTEGRAZIONE

Le funzioni originali F1–F11 e il realismo R1–R8 restano integralmente vincolanti. La sequenza finale deve però tenere conto dello stato reale del master.

## Milestone 0 — Audit master e baseline

- Verificare commit, sorgenti, test, skill, asset e documenti.
- Creare matrice di stato F1–F11, R1–R8 e nuove specifiche.
- Registrare screenshot/video e benchmark baseline.
- Nessuna modifica al codice prima dell'approvazione del piano.

**Accettazione:** report con SHA, test reali, build, elenco file e stato di ogni requisito.

## Milestone 1 — Superfici PBR e pipeline di rendering

- Verificare i materiali correnti di terra, erba e cemento.
- Creare materiali PBR distinti e calibrati.
- Correggere scala UV, tiling, normal, roughness, AO e height.
- Migliorare luce, cielo, tone mapping e ombre.
- Stabilire reference scene e telecamere di confronto.

**Accettazione:** tre superfici già convincenti come materiali anche senza effetti particellari; nessun tiling evidente; test su camera TV e close-up.

## Milestone 2 — Terra rossa dinamica

- Integrare texture CC0 verificate o materiale procedurale originale.
- Implementare mappa dinamica per impronte, scivolate e segni della palla.
- Polvere particellare fisicamente plausibile.
- Scie e accumuli legati agli appoggi.
- Pulizia/spazzatura tra set, se prevista.

**Accettazione:** video di scivolata, frenata e rimbalzo; segni coerenti; nessuna alterazione involontaria della fisica.

## Milestone 3 — Erba naturale GPU

- Creare campo erboso basato su ryegrass corto come riferimento estetico.
- Implementare blade instancing, wind shader, variazione cromatica e LOD.
- Implementare piegamento locale su appoggi e scivolate.
- Gestire linee, strisce di taglio e usura.
- Non usare ciuffi alti da prato ornamentale sul campo da gioco.

**Accettazione:** close-up e camera TV; fili visibili e densi; altezza del tappeto coerente con riferimento di 8 mm; frame time documentato.

## Milestone 4 — Cemento e interazioni comuni

- Materiale hard court PBR.
- Usura, scie di gomma, segni di feltro.
- Contact shadows.
- Test di rimbalzo e audio per superficie.

**Accettazione:** materiali distinguibili senza affidarsi soltanto al colore.

## Milestone 5 — Footwork, busto, retargeting e mocap

- Implementare R1 e F9 in modo completo.
- Migliorare piedi bloccati, IK, unit turn, accelerazione, frenata e recupero.
- Integrare clip mocap e testare retargeting.
- Registrare clip originali autorizzati per movimenti non disponibili.

**Accettazione:** video di scambio da lato e dietro; piedi stabili; nessuno scatto; approvazione di un giocatore reale.

## Milestone 6 — Personaggi fotorealistici e personalizzazione

- Valutare MPFB2/Blender e alternative.
- Creare personaggi maschili e femminili con componenti modulari.
- Migliorare pelle, occhi, capelli, mani, vestiti e scarpe.
- Preservare F10 e F11, scheletro condiviso e retargeting.
- Ottimizzare GLB e texture.

**Accettazione:** personaggi riconoscibilmente umani da vicino e in vista TV; tutte le combinazioni senza clipping; budget per personaggio verificato.

## Milestone 7 — Ufficiali, raccattapalle e personale

- Arbitro con animazione contestuale.
- Raccattapalle con raccolta e restituzione palline.
- Giudici di linea e personale secondo stadio.
- Posizionamento e comportamenti coerenti.

**Accettazione:** video di un punto completo con ruoli e comportamenti credibili.

## Milestone 8 — Pubblico e tribune

- Verificare la folla già esistente e risolvere documentazione discordante.
- Aumentare varietà di modelli e animazioni.
- Implementare LOD e crowd reactions.
- Rendere realistici seggiolini, gradinate, scale, ringhiere e coperture.

**Accettazione:** nessuna ripetizione evidente in prima fila; reazioni differenziate e sincronizzate con audio e gioco.

## Milestone 9 — Stadio, club e ambiente esterno

- Completare oggetti, arredi, vegetazione, fiori, pietre, edifici e skyline.
- Creare ambientazioni coerenti per ogni stadio.
- Migliorare cielo, orizzonte, luci e atmosfera.
- Curare indoor e outdoor separatamente.

**Accettazione:** vista panoramica dello stadio e viste di gioco; niente fondali vuoti o oggetti sospesi.

## Milestone 10 — Regia, replay, challenge, ritmo e POV

- Implementare e verificare R2–R4 e R7.
- Integrare replay e challenge con la geometria reale del rimbalzo.
- Evitare scatti e tagli bruschi.
- Mantenere leggibilità e comfort.

**Accettazione:** video di un game completo, replay e challenge coerenti.

## Milestone 11 — Audio e rifinitura

- Sostituire progressivamente gli audio sintetici con registrazioni autorizzate.
- Sincronizzare animazioni, folla e mix.
- Rifinire suoni specifici per superfici e ambienti.

**Accettazione:** sessione di gioco completa senza placeholder audio non dichiarati.

## Milestone 12 — Ottimizzazione, accessibilità e release

- Verificare livelli bassa/media/alta/ultra.
- Test su più GPU e browser.
- Profilazione CPU/GPU/memoria.
- Controllo di caricamento, dispose e leak.
- Test telefono reale, TV reale e due giocatori.
- Aggiornare documentazione e crediti.

**Accettazione:** build, test, video, screenshot, benchmark e inventario licenze.

---

# PARTE 4 — CRITERI DI ACCETTAZIONE GENERALI

Una milestone non è conclusa solo perché il codice compila.

Ogni milestone deve fornire:
1. elenco file modificati;
2. motivazione delle modifiche;
3. skill caricate;
4. asset aggiunti e licenze;
5. test automatici aggiunti;
6. esito `npm test`;
7. esito `npm run typecheck`;
8. esito `npm run build`;
9. screenshot o video del risultato reale;
10. FPS/frame time e hardware di prova, quando la milestone incide sul rendering;
11. problemi residui;
12. istruzioni per la prova manuale dell'utente.

Non passare alla milestone successiva senza approvazione dell'utente.

## Criteri qualitativi finali

- Il giocatore deve sembrare un atleta umano, non un manichino.
- Le gambe devono avere appoggi credibili e i piedi non devono pattinare.
- I colpi devono essere coordinati con la racchetta e la pallina.
- La terra deve mostrare granuli, polvere, impronte e scie coerenti.
- L'erba deve essere un tappeto fitto di lame corte e leggibili, non un piano verde con ciuffi decorativi.
- Il cemento deve avere materiale sportivo credibile.
- Le superfici devono cambiare il movimento e il rimbalzo in modo coerente.
- Arbitro e raccattapalle devono avere un comportamento riconoscibile.
- Il pubblico deve essere umano, vario e reattivo.
- Seggiolini, panchine, reti, attrezzature e architetture devono essere in scala e poggiare correttamente.
- L'ambiente deve continuare oltre il perimetro del campo fino a un orizzonte credibile.
- Nessun asset privo di licenza verificata.
- Prestazioni misurate e non dichiarate per supposizione.

---

# PARTE 5 — FONTI WEB VERIFICATE DURANTE LA PREPARAZIONE

Le seguenti fonti sono state consultate il 24/12/2026. La verifica della pagina non sostituisce la verifica della licenza del singolo file al momento del download.

### Repository e stato del progetto
- Repository master: https://github.com/psiep8/tennis-phone
- Regole `AGENTS.md`: https://github.com/psiep8/tennis-phone/blob/master/AGENTS.md
- `docs/ASSETS.md`: https://raw.githubusercontent.com/psiep8/tennis-phone/master/docs/ASSETS.md
- `docs/MOVIMENTO-E-VISTE.md`: https://raw.githubusercontent.com/psiep8/tennis-phone/master/docs/MOVIMENTO-E-VISTE.md
- `docs/STADI-E-REPLAY.md`: https://raw.githubusercontent.com/psiep8/tennis-phone/master/docs/STADI-E-REPLAY.md
- `docs/QUALITA-E-SUONI.md`: https://raw.githubusercontent.com/psiep8/tennis-phone/master/docs/QUALITA-E-SUONI.md
- `docs/COLPI.md`: https://raw.githubusercontent.com/psiep8/tennis-phone/master/docs/COLPI.md
- `assets/CREDITS.md`: https://raw.githubusercontent.com/psiep8/tennis-phone/master/assets/CREDITS.md

### Licenze e asset
- Poly Haven licensing: https://polyhaven.com/license
- Poly Haven Red Mud Stones: https://polyhaven.com/a/red_mud_stones
- Poly Haven Raked Dirt: https://polyhaven.com/a/raked_dirt
- Poly Haven Dirt Aerial 02: https://polyhaven.com/a/dirt_aerial_02
- Poly Haven Leafy Grass: https://polyhaven.com/a/leafy_grass
- Poly Haven Sparse Grass: https://polyhaven.com/a/sparse_grass
- Poly Haven Withered Grass: https://polyhaven.com/a/withered_grass
- ambientCG Ground026: https://ambientcg.com/view?id=Ground026
- ambientCG Ground025: https://ambientcg.com/view?id=Ground025
- MPFB: https://www.makehumancommunity.org/mpfb/index.html
- MPFB2 source: https://github.com/makehumancommunity/mpfb2

### Standard tecnici
- Three.js InstancedMesh: https://threejs.org/docs/pages/InstancedMesh.html
- Three.js ShaderMaterial: https://threejs.org/docs/pages/ShaderMaterial.html
- Three.js GLTFLoader: https://threejs.org/docs/pages/GLTFLoader.html
- Khronos glTF: https://registry.khronos.org/glTF/

### Fonti sportive
- Wimbledon — Grass Courts: https://www.wimbledon.com/en_GB/about/grass_courts.html
- ITF — Court Construction: https://www.itftennis.com/media/2234/courts-court-construction.pdf
- ATP — Clay court composition and behaviour: https://www.atptour.com/en/news/clay-court-converts-2024-inside-the-game

---

# APPENDICE A — FUNZIONI-NUOVE.MD (TESTO ORIGINALE INTEGRALE)

Il testo seguente è riportato integralmente dal file `FUNZIONI-NUOVE.md` fornito dall'utente. È mantenuto come specifica sorgente e non viene sintetizzato.

---

# Funzioni nuove: menu, comandi, giocabilità, personaggio

Documento per l'AI di sviluppo. Progetto `psiep8/tennis-phone`, controllato al commit `a356692` (114 test passano; mocap M1–M4 già in partita).

## Regole
- Segui `AGENTS.md`. **Una tappa alla volta**, poi fermati e fai provare.
- Le regole di gioco stanno in `src/sim/` (pura e deterministica, niente `Math.random`); le costanti in `src/config.ts`.
- Non indebolire i test. Ogni regola nuova ha i suoi test. `ball.ts` e `scoring.ts` si **estendono**, non si riscrivono.
- Stadi, modelli e movimenti: vedi `MOVIMENTI-E-STADI.md`.

## Com'è oggi (da cambiare)
| Cosa | Oggi |
|---|---|
| Direzione dei colpi | Il bersaglio è casuale (`matchShots.ts`, `hitBall`). Il telefono invia `direction`, ma il gioco non lo usa. |
| Potenza | Il giocatore non la controlla con la tastiera. |
| Servizio | Un solo tasto, senza rimbalzi né lancio. |
| Rete | Il giocatore si ferma alla riga del servizio (`PLAYER.xMax = -6.4`). |
| Partita | Solo set a 6 game. |
| QR | Il riquadro «Telefono» compare anche a chi gioca con la tastiera. |
| Cambio campo | La pagina si ricarica e il telefono va ricollegato. |

---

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

## F4 — Mira, potenza, tempismo (tastiera e joystick)
1. **Tieni premuto** il tasto del colpo: la barra della potenza si riempie.
2. Mentre tieni premuto, le frecce o la levetta **mirano** (sinistra/destra = angolo, su/giù = profondità). Il giocatore rallenta.
3. **Rilascia** per colpire: conta quanto sei vicino al momento ideale.

Il bersaglio nasce dalla mira, non dal caso. Il caso resta solo come piccolo errore:
```
errore = base(difficoltà) × (1 + tempismo² × 3) × (1 + potenza² × 0.8) × (1 + stanchezza) × scomodità
```
- Perfetto: errore quasi nullo, più velocità, lampo e suono dedicati.
- Presto/tardi: la palla esce verso un lato, con la scritta «Presto» o «Tardi».
- Molto sbagliato: oltre all'errore laterale, **abbassa l'angolo di lancio** (rete) o alzalo (fuori). Oggi il calcolatore del tiro supera quasi sempre la rete: senza questo gli errori in rete restano rari.
- Potenza alta = più veloce ma più rischiosa. Potenza bassa = sicura e attaccabile.
- Segno a terra del punto mirato, visibile a Facile e Normale.

**Fatto quando:** con tempismo perfetto e stessa mira, la palla cade entro 0,5 m dal punto, a ogni prova.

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

## F6 — A rete
- `PLAYER.xMax` da -6,4 a circa -1,0; avversario e movimento automatico di conseguenza.
- Volée senza rimbalzo: preparazione corta, mira attiva, niente carica lunga.
- Smash su palla alta; pallonetto come risposta di chi è passivo.
- L'IA attacca la rete sulle palle corte e tira passanti o pallonetti se ci sei tu.

## F7 — Telefono
Il giocatore si muove **da solo**; chi ha il telefono fa solo i colpi.
| Gesto | Risultato in TV |
|---|---|
| Basso → alto | Topspin |
| Alto → basso | Slice |
| Dritto, veloce | Piatto |
| Dal basso, lento | Pallonetto |
| Breve e leggero | Palla corta |
| Sopra la testa | Servizio / smash |

Diritto o rovescio lo decide il lato della palla. La TV scrive il colpo riconosciuto («Diritto slice») e la rotazione si vede sulla palla.

**Direzione.** I sensori da soli non dicono con precisione dove vuoi tirare. Usa soprattutto il **tempismo**, come Wii Sports:
- in anticipo: incrociato;
- al momento giusto: centrale;
- in ritardo: lungolinea.

(Per un destro, di diritto; di rovescio i lati si invertono.) Il campo `direction` del gesto aggiunge al massimo un 30% di correzione, dopo una calibrazione di tre swing (sinistra, centro, destra).
La potenza viene dalla velocità dello swing.
**Fatto quando:** su 20 colpi mirati da un telefono vero, almeno 15 vanno dalla parte voluta. Va provato da una persona.

## F8 — Stamina
Valore 0–100 per entrambi i giocatori, in `src/sim/stamina.ts`.
- **Cala:** metri corsi, scatto (il doppio), colpi a piena potenza, allunghi, scivolate, scambi oltre 8 colpi.
- **Recupera:** tra un punto e l'altro (+15), ai cambi campo (+35), a ogni set (piena).
- **Effetti sotto 60:** velocità fino a -20%, partenza più lenta, errore fino a +60%, potenza massima fino a -12%.
- Vale anche per l'IA. Superficie: terra consuma di più (scambi lunghi), erba meno.
- Barra piccola sotto il nome; sotto 30 il giocatore si piega e respira tra i punti.

**Fatto quando:** dopo uno scambio di 20 colpi si vede e si sente la differenza, senza che il gioco diventi ingiocabile.

## F9 — Gambe e superfici
| Campo | Movimento | Fisica |
|---|---|---|
| Terra | Scivolata di 0,5–1,5 m verso la palla difficile, scia di polvere e segno | Frenata lunga, colpo possibile durante la scivolata |
| Erba | Passi piccoli, baricentro basso, rara perdita di appoggio | Cambi di direzione lenti |
| Cemento / indoor | Split step, arresto secco, scivolata corta solo in allungo | Ripartenza rapida |

- Si scivola quando la palla è lontana e la velocità supera 4 m/s.
- Questi movimenti **non sono nel mocap**. Falli con posa d'affondo e IK sui piedi (`retarget.ts`), oppure da video di una scivolata vera (strumenti in `MOVIMENTI-E-STADI.md`, 1.8).
- Polvere e segni: estendi `src/render/effects.ts`.

## F10 — Personaggio
Scelte: sesso, carnagione (6), capelli (5 per sesso) e colore (6), maglia, pantaloncini o gonna, scarpe, fascia o cappellino, colore racchetta. Anteprima 3D che ruota.

`player.glb` è un corpo unico: non si possono cambiare capelli o vestiti. Serve un corpo base a pezzi.

| Base | Pro | Contro |
|---|---|---|
| [Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) (CC0) | 6 corpi, 20 acconciature, leggeri | Stile meno fotografico; niente abiti da tennis |
| [MPFB2](https://extensions.blender.org/add-ons/mpfb/) (asset base CC0) | Più realistico, vestiti e scarpe | Va preparato in Blender |

Consiglio: MPFB2 per tenere il realismo; Universal Base Characters se serve fare presto. Controlla la licenza di ogni capo o capello aggiunto.
- Un solo scheletro per tutti; in `retarget.ts` aggiungi la tabella dei nomi delle ossa.
- Carnagione e colori = tinte dei materiali, non modelli diversi.
- Meno di 6 MB per personaggio completo.

**Fatto quando:** tutte le combinazioni si animano senza pelle che buca i vestiti.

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

## Ordine
F1 → F2 → F3 → F4 → F5 → F6 → F8 → F7 → F9 → F10 → F11.
F7 richiede un telefono vero; F10 è la più lunga.

---

# APPENDICE B — REALISMO.MD (TESTO ORIGINALE INTEGRALE)

Il testo seguente è riportato integralmente dal file `REALISMO.md` fornito dall'utente. È mantenuto come specifica sorgente e non viene sintetizzato.

---

# Realismo: footwork, punto, replay, telecamere, suoni, campo

Per l'AI di sviluppo. Progetto `psiep8/tennis-phone`, controllato al commit `11bfbae` (127 test passano).
Gli altri documenti restano validi: `MOVIMENTI-E-STADI.md`, `FUNZIONI-NUOVE.md`.

## Regole
- Segui `AGENTS.md`. Una tappa alla volta, poi mostra un **video** o screenshot e fermati.
- Regole di gioco in `src/sim/` (deterministica). Tutto il resto è disegno o regia.
- Solo materiale con licenza chiara, registrato in `assets/CREDITS.md`. Niente nomi, marchi o loghi veri.
- Ogni tappa deve reggere anche a qualità bassa.

## Ordine
**R1 Footwork e busto (priorità assoluta)** → R2 ritmo del punto → R3 replay e challenge → R4 telecamere → R5 suoni e pubblico → R6 segni sul campo → R7 POV → R8 grafica.

---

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
Oggi dopo il punto passano circa 1,7 s (`MATCH.pointPause`). Serve un **regista** (`src/ui/director.ts`) che tiene ferma la simulazione finché la sequenza non è finita.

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
Sostituisce l'attuale «vicina» (3,3 m dietro il giocatore). Controlla il segno di z a schermo: la camera deve girare **verso** il lato della palla.

## Media e lontana
Ferme a metà campo; se il giocatore esce oltre la riga laterale ruotano un poco, con lo stesso filtro ma più lente (0,45 s). Mai scatti, mai attraversare spalti o teli.

**Fatto quando:** un video del gioco messo accanto a quello di riferimento mostra le stesse righe nello stesso punto dello schermo e la stessa frenata.

---

# R5 — Suoni veri e pubblico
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

# R8 — Grafica
In ordine di resa:
1. Luci e cielo HDRI ([Poly Haven](https://polyhaven.com), CC0), ombre a contatto sotto i piedi.
2. Occlusione ambientale: [N8AO](https://github.com/N8python/n8ao) con [postprocessing](https://github.com/pmndrs/postprocessing) (controlla le licenze nei repository).
3. Materiali PBR per terreno, erba e muri ([ambientCG](https://ambientcg.com), CC0).
4. Antialiasing SMAA, esposizione e colore per ogni stadio.
5. Profondità di campo e scia solo nei replay.

Ogni effetto ha il suo interruttore per qualità; misura gli fps prima e dopo.
