# Check-in con link personale – guida passo passo

Ogni nucleo riceve un link `https://nickandvale.world/nv-xxxxxxxx`. Aprendolo vede i propri nomi, se ha già fatto il check-in (e quando) e può rispondere o modificare fino al **31/05/2027**; dopo, la pagina è in sola lettura.

| Pezzo | Dove | Chi lo fa |
|---|---|---|
| Dati invitati e risposte | Foglio Google (schede `Invitati` e `Risposte`) | Nicola |
| API | Google Apps Script pubblicato come App web (`Codice.gs`) | Nicola |
| Sito + regola `/nv-*` | Netlify (`_redirects` + `js/checkin.js`) | Amico |

Costo: 0 € (serve solo un account Google e il sito già su Netlify).

---

## Parte A – Foglio Google e API (Nicola, circa 15 minuti)

1. **Crea il foglio.** Su Google Drive: *Nuovo → Caricamento file* → `check-in-invitati.xlsx`. Aprilo con *Fogli Google* e fai *File → Salva come Fogli Google*.
   Controlla che le schede si chiamino esattamente `Invitati` e `Risposte`.
2. **Incolla lo script.** Nel foglio: *Estensioni → Apps Script*. Cancella tutto il contenuto di `Codice.gs`, incolla il file `Codice.gs` fornito, premi 💾 Salva.
3. **Pubblica l'API.** *Esegui il deployment → Nuovo deployment* → icona ingranaggio → *App web*.
   - Descrizione: `check-in`
   - Esegui come: **Me**
   - Chi ha accesso: **Chiunque**
   - *Esegui il deployment* → *Autorizza accesso* → scegli il tuo account. Se compare "Google non ha verificato questa app": *Avanzate → Vai a … (non sicuro)* → *Consenti* (è il tuo script, è normale).
4. **Copia l'URL** dell'App web (finisce con `/exec`) e mandalo all'amico.
5. **Prova:** apri nel browser `URL/exec?code=` seguito da un codice della scheda `Link da inviare`. Deve comparire un testo con i nomi del nucleo. Con un codice inventato compare `codice_non_valido`.

Da sapere:
- I dati del foglio si possono modificare quando vuoi, senza ripubblicare.
- Se modifichi lo **script** (es. la scadenza, variabile `SCADENZA` in alto): *Esegui il deployment → Gestisci deployment → ✏️ → Versione: Nuova versione*. L'URL resta lo stesso.
- **Aggiungere persone:** nuova riga in `Invitati` con `nucleo`, `nome`, `cognome`, `bambino` (SI/NO), `da_completare` (SI se il nome lo inserisce l'ospite). Lascia vuoti `codice` e `id`, poi menu **Check-in → Genera codici mancanti** (ricarica il foglio se il menu non c'è). Se il nucleo esiste già, riceve lo stesso codice.
- **Non cambiare un codice già inviato**: il link smetterebbe di funzionare.
- **Risposte:** una riga per persona nella scheda `Risposte` (partecipa SI/NO, menù, note, mezzo, alloggio, data). Se l'ospite modifica, le sue righe vengono sostituite. Per il catering basta filtrare `partecipa = SI`.

---

## Parte B – Sito su Netlify (amico, circa 5 minuti)

1. In `js/checkin.js`, riga `var API_URL = '';` → incolla tra gli apici l'URL `/exec` ricevuto da Nicola.
2. Verifica che il file **`_redirects`** sia nella cartella principale del sito (accanto a `index.html`). Su Mac i file che iniziano con `_` o `.` possono essere nascosti: va caricato comunque. Contenuto:
   ```
   /nv-*    /checkin.html    200
   /NV-*    /checkin.html    200
   ```
   Il `200` è una *rewrite*: l'ospite vede `nickandvale.world/nv-…` ma riceve `checkin.html`.
3. Pubblica come al solito (trascina la cartella in *Deploys* oppure push su Git).
4. **Test:**
   - `https://nickandvale.world/nv-` + un codice reale → compaiono i nomi.
   - completa un check-in di prova → la scheda `Risposte` si riempie. Poi cancella quelle righe.
   - `https://nickandvale.world/nv-abcdefgh` → "Codice non valido".

Modalità demo: se `API_URL` è vuoto la pagina usa dati finti e non salva niente; si prova con `/nv-demo2027` (oppure in locale con `checkin.html?codice=nv-demo2027`).

---

## Parte C – Invio (Nicola)

- La scheda **`Link da inviare`** ha una riga per nucleo con `nome_1`…`nome_5` (solo il nome proprio), `saluto` (es. "Mario, Giulia e Luca"), `link` e "inviato il": sono i campi da usare come segnaposto nel messaggio.
- Il link funziona su WhatsApp, email e nella partecipazione digitale; l'anteprima mostra "Nicola & Valeria · 24.09.2027 · Alghero".
- Il sito ricorda il codice sullo stesso telefono: chi torna dalla Home trova la sua prenotazione senza riaprire il link.

## Sicurezza in breve
- Codice: `nv-` + 8 caratteri da 31 simboli ≈ 850 miliardi di combinazioni: non si indovina.
- Un codice sbagliato mostra solo "codice non valido"; non c'è ricerca per nome.
- Lo script controlla codice, membri e scadenza anche lato server, e neutralizza testi che inizierebbero formule nel foglio.
- Chi ha il link vede nomi e risposte del proprio nucleo: non inoltrarlo fuori dal nucleo.
