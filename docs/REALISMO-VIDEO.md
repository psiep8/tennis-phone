# Dal nostro gioco al video: il salto di realismo (ricerca del 25/12 notte)

## 0. In una riga

Il video (45,78 s, un punto intero con tre replay) ha la finitura di un gioco AAA: atleti adulti realistici,
animazioni da cattura, un circolo diurno con alberi veri, teloni, ombre delle fronde sul campo e camera da
trasmissione. Il nostro gioco oggi ha un ragazzo in maglietta (modello Grab3D, 24 ossa), uno stadio con pubblico
a cartoncini e sfondi disegnati. **Il divario non si colma con ritocchi a luce e telecamera: servono persone vere
e ambiente vero.** Non è impossibile; non è nemmeno veloce. Qui c'è la ricerca, i sette punti del proprietario
tradotti in lavoro e le decisioni che servono per partire.

## 1. Cosa ho guardato

- Il video allegato dal proprietario (1280×720, 60 fps): fotogrammi a 0,5 / 3 / 8 / 12 / 16 / 21,5 / 26,8 /
  28,6 / 31,5 / 36 / 40 / 44 s. Tempi e colpi sono in `VIDEO-RIFERIMENTO.md` (§1–§7): è lo stesso filmato.
- Le nostre schermate: `docs/screenshots/realismo/tappa3/dopo-{hard,grass}-tv.png` e
  `docs/screenshots/realismo/tappa2/vicina-{hard,grass,clay}-alta.png`.
- Il codice di umani, ambienti e pubblico: `src/render/player.ts`, `human.ts`, `mocap*.ts` (Grab3D «Teenager»,
  24 ossa; colpi mocap a 23 giunti), `nature.ts`, `backdrop.ts`, `crowd.ts`, `config.ts`.
- Tre ricerche web: umani e animazioni; alberi, vento e ombre; fonte del video.

## 2. I sette punti del proprietario: nel video → da noi → cosa serve

| # | Punto | Nel video | Da noi oggi | Cosa serve | Decisione |
| --- | --- | --- | --- | --- | --- |
| 1 | **Ombre** | sole pieno, ombre lunghe e nette dei giocatori, macchie d'ombra delle fronde sul campo | sole e ombre morbide (Tappa 1); alberi quasi assenti, nessuna macchia | chiome a cartoncino che proiettano ombra vera (una mappa 2048/4096 con frustum stretto) | no |
| 2 | **Movimenti, corsa, colpi** | atleti adulti, passi, split step, recuperi in allungo, finale sopra la spalla | ragazzo Grab3D da 24 ossa, pose in codice + 6 colpi mocap Tennis-MoCap (23 giunti, senza dita) rimappati | atleta adulto con scheletro serio (dita, spalle, bacino); corsa e passi da cattura (CMU); colpi rifatti; **Blender** per costruire e rimappare | **sì (Blender)** |
| 3 | **Ambientazione** | circolo diurno, teloni verdi, alberi alti, ombrelloni, panchine, raccattapalle in ginocchio, nessuna tribuna | tribune enormi (Grande catino), castello e montagne a piramide (Giardino), pubblico a coriandoli | uno stadio «circolo» con modelli veri (alberi, teloni, arredi); via montagne a cono, castello e tribune; pochi aiutanti realistici | **sì (budget)** |
| 4 | **Fisica della palla** | 90–110 km/h, topspin 2.100–2.500 giri/min, rimbalzi e scivolate | simulazione a 240 Hz già buona; rotazione non visibile; servizio 61–85 km/h | rotazione visibile (A4), ritmo (A5), numeri del servizio (F5) | no |
| 5 | **Vento sugli alberi e ombre** | fronde che si muovono, ombre che ondeggiano | niente | foglie a cartoncino istanziate, vento nel vertex shader (`onBeforeCompile`) e **lo stesso vento nel `customDepthMaterial`** così l'ombra si muove con le foglie; source: EZ-Tree (MIT) o Poly Haven ridotti | **sì (budget)** |
| 6 | **Maglie che seguono il corpo** | maglietta e pantaloncini che si muovono col corpo | vestiti cuciti nella mesh Grab3D: si deformano con le 24 ossa, ma il modello è povero | abiti **separati** skinned (MPFB2: maglietta, shorts, scarpe, calze, CC0) + qualche osso simulato per orlo e coda; niente simulazione tessuto completa in WebGL | sì (Blender) |
| 7 | **Telecamera prestabilita ma dinamica** | larga (0–7 s), spalla (7–21 s), poi ancora larga e spalla: decide la regia | 4 viste fisse (solo «Vicina» segue il giocatore, smorzata) + regia TV automatica opzionale (tasto 0) | ogni vista scelta segue il giocatore con angolo prestabilito e movimenti smorzati, **senza tagli automatici**; la regia TV resta un optional | no |

