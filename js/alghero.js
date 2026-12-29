// Scopri Alghero: mappa con filtri, scheda del luogo selezionato ed elenco.
// Per aggiungere o modificare un luogo basta cambiare l'array "raw" qui sotto.
// x, y = posizione del pin sulla mappa illustrata (riquadro 648 x 408).
(function () {
  // MAPPA GOOGLE (My Maps): incollate qui l'ID della mappa, cioè il testo dopo "mid=" nel
  // codice di incorporamento (es. <iframe src="https://www.google.com/maps/d/embed?mid=1AbC...">).
  // Finché resta vuoto, il sito mostra la mappa illustrata con i pin numerati.
  var MYMAPS_ID = '1N5u8VR-OK-DO3YDekVHln_9Eh3JcDUI';

  var CATS = {
    matrimonio: { label: 'MATRIMONIO', color: '#001F3F' },
    alberghi: { label: 'ALBERGHI CONVENZIONATI', color: '#6A1B2E' },
    vedere: { label: 'DA VEDERE', color: '#7A5A14' },
    spiagge: { label: 'SPIAGGE', color: '#1F6079' },
    mangiare: { label: 'DOVE MANGIARE', color: '#9A3F1A' }
  };
  var q = (s) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s);
  var P = 'PROPOSTA · DA CONFERMARE';
  var raw = [
    { id: 'chiesa', cat: 'matrimonio', name: 'Chiesa di San Francesco', zone: 'Via Carlo Alberto, 46 · centro storico', desc: 'Cerimonia alle 16:00. Siamo nel cuore del centro storico: arrivate con un po’ di anticipo, i parcheggi vicini sono pochi.', x: 448, y: 338, url: q('Chiesa di San Francesco Alghero') },
    { id: 'villasole', cat: 'matrimonio', name: 'Villa Sole', zone: 'Str. Vicinale Scala Mala, 3 · fuori città', desc: 'Ricevimento dalle 18:00, open bar e festa dalle 23:30.', x: 548, y: 322, url: q('Villasole Alghero') },
    { id: 'h1', cat: 'alberghi', name: '[HOTEL CONVENZIONATO 1]', zone: '[ZONA · DISTANZA DALLA CHIESA]', desc: '[CODICE O TARIFFA CONVENZIONATA, SCADENZA DEL BLOCCO CAMERE, COME PRENOTARE]', x: 504, y: 298, tag: 'SEGNAPOSTO', url: '' },
    { id: 'h2', cat: 'alberghi', name: '[HOTEL CONVENZIONATO 2]', zone: '[ZONA · DISTANZA DALLA CHIESA]', desc: '[CODICE O TARIFFA CONVENZIONATA, SCADENZA DEL BLOCCO CAMERE, COME PRENOTARE]', x: 514, y: 350, tag: 'SEGNAPOSTO', url: '' },
    { id: 'h3', cat: 'alberghi', name: '[HOTEL CONVENZIONATO 3]', zone: '[ZONA · DISTANZA DALLA CHIESA]', desc: '[CODICE O TARIFFA CONVENZIONATA, SCADENZA DEL BLOCCO CAMERE, COME PRENOTARE]', x: 392, y: 262, tag: 'SEGNAPOSTO', url: '' },
    { id: 'centro', cat: 'vedere', name: 'Centro storico e Bastioni', zone: 'Alghero centro', desc: 'Vicoli, torri e la passeggiata sui bastioni affacciati sul mare: il posto giusto per il tramonto e un aperitivo.', x: 456, y: 308, tag: P, url: q('Bastioni Marco Polo Alghero') },
    { id: 'nettuno', cat: 'vedere', name: 'Grotta di Nettuno e Capo Caccia', zone: 'Capo Caccia', desc: 'Grotta marina sotto la falesia: si raggiunge in barca dal porto di Alghero oppure a piedi con la scalinata dell’Escala del Cabirol. Orari e biglietti da verificare.', x: 82, y: 326, tag: P, url: q('Grotta di Nettuno Alghero') },
    { id: 'palmavera', cat: 'vedere', name: 'Nuraghe di Palmavera', zone: 'Strada per Porto Conte', desc: 'Villaggio nuragico tra Fertilia e Porto Conte, facile da abbinare a una giornata al mare nel golfo.', x: 286, y: 240, tag: P, url: q('Nuraghe di Palmavera') },
    { id: 'anghelu', cat: 'vedere', name: 'Necropoli di Anghelu Ruju', zone: 'Verso l’aeroporto', desc: 'Necropoli prenuragica di domus de janas, tra i vigneti a nord della città.', x: 461, y: 163, tag: P, url: q('Necropoli di Anghelu Ruju') },
    { id: 'mariapia', cat: 'spiagge', name: 'Lido di San Giovanni e Maria Pia', zone: 'A piedi o in bici dal centro', desc: 'Le spiagge di città: lunghe, sabbiose e con stabilimenti. Maria Pia ha dune e pineta alle spalle.', x: 414, y: 288, tag: P, url: q('Spiaggia di Maria Pia Alghero') },
    { id: 'bombarde', cat: 'spiagge', name: 'Le Bombarde', zone: 'Golfo, verso Porto Conte', desc: 'Sabbia chiara e fine tra scogliere rossastre, con servizi sull’arenile.', x: 250, y: 260, tag: P, url: q('Spiaggia Le Bombarde Alghero') },
    { id: 'lazzaretto', cat: 'spiagge', name: 'Lazzaretto', zone: 'Golfo, accanto a Le Bombarde', desc: 'Piccole calette di sabbia fine e mare turchese, circondate dalla macchia mediterranea.', x: 286, y: 266, tag: P, url: q('Spiaggia del Lazzaretto Alghero') },
    { id: 'mugoni', cat: 'spiagge', name: 'Mugoni', zone: 'Baia di Porto Conte', desc: 'Acqua bassa e calma, pineta alle spalle e vista su Capo Caccia: ideale con i bambini.', x: 184, y: 212, tag: P, url: q('Spiaggia di Mugoni') },
    { id: 'portoferro', cat: 'spiagge', name: 'Porto Ferro', zone: 'Costa nord-ovest', desc: 'Spiaggia ampia e selvaggia, amata dai surfisti, con sentieri nella pineta.', x: 176, y: 50, tag: P, url: q('Spiaggia di Porto Ferro') },
    { id: 'pavone', cat: 'mangiare', name: 'Il Pavone', zone: 'Piazza Sulis · centro', desc: 'Classico di pesce con veranda sul mare, da quasi 50 anni. Segnalato dalla Guida Michelin. €€', x: 462, y: 366, tag: P, url: q('Il Pavone Piazza Sulis Alghero') },
    { id: 'musciora', cat: 'mangiare', name: 'Musciora', zone: 'Via Mazzini · centro', desc: 'Cucina sarda moderna a gestione familiare, menù di mare e di terra. Segnalato dalla Guida Michelin. €€€', x: 482, y: 334, tag: P, url: q('Musciora Via Mazzini Alghero') },
    { id: 'lepanto', cat: 'mangiare', name: 'La Lepanto', zone: 'Centro storico', desc: 'Pesce del giorno e l’aragosta, anche alla catalana: il piatto simbolo di Alghero.', x: 490, y: 372, tag: P, url: q('Ristorante La Lepanto Alghero') },
    { id: 'tuguri', cat: 'mangiare', name: 'Al Tuguri', zone: 'Centro storico', desc: 'Ristorante storico in un antico edificio del centro, cucina della tradizione algherese.', x: 478, y: 310, tag: P, url: q('Al Tuguri Alghero') },
    { id: 'samandra', cat: 'mangiare', name: 'Sa Mandra', zone: 'Campagna verso l’aeroporto', desc: 'Agriturismo con cucina sarda di terra. Segnalato dalla Guida Michelin. Serve l’auto. €€', x: 404, y: 214, tag: P, url: q('Agriturismo Sa Mandra Alghero') }
  ];

  var items = raw.map(function (it, i) {
    return Object.assign({}, it, { n: String(i + 1), color: CATS[it.cat].color, catLabel: CATS[it.cat].label });
  });
  var state = { filter: 'tutto', selected: 'chiesa' };
  var chipDefs = [
    ['tutto', 'TUTTO'], ['matrimonio', 'MATRIMONIO'], ['alberghi', 'ALBERGHI'],
    ['vedere', 'DA VEDERE'], ['spiagge', 'SPIAGGE'], ['mangiare', 'DOVE MANGIARE']
  ];
  var titles = { tutto: 'Tutte le tappe', matrimonio: 'Il matrimonio', alberghi: 'Alberghi convenzionati', vedere: 'Da vedere', spiagge: 'Spiagge', mangiare: 'Dove mangiare' };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }

  function render() {
    var f = state.filter;
    var sel = items.filter(function (it) { return it.id === state.selected; })[0] || items[0];
    var shown = items.filter(function (it) { return f === 'tutto' || it.cat === f; });

    $('chips').innerHTML = chipDefs.map(function (d) {
      var on = f === d[0];
      var col = d[0] === 'tutto' ? '#001F3F' : CATS[d[0]].color;
      var style = 'min-height:44px;padding:10px 18px;border-radius:22px;font-size:13px;letter-spacing:.18em;cursor:pointer;border:2px solid ' + col + ';background:' + (on ? col : 'transparent') + ';color:' + (on ? '#FFFFFF' : col);
      return '<button type="button" data-filter="' + d[0] + '" aria-pressed="' + on + '" style="' + style + '">' + d[1] + '</button>';
    }).join('');

    if (!useGmap) $('pins').innerHTML = shown.map(function (it) {
      var on = it.id === sel.id;
      var size = on ? 34 : 26;
      var ph = it.cat === 'alberghi';
      var style = 'position:absolute;left:' + (it.x / 648 * 100).toFixed(2) + '%;top:' + (it.y / 408 * 100).toFixed(2) + '%;transform:translate(-50%,-50%);width:' + size + 'px;height:' + size + 'px;border-radius:50%;' +
        'background:' + it.color + ';color:#FFFFFF;border:' + (ph ? '2px dashed #C5A059' : '2px solid #FFFFFF') + ';' +
        'box-shadow:' + (on ? '0 0 0 3px #C5A059' : '0 1px 3px rgba(0,0,0,.35)') + ';font-size:' + (on ? 14 : 12) + 'px;font-family:inherit;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:' + (on ? 3 : 1);
      return '<button type="button" data-select="' + it.id + '" aria-label="' + esc(it.n + '. ' + it.name) + '" style="' + style + '">' + it.n + '</button>';
    }).join('');

    var d = '<div style="display:flex;justify-content:space-between;gap:12px;font-size:12px;letter-spacing:.2em;color:#C5A059"><span>' + esc(sel.catLabel) + '</span><span>N. ' + sel.n + '</span></div>' +
      '<span style="font-size:26px;line-height:1.2;letter-spacing:.04em">' + esc(sel.name) + '</span>' +
      '<span style="font-size:13px;letter-spacing:.12em;color:#C5A059">' + esc(sel.zone) + '</span>' +
      '<p style="margin:0;font-size:15px">' + esc(sel.desc) + '</p>';
    if (sel.tag) d += '<span style="align-self:flex-start;border:1px dashed #C5A059;color:#C5A059;border-radius:4px;padding:4px 10px;font-size:11px;letter-spacing:.2em">' + esc(sel.tag) + '</span>';
    d += '<div style="flex:1 1 auto"></div>';
    d += sel.url
      ? '<a href="' + esc(sel.url) + '" target="_blank" rel="noopener" style="align-self:flex-start;background:#C5A059;color:#001F3F;padding:12px 22px;min-height:44px;box-sizing:border-box;display:inline-flex;align-items:center;border-radius:4px;font-size:14px;letter-spacing:.18em">APRI IN GOOGLE MAPS</a>'
      : '<span style="font-size:13px;letter-spacing:.15em;color:#C5A059">[LINK E INDIRIZZO DA INSERIRE]</span>';
    $('detail').innerHTML = d;

    $('listTitle').textContent = titles[f];
    $('count').textContent = String(shown.length);

    $('cards').innerHTML = shown.map(function (it) {
      var on = it.id === sel.id;
      var ph = it.cat === 'alberghi';
      var card = 'box-sizing:border-box;background:#FFFFFF;border:2px solid ' + (on ? '#C5A059' : (ph ? '#001F3F' : 'transparent')) + ';' + (ph ? 'border-style:dashed;' : '') + 'border-radius:10px;padding:22px;display:flex;flex-direction:column;gap:8px;min-height:240px';
      var badge = 'width:28px;height:28px;border-radius:50%;background:' + it.color + ';color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;font-size:12px;flex:0 0 auto';
      return '<div style="' + card + '">' +
        '<div style="display:flex;align-items:center;gap:12px"><span style="' + badge + '">' + it.n + '</span><span style="font-size:12px;letter-spacing:.2em;color:#001F3F">' + esc(it.catLabel) + '</span></div>' +
        '<span style="font-size:20px;line-height:1.25;letter-spacing:.04em;color:#001F3F">' + esc(it.name) + '</span>' +
        '<span style="font-size:13px;letter-spacing:.1em;color:#001F3F">' + esc(it.zone) + '</span>' +
        '<p style="margin:0;font-size:14px;color:#0A1A2E">' + esc(it.desc) + '</p>' +
        '<div style="flex:1 1 auto"></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between">' +
        '<button type="button" data-select="' + it.id + '" data-scroll="1" style="background:none;border:none;padding:10px 0;min-height:44px;cursor:pointer;font-size:13px;letter-spacing:.15em;color:#001F3F;text-decoration:underline">VEDI SULLA MAPPA</button>' +
        (it.tag ? '<span style="border:1px dashed #001F3F;color:#001F3F;border-radius:4px;padding:3px 8px;font-size:11px;letter-spacing:.18em">' + esc(it.tag) + '</span>' : '') +
        '</div></div>';
    }).join('');
  }

  // Mappa Google incorporata (solo se MYMAPS_ID è compilato)
  var mid = String(MYMAPS_ID || '').trim();
  var useGmap = /^[A-Za-z0-9_-]{10,}$/.test(mid);
  if (useGmap) {
    var fr = document.createElement('iframe');
    fr.src = 'https://www.google.com/maps/d/embed?mid=' + encodeURIComponent(mid);
    fr.title = 'Mappa Google: matrimonio, alberghi, cosa vedere, spiagge e ristoranti ad Alghero';
    fr.loading = 'lazy';
    fr.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
    fr.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0';
    $('gmap').appendChild(fr);
    $('gmap').hidden = false;
    $('illustrata').hidden = true;
    $('illustrata').style.display = 'none';
    $('mapNote').textContent = 'Mappa Google: toccate un segnaposto per i dettagli, o usate l’elenco qui sotto.';
    $('mapFull').href = 'https://www.google.com/maps/d/viewer?mid=' + encodeURIComponent(mid);
    $('mapFull').hidden = false;
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filter],[data-select]');
    if (!b) return;
    if (b.hasAttribute('data-filter')) {
      var id = b.getAttribute('data-filter');
      var first = items.filter(function (it) { return id === 'tutto' || it.cat === id; })[0];
      state.filter = id;
      if (first) state.selected = first.id;
    } else {
      state.selected = b.getAttribute('data-select');
      if (b.hasAttribute('data-scroll')) document.getElementById('mappa').scrollIntoView();
    }
    render();
  });

  render();
})();
