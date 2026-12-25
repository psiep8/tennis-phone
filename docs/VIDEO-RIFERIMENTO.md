# Video di riferimento — «Club Open» (24–25/12/2026)

Analisi dei **tre video** pubblicati su X da **Goran (@AltrudaGoran)** il 24 e 25/12/2026 (ora italiana):

| # | Post | Pubblicato | Durata | Cosa mostra |
| --- | --- | --- | --- | --- |
| 1 | [Un punto intero](https://x.com/AltrudaGoran/status/2136236336533381405) (risposta al post 2) | 25/12 00:03 | 45,78 s | Punto da 19 colpi con HUD italiano, regia automatica, replay, esultanza (§1–§7) |
| 2 | [«Tennis Ultra, alpha»](https://x.com/AltrudaGoran/status/2136235800312635450) | 25/12 00:01 | 61,85 s | Trailer: 4 parole, vetrina di 8 colpi, tre servizi, punto condensato, titoli, crediti (§8) |
| 3 | [«My drummer serves at 211 km/h»](https://x.com/AltrudaGoran/status/2136381471262720418) | 25/12 09:40 | 50,62 s | I tre servizi al rallentatore a tempo di tamburo: fasi, misure, traiettorie, rimbalzi (§9) |

Tutti e tre: **1280×720, 60 fps**, audio AAC stereo.

- Testo del video 1: «Un punto intero, dall'inizio alla fine. 19 colpi, chiuso con un passante di rovescio in corsa a 101 km/h. Replay al rallentatore alla fine. C'è ancora molto "footwork" da fare 🫡».
- Nel gioco si legge «TENNIS ULTRA» e «CLUB OPEN» sui teloni, HUD in italiano («Diretta TV», «Vincente», «Punto ROSSI», «replay al rallentatore», «giri/min»).
- **È un altro gioco**: si copiano presentazione, regia, tempi e qualità, **non** il nome «Tennis Ultra» né i loghi. Nel nostro gioco si usano nomi nostri (Tennis Phone, Fair Play, Club…) e i giocatori che abbiamo già.

Scopo: il gioco deve diventare **«praticamente così»**. Qui c'è tutto quello che si vede nei tre video, con i tempi misurati; le tappe per arrivarci sono in `docs/PIANO-CONTINUAZIONE.md` (Parte V e tappe V1–V7) e l'ordine di programmazione in `docs/FLUSSO-TASK.md`.

**Priorità del proprietario (25/12):** oltre ai colpi, il gioco deve prima di tutto avere **l'ambientazione** del circolo (§5, §8–§9), la **telecamera non fissa** — regia automatica e camere diverse (§4, §8) — e **tutta la realtà che esprimono i video**: luce e ombre delle fronde, teloni, alberi, persone a bordo campo, footwork, suoni, palla che gira e rimbalza (§5–§7, §9). HUD, tempi e numeri vengono dopo.

---

Video 1 (il punto intero) — §1–§7. Video 2 (trailer) e video 3 (servizi a tempo) — §8–§9.

---

## 1. Video 1 — mappa del punto (tempi misurati)

| Tempo | Cosa succede |
| --- | --- |
| 0,0–0,8 s | ROSSI si prepara al servizio; scheda colpo «1 Servizio slice — blu, vicino»; niente scheda statistiche |
| 0,8 s | **Contatto 1** (servizio): compare la scheda statistiche «143 km/h · 2.192 giri/min · ROSSI · Servizio slice · 5 tacche» |
| 0,8–26,9 s | **19 colpi** (tabella sotto), un colpo ogni ~1,4 s in media (da 1,0 a 2,6 s: i tempi lunghi sono pallonetto e palla corta) |
| 0,0–7,0 s | Camera **larga** (chip «Diretta TV» in alto a destra) |
| 7,0–21,1 s | Taglio alla camera **spalla** (ad altezza occhi dietro il giocatore vicino; il chip «Diretta TV» sparisce) |
| 21,1–25,5 s | Taglio alla camera **larga** (pallonetto, volée, recupero) |
| 25,5–28,0 s | Taglio alla camera **spalla** (preparazione e passante di rovescio in corsa) |
| 26,9 s | **Contatto 19** (colpo decisivo): «101 km/h · 2.062 giri/min · ROSSI · Lungolinea · 3 tacche» |
| 28,0 s | La scheda colpo sparisce; la camera torna **larga** |
| 28,4 s | In alto al centro **«Vincente | Punto ROSSI»**; la placca passa da 0-0-0 a **0-0-15** (cella punti blu) |
| 28,4–30,4 s | La scritta «Vincente» resta ~2,0 s; la camera resta larga; nessuna barra comandi |
| 30,4–30,6 s | **Stacco al nero** (~0,2 s) |
| 30,6–34,3 s | **Replay 1** (3,7 s): colpo 11 «Recupero di rovescio, di lato», camera bassa di lato a bordo campo, rallentatore, scheda con «replay al rallentatore» |
| 34,3–38,7 s | **Replay 2** (4,4 s): colpo 19 «Passante di rovescio in corsa», stessa camera di lato |
| 38,7–43,3 s | **Replay 3** (4,6 s): colpo 19, camera ad altezza occhi **dietro l'avversario** (BIANCHI) |
| 43,3–45,1 s | **Primo piano di ROSSI che esulta** (mezza figura, racchetta in mano, sorride) |
| 45,1–45,6 s | Dissolvenza al nero (il file finisce a 45,78 s) |

In sintesi: punto dal vivo ≈ **30,4 s**, replay ≈ **12,7 s** (3 clip), esultanza ≈ **2 s**, totale **45,8 s**. Dopo il colpo decisivo passano ≈1,5 s prima di «Vincente», che resta 2,0 s.

## 2. Video 1 — i 19 colpi

Velocità, rotazioni e tacche sono quelle scritte nel video; i tempi di contatto sono misurati dalla comparsa della scheda statistiche (≈ ±0,2 s).

| # | Contatto (≈ s) | Colpo (scheda in basso a sinistra) | Giocatore | km/h | giri/min | Etichetta statistiche | Tacche |
| ---: | ---: | --- | --- | ---: | ---: | --- | ---: |
| 1 | 0,8 | Servizio slice | ROSSI | 143 | 2.192 | Servizio slice | 5 |
| 2 | 1,8 | Rovescio piatto | BIANCHI | 103 | 361 | Piatto | 4 |
| 3 | 3,0 | Rovescio in topspin | ROSSI | 90 | 2.337 | Topspin | 3 |
| 4 | 4,3 | Rovescio piatto | BIANCHI | 98 | 339 | Piatto | 4 |
| 5 | 5,7 | Diritto in topspin | ROSSI | 106 | 2.397 | Topspin | 5 |
| 6 | 6,9 | Diritto in topspin | BIANCHI | 99 | 2.099 | Topspin | 4 |
| 7 | 8,2 | Rovescio piatto | ROSSI | 106 | 420 | Piatto | 4 |
| 8 | 9,5 | Rovescio in topspin | BIANCHI | 94 | 2.431 | Topspin | 4 |
| 9 | 10,8 | Diritto in topspin | ROSSI | 107 | 2.533 | Topspin | 3 |
| 10 | 12,0 | Diritto in topspin | BIANCHI | 110 | 2.322 | Topspin | 5 |
| 11 | 13,3 | Recupero di rovescio, di lato | ROSSI | 69 | 1.300 | Pallonetto | 2 |
| 12 | 15,4 | Rovescio piatto | BIANCHI | 103 | 378 | Piatto | 5 |
| 13 | 16,4 | Passante di diritto | ROSSI | 100 | 746 | Passante | 4 |
| 14 | 17,8 | Palla corta di diritto | BIANCHI | 45 | 1.870 | Palla corta | 3 |
| 15 | 20,4 | Rovescio piatto | ROSSI | 94 | 403 | Piatto | 4 |
| 16 | 21,4 | Pallonetto di diritto | BIANCHI | 68 | 1.081 | Pallonetto | 1 |
| 17 | 23,9 | Volée di diritto | ROSSI | 41 | 1.990 | Palla corta | 5 |
| 18 | 25,5 | Recupero di rovescio, in avanti | BIANCHI | 68 | 1.980 | Tagliato | 2 |
| 19 | 26,9 | Passante di rovescio in corsa | ROSSI | 101 | 2.062 | Lungolinea | 3 |

Cosa si ricava:

- **Servizio slice 143 km/h, 2.192 giri/min.** Oggi il nostro servizio parte a 61–85 km/h (vedi A5): è il colpo più lontano dal video. Gli altri due video danno i tre servizi completi: 204–211 km/h (piatto), 176–180 (slice), 153–157 (kick), §8–§9.
- **Diritto e rovescio**: 90–110 km/h; **piatto** 339–420 giri/min, **topspin** 2.099–2.533 giri/min (il nostro topspin è 260 rad/s ≈ 2.483 giri/min: già giusto come ordine).
- **Tagliato / slice** 68 km/h, 1.980 giri/min; **pallonetto** 68–69 km/h, 1.081–1.300; **palla corta** 41–45 km/h, 1.870–1.990; **passanti** 100–101 km/h.
- La **scheda del colpo** (sinistra) dà il nome tecnico completo e compare quando parte la preparazione, ~0,5–0,9 s prima del contatto (es. #19 alle 26,4 s, contatto alle 26,9 s).
- La **scheda statistiche** (destra) si aggiorna al contatto e dà velocità, rotazioni, «NOME · tipo breve» e 1–5 tacche di qualità (piene in giallo-verde, vuote scure).

## 3. HUD di trasmissione

Tutto in carattere sans condensato in grassetto, pannelli neri leggermente traslucidi con angoli arrotondati (~10 px), testo bianco; accento giallo-verde (giocatore vicino) e blu (punti).

1. **Placca del punteggio** (in alto a sinistra): due righe (ROSSI, BIANCHI), un pallino giallo-verde prima del nome di chi serve, **tre colonne numeriche** (set, game, punti: `0 0 0`, poi `0 0 15`); la cella dei punti è blu. Niente orologio, niente barra di stamina, niente riga «Servizio», nessuna colonna dei set storici.
2. **Chip «Diretta TV»** (in alto a destra): pillola scura con scritta bianca; c'è **solo** con la camera larga (sparisce con la camera spalla e nei replay).
3. **Scheda del colpo** (in basso a sinistra): quadrato col **numero del colpo** (giallo-verde per il giocatore vicino, bianco per il lontano; nei replay giallo-verde del giocatore che ha colpito) + riquadro scuro con **titolo** («Passante di rovescio in corsa») e **sottotitolo** («blu, vicino» / «bianco, lontano» = colore della maglia e metà campo; nei replay «replay al rallentatore»). Appare all'inizio dello swing, resta fino allo swing successivo; sparisce quando il punto è deciso.
4. **Scheda statistiche** (in basso a destra): numero grande **km/h**, a destra **giri/min** (migliaia col punto: `2.192`), sotto **«NOME · tipo»** e **5 tacchette** (1–5 piene). Si aggiorna al contatto del colpo.
5. **Banner del punto** (in alto al centro): «Vincente» (bianco, su fondo scuro) + pastiglia blu «Punto ROSSI»; appare ≈1,5 s dopo il colpo decisivo, insieme al punteggio aggiornato; resta 2,0 s.
6. **Replay** (in basso a sinistra): la stessa scheda colpo con numero e titolo, sottotitolo «replay al rallentatore». Nella prima clip resta anche la placca del punteggio; nelle successive sparisce tutto tranne la scheda replay.
7. **Niente barre di comandi, suggerimenti o frecce a schermo** durante la partita. Nessun messaggio «Perfetto!/Presto!/Tardi!» nel video.

## 4. Regia e telecamere

- **Larga «Diretta TV»**: alta dietro la linea di fondo vicina, campo intero in verticale, giocatore vicino di spalle in basso, teloni e alberi ai lati. Assomiglia alla nostra vista **Media** (`-24; 7,5; 0`, fov 36°), da ricalibrare per inquadrare il campo come nel video.
- **Spalla**: ad altezza occhi (~2 m) dietro il giocatore vicino, che si vede grande (~1/3 del fotogramma); il campo lontano è compresso. Assomiglia alla nostra vista **Vicina** (3,3 m dietro, 2,05 m, fov 46°).
- **Tagli trovati nel video**: larga (servizio e primi colpi) → spalla (scambio dal fondo) → larga (pallonetto e volée: palla alta o giocatore a rete) → spalla (preparazione del passante decisivo) → larga (punto deciso e «Vincente»). Regola da rendere deterministica e regolabile: larga con servizio, palla alta (> ~2,1 m), giocatore a rete, punto morto; spalla altrimenti.
- **Replay**: tre inquadrature diverse: (a) **lato**, bassa a bordo campo fuori dalla riga laterale, giocatore grande, teloni verdi e raccattapalle dietro; (b) **dietro l'avversario** ad altezza occhi; (c) **primo piano** del vincitore che esulta (mezza figura, leggero avvicinamento), poi dissolvenza.
- Nessuna vista POV, nessuna barra viste, nessun tasto a schermo.

## 5. Ambiente e luci («Club Open»)

- Campo in **cemento blu** con contorno verde scuro, in un **circolo diurno** (non uno stadio): nessuna tribuna.
- **Teloni verdi** alti (~3 m) lungo il perimetro, con scritte bianche (TENNIS ULTRA / CLUB OPEN / FAIR PLAY), recinzione alta a maglia con pali.
- **Alberi alti** (pini, latifoglie) tutto intorno, **cielo azzurro** con nuvole bianche, **sole pieno**: ombre nette e lunghe dei giocatori, grandi **macchie d'ombra delle fronde** sul campo blu; una **casetta con tetto verde** dietro il fondo.
- **A bordo campo**: ombrelloni bianchi, panchine in legno con borse, frighetti e asciugamani, sedia arbitro, **tabellone fisico** verde/scuro su palo dietro il campo con lo stesso punteggio (`ROSSI / BIANCHI 0 0 0` → `0 0 15`).
- **Persone**: due **raccattapalle in ginocchio** ai pali della rete, raccattapalle in piedi al fondo, **giudici di linea seduti** su sedie ai lati/fondo, 2–4 **spettatori dietro il telone** sul lato destro. Nessuna folla da stadio.
- **Giocatori**: due uomini adulti realistici, ROSSI in maglia blu scuro e pantaloncini blu, BIANCHI in maglia bianca e pantaloncini blu scuro, calzini e scarpe bianche. Primo piano del volto credibile (leggermente artificiale, ma non da cartone).

## 6. Colpi e animazioni visibili

- Servizio slice con salto e allungo; rovescio a due mani; **recupero di rovescio in scivolata/allungo** sul cemento (gamba distesa, #11); palla corta; **pallonetto** con arretramento; **volée** e **palla corta di volo** (#17); **recupero in avanti** e tagliato (#18); **passante di rovescio in corsa** con finale sopra la spalla (#19); esultanza a pugno e sorriso (#43,3–45,1 s).
- Il post stesso ammette «ancora molto footwork da fare»: i passi e i recuperi sono il punto debole anche del video di riferimento.

## 7. Audio (dal tracciato)

- Silenzio quasi totale e impatti secchi durante lo scambio; **applausi forti** all'inizio del replay (~29–30 s) e di nuovo alla fine (~45 s); nessun commento, nessuna voce.
- Il pubblico è piccolo (circolo), non da stadio: niente boato continuo.

## 8. Video 2 — trailer «Tennis Ultra, alpha» (61,85 s)

Post: «I'm making a tennis game. Tennis Ultra, alpha: flat, slice and kick serves that each bounce differently, long rallies, passing shots on the run. All footage is from the game. Full point in the reply 👇». È un trailer montato: titoli, frecce, numeri e scie sono aggiunti sopra il gioco (lo dice lui stesso nei crediti).

| Tempo | Cosa succede |
| --- | --- |
| 0,0–1,65 s | **«FOOTWORK.»** (prima parola: maiuscolo corsivo bianco) su primo piano delle gambe e del raccattapalle al telone; bande nere sopra e sotto |
| 1,65–3,28 s | **«SPEED.»** su scivolata di diritto sul cemento blu; si vede il tabellone fisico |
| 3,28–4,9 s | **«TOUCH.»** su primo piano di mani e racchetta |
| 4,9–6,55 s | **«FOCUS.»** su primo piano del volto di ROSSI |
| 6,55–8,73 s | Servizio in controluce dal basso (silhouette, pino, cielo), senza testo |
| 8,73–12,9 s | Titolo «TENNIS ULTRA» (corsivo bianco, striscia giallo-verde) → timbro giallo-verde **«ALPHA»** → «A TENNIS GAME IN THE MAKING», su vista aerea del circolo sfocata |
| 12,9–13,2 s | Transizione: striscia diagonale blu e giallo-verde (~0,3 s) |
| 13,2–30,4 s | **Vetrina di 8 colpi** (tabella sotto): ognuno ~1,8–2,3 s, camera di lato al bordo campo con teleobiettivo, parola gigante bianca dietro il giocatore, in alto a sinistra «01 / 08» + lato, in basso a sinistra i **km/h** (numero che sale) |
| 30,4–30,6 s | Stacco |
| 30,6–36,9 s | **«THREE SERVES. THREE BOUNCES.»**: campo dal fondo, tre servizi uno dopo l'altro con la scia della palla (bianca, azzurra, giallo-verde), legenda a destra coi numeri che salgono |
| 36,9–37,1 s | Stacco |
| 37,1–47,7 s | **«ONE POINT. 19 SHOTS.»**: lo stesso punto del video 1 rimontato in 10,6 s, ~12 stacchi, camere diverse (larga, alta dietro il fondo, spalla), numero grande del colpo in alto a destra (03, 07, 10…), scheda statistiche in basso a destra |
| 47,7–48,0 s | Stacco |
| 48,0–51,3 s | Colpo 19 in diretta: **lato a bordo campo** (teleobiettivo, ROSSI corre e colpisce), scheda colpo |
| 51,3–52,9 s | Stessa azione **da dietro BIANCHI a rete**; compare «PASSING SHOT / WINNER. 101 KM/H»; ROSSI esulta in fondo |
| 52,9–54,4 s | Primo piano di ROSSI che sorride, racchetta in mano |
| 54,4–54,7 s | Transizione diagonale |
| 54,7–~61,0 s | Scheda finale: «TENNIS ULTRA» + «ALPHA», «IN DEVELOPMENT. ALL FOOTAGE FROM THE GAME.», nota e crediti (sotto); dissolvenza al nero |

**Vetrina degli 8 colpi**

| # | Testo grande | Etichetta | km/h | Note |
| --- | --- | --- | ---: | --- |
| 01/08 | TOPSPIN | FOREHAND | 101 | diritto in topspin dal fondo |
| 02/08 | SLICE | BACKHAND | 79 | rovescio tagliato |
| 03/08 | DROP SHOT | FOREHAND | 41 | palla corta |
| 04/08 | LOB | BACKHAND | 60 | pallonetto |
| 05/08 | VOLLEY | BACKHAND | 90 | volée di rovescio |
| 06/08 | PASSING | FOREHAND | 97 | passante |
| 07/08 | STRETCH | FOREHAND, SLIDING | 73 | colpo in scivolata (allungo) |
| 08/08 | SMASH | WINNER | 124 | schiacciata |

**Tre servizi (legenda)**: FLAT **204 km/h, 1.260 giri/min** (scia bianca); SLICE **176 km/h, 2.400 giri/min** (scia azzurra, curva laterale); KICK **153 km/h, 3.380 giri/min** (scia giallo-verde, alta). I numeri salgono durante il volo: sono letture del simulatore, non costanti.

**Stile dei titoli** (diverso dalla HUD in partita del §3): maiuscolo corsivo condensato, bianco con ombra netta; parole chiave in giallo-palla; timbri a parallelogramma giallo-verde con testo scuro; km/h grandi in bianco; didascalie tecniche su pannello scuro; strisce diagonali blu scuro + giallo-verde. Niente gradienti.

**Audio**: sottofondo continuo per tutti i 61,8 s (musica/ambiente), colpi e applausi finali; nessuna voce. Nel video 1 invece tra un colpo e l'altro c'è silenzio.

**Crediti nel video**: «Computer vs computer. Selected points, some shots slowed down or sped up. Titles and ball trails added. Motion data: CMU Graphics Lab Motion Capture Database; 100STYLE (Mason et al.), CC BY 4.0, modified.»

## 9. Video 3 — «Three serves» a tempo di tamburo (50,62 s)

Post (25/12 09:40): «🔊 Sound on: my drummer serves at 211 km/h. Flat, slice and kick from Tennis Ultra (alpha), in slow motion. Every hit lands on the beat, every number is measured in the game. Music: mine. Percussion: one racket.» In vetrina: i tre servizi al rallentatore con didascalie, misure, traiettorie e grafici aggiunti sopra il gioco («lines, numbers and ball trails added on top, measured from the game itself»).

Camera: dietro il servitore, leggermente alta; teloni verdi «CLUB OPEN / TENNIS ULTRA», tabellone fisico dietro; servitore in completo blu notte. In sovrimpressione: in alto a sinistra «1/3 SLOW MOTION» + nome del servizio (FLAT bianco, SLICE azzurro, KICK giallo-verde); in basso una **barra del tempo** con le fasi del servizio e il tempo rispetto all'impatto; a destra richiami con linea e numeri.

| Tempo | Cosa succede |
| --- | --- |
| 0,0–1,63 s | **«THREE SERVES. REAL SPEED FIRST.»** su un servizio a velocità vera |
| 1,63–12,9 s | **1/3 FLAT** (sotto) |
| 12,9–13,2 s | Striscia diagonale |
| 13,2–19,4 s | **2/3 SLICE** |
| 19,4–19,7 s | Striscia diagonale |
| 19,7–25,95 s | **3/3 KICK** |
| 25,95–26,2 s | Striscia diagonale |
| 26,2–28,3 s | **«SAME RHYTHM.»**: schermo diviso in 3 (FLAT · SLICE · KICK), lo stesso servizio in sincrono (lancio, carico); sotto ogni pannello la velocità della testa della racchetta nel carico (racket 28 / 29 / 31 km/h) |
| 28,3–30,55 s | **«THREE DIFFERENT BALLS.»**: stessi 3 pannelli; scie della racchetta (bianca, azzurra, giallo-verde) e numeri finali: FLAT 211 km/h 1.300 rpm · SLICE 180 km/h 2.500 rpm · KICK 157 km/h 3.500 rpm |
| 30,55–42,9 s | **«NO SCRIPTED CURVES.»** — «Speed, spin, air and court decide the bounce.»: campo di lato; le tre traiettorie disegnate (bianca, azzurra, giallo-verde) con i punti di rimbalzo; riquadro in basso a destra «BALL HEIGHT, FULL FLIGHT» (altezza 1–2 m; servitore → rete → linea di fondo); in basso a sinistra **«BOUNCE HEIGHT AT THE BASELINE: 0,9 m FLAT · 1,0 m SLICE · 1,2 m KICK»** (i numeri compaiono uno alla volta) |
| 42,9–43,7 s | Striscia diagonale; breve ripresa con «1,2 m KICK» |
| 43,7–~49,5 s | Scheda finale (come video 2), dissolvenza; nero fino a 50,6 s |

**FLAT (1/3)**

- «240 POSES PER SERVE — Played at 120 per second.»: il servizio è animato con 240 pose riprodotte a 120 al secondo (rallentatore a metà velocità).
- «BALL HEIGHT **1,66 m**»: altezza del lancio al punto più alto.
- «LEGS LOAD FIRST» — «They bend, then drive off the ground.», **KNEE BEND ~75°** (il numero cambia mentre le gambe si piegano).
- «THE BODY UNWINDS» — «Hips and shoulders turn at different times.», **SHOULDERS VS HIPS ~48°**.
- «THE RACKET GOES LAST» — «All that speed ends up in the strings.», **RACKET HEAD SPEED 41 → 129 km/h** durante la frustata.
- All'impatto: **FLAT 211 km/h, 1.300 giri/min, «LOW SPIN»** (palla vicina con linee di rotazione).
- «THEN IT HAS TO LAND» — «Left foot first, inside the court.», **TIME IN THE AIR ~0,39 s**.

**SLICE (2/3)**: «CUT ACROSS THE BALL» — «Contact moves **12 cm** to the right.»; RACKET HEAD SPEED **26 → 46 km/h**; **180 km/h, 2.500 giri/min, «MOSTLY SIDESPIN»**; vicino alla racchetta compaiono le mini-etichette FLAT e SLICE (confronto delle scie).

**KICK (3/3)**: «BRUSH UP THE BALL» — «Contact moves **13 cm** to the left.»; RACKET HEAD SPEED **27 → 44 → 75 km/h**; **157 km/h, 3.500 giri/min, «TOPSPIN + SIDESPIN»**.

**Barra del tempo** (tempi rispetto all'impatto, letti nei fotogrammi): READY → **TOSS** ≈ −0,8 s → **LOAD** ≈ −0,5 s → **DRIVE** ≈ −0,2 s → **WHIP** ≈ −0,1 s → **IMPACT** 0 → **LANDING** ≈ +0,2…+0,4 s.

**Numeri del servizio**: nel video 3 sono FLAT 211 km/h / 1.300 giri/min, SLICE 180 / 2.500, KICK 157 / 3.500; nel trailer (video 2, pubblicato circa 10 ore prima) erano 204 / 1.260, 176 / 2.400, 153 / 3.380. Differenze piccole (build diverse o letture in momenti diversi del volo: i numeri salgono frame per frame).

**Audio**: base ritmica continua di colpi di racchetta usati come percussione («percussion: one racket»), sincronizzata con i gesti; dissolvenza finale; nessuna voce.

## 10. Cosa prendiamo e cosa no (tutti e tre i video)

| Prendiamo | Non prendiamo |
| --- | --- |
| HUD di trasmissione (placca a 3 colonne, scheda colpo, scheda statistiche con km/h + giri/min + tacche, «Diretta TV», «Vincente») | Il nome e i loghi «TENNIS ULTRA» / «CLUB OPEN» (useremo nomi nostri) |
| Nomi italiani dei colpi e tipo breve | Nomi di atleti o tornei veri |
| Regia automatica larga/spalla, replay del punto intero, esultanza in primo piano, stacco al nero | Il fatto che non ci sia il telefono: il nostro gioco resta con telefono-racchetta e tastiera |
| Tempi del punto (Vincente a +1,5 s, 2 s di pausa, 12,7 s di replay, 2 s di esultanza) | L'essere a schermo senza pausa/scelta (da noi restano menu, pausa, aiuti per tastiera e telefono) |
| Ambiente «Club Open» diurno: teloni, alberi, ombre, raccattapalle, tabellone fisico | Tribuna da stadio e luci artificiali per il cemento (restano per indoor) |
| Stile dei titoli e delle sovrimpressioni (§8): parole giganti corsive bianche + giallo-palla, timbri, strisce diagonali | I nomi altrui su teloni, timbri e crediti (i nostri: Tennis Phone, Fair Play, Club) |
| Montaggi da imitare per i nostri filmati: vetrina di 8 colpi, «ONE POINT. 19 SHOTS.», «THREE SERVES» con scie e grafici | Scie, frecce e grafici disegnati sopra il gioco: in partita non ci sono |
| Dati del servizio (§9): fasi e tempi, lancio 1,66 m, tre traiettorie, rimbalzi 0,9 / 1,0 / 1,2 m, 211 / 180 / 157 km/h | — |
| Camere in più: bassa dietro il servitore, lato con teleobiettivo, dietro l'avversario a rete, aerea del circolo | — |
| Valori di velocità e rotazioni (tabelle §2, §8, §9) | — |

Il riferimento cita nei suoi crediti CMU Graphics Lab Motion Capture Database e 100STYLE (Mason et al., CC BY 4.0, modified): sono fonti mocap aperte, da valutare in A3/R1 se servono; i nostri crediti restano in `assets/CREDITS.md`.

## 11. Distanza dal gioco attuale

| Cosa c'è già in Tennis Phone | Cosa manca per «praticamente così» |
| --- | --- |
| Placca punteggio con punti, game, set, orologio, stamina, servizio | Placca a 3 colonne stile video; togliere orologio/stamina/servizio dalla TV |
| Chip velocità (solo km/h) | Scheda statistiche con km/h, giri/min, «NOME · tipo», 5 tacche |
| Messaggi «Perfetto!/Presto!/Tardi!» e barra potenza | Scheda colpo (numero, nome italiano, sottotitolo), banner «Vincente | Punto X» |
| 4 viste fisse (Lontana, Media, Vicina, POV) scelte a mano + barra comandi | Regia automatica larga/spalla con tagli; barra comandi nascosta; chip «Diretta TV» |
| Replay automatico di 1,8 s ×0,35 con 4 inquadrature, banner «REPLAY ×0,35» | Replay del punto intero: 3 clip da ~4 s, 3 inquadrature, scheda «replay al rallentatore», esultanza primo piano, stacco al nero |
| `MATCH.pointPause` 1,7 s; 4 stadi grandi (catino, arena, garden, palazzetto) | Tempi del video; venue «Club Open» diurna con teloni, alberi, ombre, raccattapalle, tabellone fisico |
| Velocità: servizio 61–85 km/h; piatto 93, topspin 86, slice 69, pallonetto 70, palla corta 49 | Servizio 143 (slice del punto); tre servizi: piatto 204–211, slice 176–180, kick 153–157 (§8–§9); piatto 98–106; topspin 90–110 (vetrina 101); tagliato 68–79; pallonetto 60–69; palla corta 41–45; volée 87–90; schiacciata 124; passanti 97–101; giri/min coerenti |
| Servizio con un solo aspetto e palla lanciata a occhio | Tre servizi con rimbalzi diversi (0,9 / 1,0 / 1,2 m alla linea di fondo), lancio a 1,66 m, fasi con tempi, animazione a 240 pose; piatto 1.300 giri/min, slice 2.500, kick 3.500 |
| Nessun titolo, montaggio o filmato in stile trailer | Stile dei titoli (§8), vetrina dei colpi, punto condensato, grafici del servizio: per menu, nostri video e V7 |
| Fisica con vettore di rotazione `ball.w` ma palla che non ruota a schermo | Rotazione visibile della palla (A4) e giri/min in HUD |
| 6 personaggi reali, mani con dita, mira IK (A1–A3) | Chiusura A3 (tabella colpi), footwork R1, esultanza in primo piano, volti/abiti completi (A2) |
| 72 spettatori 3D + cartoncini | Pubblico e raccattapalle proporzionati per il circolo; giudici seduti; animazioni (A7) |

Tappe concrete: `docs/PIANO-CONTINUAZIONE.md` (Parte V, tappe V1–V7). Ordine di programmazione e stato: `docs/FLUSSO-TASK.md`.