## 3. La strada per gli umani (il pezzo che decide tutto)

| Fonte | Licenza | Cosa dà | Limiti |
| --- | --- | --- | --- |
| [MPFB2 / MakeHuman](https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md) | nucleo e export **CC0** (pacchetti opzionali CC BY) | adulti realistici su misura, pelle, occhi, capelli, vestiti **separati** skinned, scheletro con 3 ossa per dito | serve **Blender 4.2+**; nessun completo tennis pronto (si adatta la maglietta sportiva) |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) / [GLB per three.js](https://github.com/ch-bas/rocketbox-threejs) | **MIT** (file ridistribuibili) | 115 adulti, 80 ossa con 15 ossa per mano, 6 «Sports» (compreso Sports_Male_02/03), GLB 0,5–1,1 MB | vestiti cuciti nel corpo, niente tennis pronto; alternativa **senza Blender** |
| [Tennis-MoCap](https://github.com/jdpulgarin/Tennis-MoCap) | CC BY-SA 3.0 | 6 colpi (servizio, schiacciata, diritto, rovescio, due volée), 17 giocatori | 23 giunti senza dita; niente corsa, split step, esultanza (già in uso per i colpi) |
| [CMU Motion Capture](http://mocap.cs.cmu.edu/faqs.php) | libero (copiare, modificare, ridistribuire) | corsa, passi, salti, gesti | dati vecchi, da ripulire; niente dita |
| Mixamo, Cosindra, Rokoko, Ready Player Me | uso nel gioco finito, **non** ridistribuibili come file | utili per prototipi | **scartati** per i file del progetto |

**Percorso consigliato:** MPFB2 in Blender → un uomo e una donna adulti in completo tennis (maglietta, shorts,
scarpe, calze) con scheletro e dita → export GLB (meshopt, 1–2 MB per atleta) → rimappare i colpi Tennis-MoCap
(già in `public/mocap/strokes.json`) e aggiungere corsa, passi, split step ed esultanza → confronto con una foto
vera (figura intera e primo piano). Senza Blender resta Rocketbox: adulti veri (MIT) ma vestiti cuciti e non da
tennis; il salto è minore.

**Limiti onesti:** in un browser non avremo il volto del primo piano dell'esultanza del video né stoffe che
simulano davvero; nella figura intera e nel movimento possiamo avvicinarci molto.

## 4. La strada per l'ambiente

- **Alberi:** EZ-Tree (MIT, generatore in browser → GLB) per 3–4 specie con chiome a cartoncino, oppure Poly Haven
  CC0 ridotti (i pini sono 8–17 milioni di triangoli: da decimare o usare solo per le texture). Un `InstancedMesh`
  per specie; niente ombra sulle LOD lontane.
- **Vento e ombre:** un solo tempo `uTime` condiviso; lo spostamento delle foglie va ripetuto nel
  `customDepthMaterial` (alpha-test 0,4–0,5) così le macchie d'ombra sul campo si muovono con le fronde. Costa
  soprattutto riempimento (alpha-test) e la passata d'ombra: da misurare.
- **Prato e terra:** Poly Haven CC0 (prato falciato; per la terra «Brick Gravel» / «Terrain Red») in KTX2 2K,
  strisce di taglio, righe di rastrello e usura già presenti; niente prato denso lontano dall'obiettivo.
- **Teloni:** geometria con pieghe già fatta (Tappa 2); onda leggera di vento nel vertex shader, senza ombra.
- **Sfondo:** via montagne a piramide, castello e tribune per il circolo; HDRI con paesaggio già in Tappa 1.

## 5. Ordine di lavoro proposto (tappe R, ognuna con misure e schermate prima/dopo)

- **R1 — Atleta adulto realistico** (serve Blender e nuovo budget): il pezzo più grande, 2–4 sessioni.
- **R2 — Animazioni:** colpi rimappati, corsa, passi, split step, esultanza.
- **R3 — Circolo:** stadio «circolo» con alberi veri, vento e ombre delle foglie, teloni, arredi; via gli sfondi disegnati.
- **R4 — Terreni:** prato e terra fotografici KTX2, macchie di luce naturali.
- **R5 — Dettagli:** rotazione della palla, ritmo (A4/A5), maglie con ossi secondari, viste scelte che seguono il giocatore.

## 6. Decisioni per il proprietario

1. **Blender 4.2+** (gratis, circa 350 MB): si installa? Senza, resta Rocketbox.
2. **Budget dei file:** `tests/diet.test.ts` oggi vuole GLB sotto 1,25 MB e 10 MB in tutto (40–65 file). Atleta
   1–2 MB + alberi 1–3 MB non entrano: alzare il tetto (es. 2,5 MB per file, 16 MB in tutto) o passare a un
   budget per stadio caricato a richiesta.
3. **Librerie:** nessuna nuova nel gioco (three.js e shader nostri); EZ-Tree solo come strumento per generare i
   GLB (MIT).

## 6b. Stato al 25/12 notte (R1 in corso)

- Decisioni del proprietario: Blender sì; budget file 2,5 MB per file e 16 MB in tutto (`tests/diet.test.ts` aggiornato); prima l'atleta con i movimenti, telecamera se possibile.
- Installati: Blender 4.5.9 LTS portable in `C:\Users\peppa\tools\blender-4.5.9-windows-x64`; MPFB 2.0.18; pacchetti CC0 MakeHuman system assets, shirts01, pants01, shoes01, skins01 (estratti in `extensions/.user/user_default/mpfb/data`).
- Costruito `public/models/characters/athlete-m.glb` (1,74 MB, meshopt + WebP, 33k triangoli, 52 ossa Mixamo rinumerate coi nomi del gioco): uomo adulto in polo, pantaloncini corti e scarpe. Mani e helper tolti dal corpo (le mani articolate `hands.glb` le mette il gioco).
- Collegato in `src/main.ts`: senza personaggio salvato in F10, giocatore e avversario usano l'atleta; chi ha un personaggio salvato tiene il suo Grab3D.
- Verifiche: `npm test` 225/225, `npm run build` pulito, prima schermata in gioco della vista Vicina (atleta di spalle, mani mancanti).

### Revisione del 26/12 (dopo la schermata del proprietario: atleta con testa staccata e mani fluttuanti)

Causa trovata: la posa procedurale aggancia il collo assumendo che `Spine02` abbia lo stesso orientamento di riposo di `Spine`, vero per i Grab3D ma non per la riga Mixamo di MPFB: la testa ruotava attorno al collo sbagliato e sembrava staccata. Corretto in `human.ts` (`restQ.Spine02`).
- Mani: per l'atleta non si usa più il template `hands.glb` (unità e assi suoi); `hands.ts` ha una modalità «mani native» (se il modello ha `RightHandIndex1`): tiene le mani del modello e crea il socket del manico nel palmo con la stessa matematica del polso. La racchetta è impugnata.
- Kit: t-shirt `Elvs crude t-shirt male`, pantaloncini da `Cortu cargo pants` tagliati a metà coscia, scarpe; colori piatti dati nel materiale. Giocatore bianco/blu, avversario (`athlete-o.glb`, più basso e asciutto, capelli e scarpe diversi) blu/bianco.
- Visti in gioco (schermate headless, vista Vicina): servizio, colpo e corsa. Mani e racchetta a posto, testa sul collo, completo leggibile, avversario diverso.
- **Ancora imperfetto**: in alcuni colpi il gomito ruota in modo innaturale e porta il braccio dietro la testa o davanti alla schiena; il taglio dei pantaloncini è grezzo (spigoli e fessura all'inguine); le dita native non si chiudono attorno al manico (restano morbide).
- `tests/diet.test.ts`: limite GLB portato a 68 (erano 64, più i due atleti).

### Correzione del 26/12 (testa/capelli separati, occhi fuori posto, spalle e vestiti storti)

Tre difetti nel modello, non nelle pose:
1. **Corpo schiacciato**: la pulizia con bmesh del corpo partiva dalle coordinate grezze (senza gli shape key delle proporzioni) e li cancellava: la pelle tornava alta 1,67 m mentre scheletro, occhi, capelli e vestiti erano tarati su 1,91 m. Ora si usano `TargetService.bake_targets(basemesh)` di MPFB subito dopo la creazione; anche occhi, ciglia e scarpe vengono agganciati a MPFB (prima restavano senza pesi e senza posizione).
2. **Scala sbagliata in gioco**: `Box3.setFromObject` sui GLB compressi leggeva riquadri grezzi (altezza 15,6) e rimpiccioliva l'atleta a 20 cm. `human.ts` ora misura l'altezza dai vertici skinnati veri.
3. **Collo**: già corretto con `restQ.Spine02`.
- Visti in gioco (serve, lancio, colpo, corsa, vista Vicina): testa e capelli uniti, occhi al loro posto, spalle e maglia integre, pantaloncini stabili. Restano pose del braccio un po' rigide e pantaloncini semplici.
- Modelli ricostruiti: `athlete-m.glb` 1,13 MB, `athlete-o.glb` 1,07 MB.

## 7. Non verificato

- La fonte del video: non ci sono riscontri nei miei risultati di ricerca; non so se sia un gioco in tempo reale,
  una demo o un video montato/generato. Il livello da raggiungere è quello che si vede.
- Costi in fps di alberi e ombre: stime, da misurare sul PC di prova.
- Qualità vera dei modelli MPFB2 e Rocketbox: da vedere a schermo dopo il download.
- Nessun codice è stato cambiato per questo documento.
