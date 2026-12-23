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

## Cosa non c'è ancora (prossimi passi)

- Pausa automatica della partita se un telefono si blocca o perde la linea (per ora il QR si riapre e il telefono rientra nel suo posto, ma il gioco va avanti).
- Spostamento manuale del giocatore 2 con il telefono (per ora si muove da solo).
- In partita a un giocatore il secondo telefono può collegarsi ma non ha una racchetta.

## Prove da fare con due telefoni veri

1. Apri `?giocatori=2` sul PC e inquadra il QR con il primo telefono: deve dire «Posto 1 · collegato».
2. Inquadra lo stesso QR con il secondo telefono: «Posto 2 · collegato»; sul PC il riquadro dice «2 telefoni collegati».
3. Giocatore 1 serve con il suo telefono; giocatore 2 risponde con il suo. Controlla che il colpo vada al giocatore giusto e che il punteggio sul telefono 2 sia letto dal suo punto di vista.
4. Quando tocca al giocatore 2 servire, il servizio parte solo con lo swing del telefono 2.
5. Blocca un telefono per qualche secondo: il riquadro del QR sul PC deve riaprirsi; quando il telefono torna, deve riprendere il suo posto e il riquadro richiudersi.
