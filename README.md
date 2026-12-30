# Sito matrimonio Nicola & Valeria – file per la pubblicazione

Sito statico: HTML + CSS + JavaScript, senza framework e senza build. Si apre anche in locale facendo doppio clic su `index.html`.

## Struttura
| File | Cosa contiene |
|---|---|
| `index.html` | Home: itinerario (16:00 chiesa, 18:00 Villa Sole, 23:30 open bar), "Prima di partire", conto alla rovescia |
| `img/capo-caccia-tramonto.jpg` | Foto in Home, al posto del passaporto |
| `alghero.html` | Scopri Alghero: mappa Google My Maps incorporata (mappa illustrata se manca l'ID), filtri, scheda del luogo, elenco, "Come muoversi" |
| `regali.html` | Servizi extra (regali): contributo libero al viaggio di nozze, riquadro con IBAN e causale (nessun pagamento online) |
| `checkin.html` | Check-in RSVP con link personale `/nv-xxxxxxxx` (vedi GUIDA-CHECKIN.md) |
| `lettera.html` | Lettera di invito (busta con sigillo, poi carta d'imbarco) mostrata sopra il check-in alla prima apertura del link. Riceve nomi, codice e scadenza da `checkin.js` |
| `_headers` | Intestazioni Netlify: protezioni di base e cache dei font |
| `_redirects` | Regola Netlify: `/nv-*` mostra `checkin.html` |
| `css/style.css` | Font e stili comuni (gli stili di dettaglio sono inline nell'HTML) |
| `img/polaroid-*.jpg` | Foto di Nicola per le polaroid di Scopri Alghero |
| `js/polaroid.js` | Mazzo di polaroid da sfogliare |
| `fonts/DancingScript.woff2` | Corsivo delle didascalie delle polaroid (licenza libera SIL OFL 1.1) |
| `js/countdown.js` | Giorni mancanti al 24/09/2027 |
| `js/alghero.js` | Dati dei luoghi (array `raw`) e logica di mappa/filtri |
| `js/regali.js` | Apre il riquadro del bonifico e gestisce i pulsanti «Copia» |
| `strumenti/inserisci-iban.js` | Inserisce IBAN e intestatari durante la pubblicazione su Netlify (vedi "IBAN") |
| `js/checkin.js` | Logica del check-in (in alto `API_URL` da compilare) |
| `GUIDA-CHECKIN.md` | Guida passo passo: foglio Google, Apps Script, Netlify, invio link |
| `fonts/` | Ticketing e Skyfont in formato `.woff2` (solo lettere latine, circa 31 KB in tutto); `.ttf` e `.otf` originali come riserva |

## Pubblicazione
Netlify, dominio nickandvale.world, con HTTPS attivo. I link personali funzionano grazie a `_redirects`, che è specifico di Netlify.

## Da completare prima di andare online
1. **Check-in**: seguire `GUIDA-CHECKIN.md` (foglio Google + Apps Script, poi incollare l'URL in `API_URL` di `js/checkin.js`). Senza URL la pagina resta in modalità demo e non salva.
2. **Segnaposto tra parentesi quadre** `[...]`: IBAN e intestatari in `regali.html` (non scriverli nella repo, che è pubblica: vedi "IBAN"), alberghi convenzionati, navetta e parcheggi, bus/taxi aeroporto, dress code, contatto.
3. **Luoghi in `alghero.js`**: spiagge, luoghi e ristoranti sono una prima selezione con etichetta "PROPOSTA · DA CONFERMARE"; i pin sono indicativi (mappa non in scala). Per togliere l'etichetta, eliminare `tag: P` dal luogo.
4. **Font**: Skyfont ha licenza NonCommercial (ok per uso personale, da verificare); verificare anche la licenza di Ticketing prima della pubblicazione.

## Mappa Google (Scopri Alghero)
- L'ID della mappa è in cima a `js/alghero.js`, in `MYMAPS_ID`: è il testo dopo `mid=` nel codice di incorporamento di My Maps. La mappa deve essere pubblica ("Chiunque abbia il link").
- Se `MYMAPS_ID` è vuoto la pagina mostra la mappa illustrata. L'elenco dei luoghi sotto resta uguale in entrambi i casi.

## IBAN
La repo è pubblica, quindi `regali.html` contiene i segnaposto `[IBAN]` e `[INTESTATARI]`. I dati veri si inseriscono al momento della pubblicazione:
- **Netlify collegato alla repo**: creare le variabili d'ambiente `IBAN` e `INTESTATARI` (non segnarle come segrete: i valori finiscono apposta nella pagina) e usare come comando di build `node strumenti/inserisci-iban.js`. La cartella da pubblicare resta la stessa.
- **Caricamento a mano**: sostituire i due segnaposto nella propria copia di `regali.html` prima di trascinare la cartella su Netlify, senza farne commit.
