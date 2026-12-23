# Menu per la TV (Tappa 5)

Il menu compare sulla TV in due momenti:

1. **All'avvio**, prima della partita: si sceglie come giocare e si preme «Inizia a giocare».
2. **A fine partita**, dopo la festa e il replay: «Ha vinto …» con «Rigioca» e «Cambia impostazioni».

Mentre il menu è aperto la partita sta ferma (il campo resta visibile dietro), il pubblico continua a muoversi e il punteggio sui telefoni resta aggiornato.

## Le voci del menu all'avvio

| Voce | Valori | Note |
| --- | --- | --- |
| Giocatori | 1 giocatore · 2 giocatori | Con 2 giocatori il Posto 2 è un secondo telefono (vedi `docs/DUE-GIOCATORI.md`). |
| Difficoltà | Facile · Normale · Difficile | Solo partita a 1 giocatore: con 2 giocatori la voce è spenta e mostra «Non serve». |
| Superficie | Cemento · Terra · Erba · Indoor | Cambiando campo la pagina si ricarica (il campo si costruisce all'avvio) e salta il menu. |
| Qualità | Auto · Bassa · Media · Alta | «Auto» rimisura i primi fotogrammi e sceglie da solo. |
| Inizia a giocare | — | Avvia la partita. |

Se il campo non cambia, la partita riparte subito senza ricaricare la pagina (stesso stadio, stessi telefoni collegati).

## Comandi

- **Tastiera del PC**: ▲ ▼ spostano, ◀ ▶ cambiano, Invio conferma. Su una voce ✔ (Invio) conferma e passa alla riga dopo; su «Inizia a giocare» Invio (o ▶) avvia.
- **Mouse**: clic sulla riga per sceglierla, sulle frecce ◀ ▶ per cambiare, sulle scritte verdi per confermare.
- **Telefono**: il riquadro **Menu TV** nella pagina del telefono (sotto il punteggio) ha i cinque tasti ▲ ▼ ◀ ▶ OK. Mandano lo stesso comando della tastiera: si può quindi rigiocare o cambiare impostazioni senza toccare il computer. Il riquadro funziona quando il telefono è collegato al PC; ogni tasto dà una piccola vibrazione e un bip.

Il riquadro del QR resta **sopra** il menu: si può inquadrare il codice (o riaprire il QR toccando «Telefono» in alto a destra) con il menu aperto, sia all'avvio sia a fine partita. Dopo un cambio di superficie la pagina si ricarica e i telefoni vanno ricollegati con il nuovo QR.

## A fine partita

- A 1 giocatore il titolo è «Hai vinto!» se vince il giocatore, altrimenti «Ha vinto AVVERSARIO».
- A 2 giocatori è «Ha vinto <nome>» (con `?nomi=` i nomi scelti).
- **Rigioca** rifà la partita con le stesse scelte, senza ricaricare.
- **Cambia impostazioni** riapre il menu all'avvio con le scelte attuali (es. si può passare a 2 giocatori o cambiare difficoltà).
- Il menu compare circa 5 secondi dopo il punto finale: prima si vedono la festa e il replay al rallentatore.

## Pausa automatica

Se un telefono che serve alla partita si scollega o non risponde, sulla TV compare lo stesso riquadro con «Partita in pausa» e il QR resta visibile a destra. La partita riprende da sola quando il telefono rientra nel suo posto. Con il solo Posto 1 mancante si può scegliere «Continua con la tastiera» (Invio o OK sul telefono collegato). Dettagli in `docs/DUE-GIOCATORI.md`.

## Indirizzo e parametri

- `?avvio=1` salta il menu all'avvio e va dritto in partita (è quello che il menu scrive nell'indirizzo quando si cambia superficie). Togliendolo e ricaricando, il menu torna.
- Le scelte del menu sono gli stessi parametri di sempre: `?giocatori=2`, `?difficolta=easy|normal|hard`, `?superficie=terra|erba|indoor|outdoor`, `?qualita=bassa|media|alta`. I valori predefiniti non vengono scritti nell'indirizzo; gli altri parametri (`?nomi=`, `?stadio=0`, `?vista=`, …) restano.
- Il menu scrive nell'indirizzo solo quando cambia il campo; cambiare qualità o difficoltà nello stesso campo non ricarica e non cambia l'indirizzo.

## File

- `src/ui/menu.ts`: modello puro (scelte dall'indirizzo, righe, navigazione, `menuUrl`), provato da `tests/menu.test.ts`.
- `src/ui/menuView.ts`: riquadro `#menu` a schermo (testi grandi, leggibili da lontano).
- `src/net/protocol.ts`: messaggio `key` (`up`, `down`, `left`, `right`, `ok`) dal telefono, con lo stesso controllo di versione e sequenza degli altri messaggi.
- `controller.html`, `src/controller/main.ts`, `src/controller/style.css`: riquadro «Menu TV» sul telefono.
- `src/main.ts`: pausa della partita mentre il menu è aperto, avvio/riavvio, schermata di fine partita, pausa automatica per i telefoni mancanti.
- `src/net/presence.ts`: logica pura di quali posti servono alla partita e quali mancano, provata da `tests/presence.test.ts`.

## Cosa non c'è ancora

- Il tasto Indietro del telecomando / Esc per chiudere un sottomenu (basta Invio o OK).
- Scelta del numero di set o del lato campo dal menu.
- Un indicatore sul telefono che dica quale voce è accesa sulla TV: il telefono manda solo i comandi.

## Prove da fare (TV e telefono veri)

1. Apri il gioco sulla TV/PC: compare il menu, la partita è ferma, e il QR resta visibile a destra. Con il telefono inquadra il QR e tocca «Attiva i sensori»: il telefono si collega mentre il menu è ancora aperto.
2. Con le frecce e Invio (o coi tasti del telefono) scegli 2 giocatori, difficoltà (torna a 1 giocatore per provarla), superficie Terra e qualità; premi «Inizia a giocare»: la pagina si ricarica, il menu non compare e si gioca sulla terra. Il telefono va ricollegato col nuovo QR.
3. Torna all'indirizzo senza `avvio=1`, ricarica: il menu compare con le scelte di prima. Scegli «Alta» e avvia senza cambiare campo: nessuna ricarica, la partita parte e il telefono resta collegato.
4. Collega il telefono, premi ▲ ▼ ◀ ▶ OK sul riquadro «Menu TV»: il riquadro sulla TV si muove come con la tastiera. OK su «Inizia a giocare» fa partire la partita.
5. Gioca una partita corta fino alla fine: dopo la festa e il replay compare «Ha vinto …»; premi OK sul telefono su «Rigioca»: si rigioca subito, senza toccare il computer.
6. Rifai la fine partita e scegli «Cambia impostazioni» col telefono: torna il menu all'avvio con le scelte appena usate.
