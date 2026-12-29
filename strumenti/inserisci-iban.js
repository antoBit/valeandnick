// Inserisce IBAN e intestatari in regali.html durante la pubblicazione su Netlify,
// così i dati veri non finiscono nella repo.
//
// Su Netlify:
//   variabili d'ambiente: IBAN e INTESTATARI
//   comando di build:     node strumenti/inserisci-iban.js
// Se le variabili mancano, la pagina resta con i segnaposto e la pubblicazione va avanti.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'regali.html');
const esc = (s) => s.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

let html = fs.readFileSync(file, 'utf8');
for (const nome of ['IBAN', 'INTESTATARI']) {
  const valore = process.env[nome];
  if (!valore || !valore.trim()) {
    console.log(nome + ': variabile non impostata, resta il segnaposto.');
    continue;
  }
  html = html.split('[' + nome + ']').join(esc(valore));
  console.log(nome + ': inserito.'); // il valore non viene scritto nel log
}
fs.writeFileSync(file, html);
