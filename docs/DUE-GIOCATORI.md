# Tappa 5, primo passo: due giocatori con il proprio telefono

Si gioca in due davanti alla TV: il giocatore 1 (lato vicino alla telecamera) e il giocatore 2 (lato lontano) usano ognuno il proprio telefono come racchetta. Al posto dell'avversario automatico (IA) gioca una persona.

## Come si avvia

- Apri il gioco con `?giocatori=2` nell'indirizzo, per esempio `http://127.0.0.1:5173/?giocatori=2`.
- Sul PC compare il QR del collegamento, come nella partita normale (un solo QR per tutti e due i telefoni).
- Inquadralo con il **primo telefono**: entra nel **Posto 1** ed è la racchetta del giocatore 1 (lato vicino).
- Inquadra **lo stesso QR** con il **secondo telefono**: entra nel **Posto 2** ed è la racchetta del giocatore 2 (lato lontano).
- Un terzo telefono viene rifiutato («Già 2 telefoni collegati»).
- Nomi sul tabellone: di serie dice «GIOCATORE 1» e «GIOCATORE 2»; con `?nomi=MARCO,GIULIA` metti i nomi veri (il primo è il giocatore 1, il secondo il giocatore 2).
- Se un telefono si scollega, il riquadro del QR sul PC si riapre da solo: inquadralo di nuovo con quel telefono e riprende il suo posto; il riquadro si richiude da solo.

## Come si gioca

- Ogni giocatore si muove da solo lungo la riga di fondo, inseguendo la palla in arrivo (come già faceva il giocatore 1).
- Si colpisce e si serve con il proprio telefono: lo swing del telefono del Posto 1 vale per il giocatore 1, quello del Posto 2 per il giocatore 2.
- Il servizio rispetta il turno: chi deve servire aspetta lo swing del proprio telefono (nessun servizio automatico). Sul PC la barra del servizio e la riga «Servizio: nome» seguono chi serve. Dopo la finestra buona il servizio riesce comunque ma è debole, come per il giocatore 1.
- I tasti della tastiera (frecce, Spazio, J, K, L, I) restano solo per il giocatore 1, come riserva se un telefono non funziona.
- Punteggio, messaggi («Perfetto!», «Punto tuo», «Hai vinto!») e avvisi arrivano a ogni telefono letti dal proprio punto di vista: sul Posto 2 «tu» è il giocatore 2.
- Replay, viste, qualità e suoni funzionano come nella partita normale; i passi si sentono per entrambi i giocatori.

## Menu per la TV

Dal menu all'avvio (o con «Cambia impostazioni» a fine partita) si sceglie «Giocatori: 2 giocatori» senza scrivere `?giocatori=2` nell'indirizzo; la difficoltà resta spenta perché non c'è l'IA. Dettagli e comandi (anche dal telefono) in `docs/MENU-TV.md`.

## Pausa automatica quando un telefono si scollega

- Se un telefono che serve alla partita si scollega o smette di rispondere (blocco schermo, chiamata, Wi-Fi caduto), la partita si ferma da sola e compare il riquadro «Partita in pausa». Il QR resta visibile a destra e il riquadro del telefono si riapre da solo.
- La partita riprende da sola quando il telefono rientra nel suo posto (stesso telefono, stesso QR): palla, punteggio e tempo restano dove erano.
- Un telefono che non manda segnali per 7 secondi conta come perso anche se il collegamento non si è ancora chiuso (il telefono manda un segnale ogni 2 secondi). Il suo posto resta prenotato per lui.
- A 2 giocatori servono entrambi i telefoni. Se manca il Posto 1 (giocatore 1) si può scegliere «Continua con la tastiera» (Invio, oppure OK dal telefono del Posto 2): il giocatore 1 gioca con la tastiera e il Posto 2 con il suo telefono. Se manca il Posto 2 si aspetta: il giocatore 2 non ha la tastiera.
- A 1 giocatore la partita si ferma solo se era collegato un telefono nel Posto 1; senza telefono si gioca con la tastiera e non si ferma nulla. Con «Continua con la tastiera» si va avanti anche senza telefono.
- Un secondo telefono nel Posto 2, a 1 giocatore, non ha una racchetta: se cade, la partita non si ferma.
- Il telefono rimasto collegato mostra «Partita in pausa» finché la partita non riprende.
- Se il telefono cade durante la festa dopo il punto finale, la partita resta ferma in pausa e il menu «Ha vinto …» compare appena il telefono torna (o dopo «Continua con la tastiera»). Nel menu di fine partita la pausa non compare: «Rigioca» a 2 giocatori richiede di nuovo entrambi i telefoni; a 1 giocatore, se il telefono non c'è, si riparte con la tastiera.

## Cosa non c'è ancora (prossimi passi)

- Spostamento manuale del giocatore 2 con il telefono (per ora si muove da solo).
- In partita a un giocatore il secondo telefono può collegarsi ma non ha una racchetta.

## Prove da fare con due telefoni veri

1. Apri `?giocatori=2` sul PC e inquadra il QR con il primo telefono: deve dire «Posto 1 · collegato».
2. Inquadra lo stesso QR con il secondo telefono: «Posto 2 · collegato»; sul PC il riquadro dice «2 telefoni collegati».
3. Giocatore 1 serve con il suo telefono; giocatore 2 risponde con il suo. Controlla che il colpo vada al giocatore giusto e che il punteggio sul telefono 2 sia letto dal suo punto di vista.
4. Quando tocca al giocatore 2 servire, il servizio parte solo con lo swing del telefono 2.
5. A metà partita blocca lo schermo di un telefono o metti la modalità aereo per qualche secondo: la partita si ferma, compare «Partita in pausa» e il QR si riapre. Sblocca o togli la modalità aereo: il telefono rientra nel suo posto, il riquadro si richiude e la partita riparte da sola.
6. A 2 giocatori, con il solo telefono del Posto 2 collegato, avvia: deve comparire «Partita in pausa» con «Manca il telefono del Posto 1…» e la riga «Continua con la tastiera». Collega il Posto 1: riparte da sola. Rifai la prova e premi OK sul telefono del Posto 2: si continua con la tastiera per il giocatore 1.
7. A 2 giocatori, scollega il telefono del Posto 2: la pausa dice «Manca il telefono del Posto 2…» e non c'è «Continua con la tastiera»; ricollegalo e la partita riparte.
