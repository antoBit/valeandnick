// Check-in RSVP con link personale: nickandvale.world/nv-xxxxxxxx
// Prima la lettera (lettera.html in sovrimpressione), poi gli step: benvenuti, passeggeri, menù, viaggio, carta d'imbarco.
//
// CONFIGURAZIONE: incollare in API_URL l'URL dell'App web di Google Apps Script (finisce con /exec).
// Finché API_URL è vuoto la pagina funziona in DEMO con dati finti: aprire /nv-demo2027 o checkin.html?codice=nv-demo2027.
(function () {
  var API_URL = '';

  var CODE_RE = /nv-[a-z0-9]{8}/i;
  var DEMO = {
    'nv-demo2027': [
      { id: 'd1', nome: 'Mario Rossi', nomeProprio: 'Mario' },
      { id: 'd2', nome: 'Giulia Rossi', nomeProprio: 'Giulia' },
      { id: 'd3', nome: 'Figlio/a', bambino: true, daCompletare: true }
    ]
  };
  var DEMO_SCADENZA = '2027-05-31T21:59:59.000Z';

  var DIET = ['Nessuna esigenza', 'Vegetariano', 'Vegano', 'Senza glutine', 'Senza lattosio', 'Frutta a guscio', 'Altro'];
  var DIET_CHILD = ['Menù bambino', 'Porzione adulta', 'Seggiolone', 'Senza glutine', 'Senza lattosio', 'Frutta a guscio', 'Altro'];
  var TRAVEL = ['Aereo (AHO)', 'Nave', 'Auto', 'Sono già in Sardegna'];
  var STAY = ['Ho già prenotato', 'Cerco consigli', 'Sistemazione propria'];
  var STEP_NAMES = ['BENVENUTI', 'PASSEGGERI', 'MENÙ', 'VIAGGIO', 'IMBARCO'];

  var s = {
    step: 0, // 0 = caricamento / errore
    status: 'loading', // loading | nocode | invalid | neterror | ok
    code: '', membri: [], risposta: null, scadenza: '', modificabile: false,
    attend: {}, diet: {}, names: {}, notes: '', travel: '', stay: '',
    saving: false, error: ''
  };

  // ---- utilità ----
  function esc(x) {
    return String(x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var chipBase = 'cursor:pointer;min-height:44px;padding:8px 16px;border-radius:999px;font-size:14px;letter-spacing:.1em;border:2px solid #001F3F;';
  function chipStyle(on) { return chipBase + (on ? 'background:#001F3F;color:#C5A059;' : 'background:transparent;color:#001F3F;'); }
  var btnBase = 'cursor:pointer;min-height:44px;padding:8px 18px;border-radius:4px;font-size:14px;letter-spacing:.15em;border:2px solid #001F3F;';
  function btnStyle(on) { return btnBase + (on ? 'background:#001F3F;color:#C5A059;' : 'background:transparent;color:#001F3F;'); }
  var BTN_BACK = 'cursor:pointer;min-height:48px;padding:12px 24px;border:2px solid #001F3F;border-radius:4px;background:transparent;color:#001F3F;font-size:15px;letter-spacing:.2em';
  var BTN_NEXT = 'cursor:pointer;min-height:48px;padding:12px 28px;border:0;border-radius:4px;background:#001F3F;color:#C5A059;font-size:15px;letter-spacing:.2em';
  var INPUT = 'box-sizing:border-box;min-height:48px;padding:10px 14px;border:2px solid #001F3F;border-radius:6px;background:#FBF8F0;color:#0A1A2E;font-size:17px;letter-spacing:.1em';
  function btn(action, label, style, extra) { return '<button type="button" data-action="' + action + '"' + (extra || '') + ' style="' + style + '">' + label + '</button>'; }
  function header(kicker, title, text) {
    return '<div style="display:flex;flex-direction:column;gap:6px"><span style="font-size:13px;letter-spacing:.25em">' + kicker + '</span>' +
      '<h2 style="margin:0;font-size:28px;font-weight:400;letter-spacing:.05em">' + title + '</h2>' +
      '<p style="margin:0;font-size:15px;color:#0A1A2E">' + text + '</p></div>';
  }
  function errorBox() {
    return s.error ? '<p role="alert" style="margin:0;font-size:14px;letter-spacing:.04em;color:#001F3F;border:2px solid #001F3F;border-radius:6px;padding:10px 14px">' + esc(s.error) + '</p>' : '';
  }
  function nav(nextAction, nextLabel, nextStyle) {
    return '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
      btn('back', '← INDIETRO', BTN_BACK) + btn(nextAction, nextLabel, nextStyle || BTN_NEXT) + '</div>';
  }

  // scelte che si escludono a vicenda: "Nessuna esigenza" con tutto il resto, "Menù bambino" con "Porzione adulta"
  var EXCLUSIVE = { 'Nessuna esigenza': 'ALL', 'Menù bambino': ['Porzione adulta'], 'Porzione adulta': ['Menù bambino'] };
  function toggleDiet(cur, v) {
    if (cur.indexOf(v) >= 0) return cur.filter(function (x) { return x !== v; });
    if (EXCLUSIVE[v] === 'ALL') return [v];
    var out = cur.filter(function (x) { return x !== 'Nessuna esigenza' && (EXCLUSIVE[v] || []).indexOf(x) < 0; });
    return out.concat([v]);
  }

  // ---- dati derivati ----
  function isAttending(id) { return s.attend[id] !== false; }
  function nameOf(g) { return g.daCompletare ? (s.names[g.id] || '').trim() : g.nome; }
  function labelOf(g) { return nameOf(g) || g.nome; }
  function roleOf(g) { return g.bambino ? 'BAMBINO' : 'PASSEGGERO'; }
  function attending() { return s.membri.filter(function (g) { return isAttending(g.id); }); }
  function dietOf(g) { return s.diet[g.id] || (g.bambino ? ['Menù bambino'] : []); }
  function fmtDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function greeting() {
    var n = s.membri.filter(function (g) { return !g.daCompletare; }).map(function (g) { return g.nomeProprio || g.nome.split(' ')[0]; });
    if (!n.length) return 'Ciao!';
    return 'Ciao ' + (n.length === 1 ? n[0] : n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1]) + '!';
  }
  // riporta nello stato del form le risposte già salvate
  function loadAnswers() {
    s.attend = {}; s.diet = {}; s.names = {}; s.notes = ''; s.travel = ''; s.stay = '';
    var r = s.risposta;
    if (!r) return;
    (r.ospiti || []).forEach(function (o) {
      s.attend[o.id] = !!o.partecipa;
      if (o.partecipa) s.diet[o.id] = o.menu || [];
      var g = s.membri.filter(function (m) { return m.id === o.id; })[0];
      if (g && g.daCompletare && o.nome && o.nome !== g.nome) s.names[o.id] = o.nome;
    });
    s.notes = r.note_cucina || ''; s.travel = r.mezzo || ''; s.stay = r.alloggio || '';
  }

  // ---- schermate senza invito ----
  function message(kicker, title, text, retry) {
    return '<div style="display:flex;flex-direction:column;gap:24px">' + header(kicker, title, text) +
      '<div style="display:flex;flex-wrap:wrap;gap:12px">' + (retry ? btn('retry', 'RIPROVA', BTN_BACK) : '') + '<a href="index.html" style="background:#001F3F;color:#C5A059;padding:12px 28px;min-height:48px;box-sizing:border-box;display:inline-flex;align-items:center;border-radius:4px;font-size:15px;letter-spacing:.2em">TORNA ALLA HOME</a></div></div>';
  }
  function screen0() {
    if (s.status === 'loading') return '<p style="margin:0;font-size:16px;letter-spacing:.15em">RICERCA PRENOTAZIONE IN CORSO…</p>';
    if (s.status === 'nocode') return message('CHECK-IN', 'Usa il tuo link personale', 'Per fare il check-in apri il link che hai ricevuto con la partecipazione: ti porta direttamente alla tua prenotazione.');
    if (s.status === 'neterror') return message('CHECK-IN', 'Connessione non riuscita', 'Non siamo riusciti a leggere la prenotazione. Controlla la connessione e riprova.', true);
    return message('CHECK-IN', 'Codice non valido', 'Controlla di aver aperto il link completo ricevuto con la partecipazione.');
  }

  // ---- step ----
  function step1() {
    var done = !!s.risposta, sum = '';
    var status = done
      ? 'Check-in effettuato il ' + fmtDate(s.risposta.aggiornato_il) + '.'
      : 'Check-in da completare.';
    var dl = s.modificabile
      ? (done ? 'Puoi modificare le risposte fino al ' + fmtDate(s.scadenza) + '.' : 'Ti chiediamo di rispondere entro il ' + fmtDate(s.scadenza) + '.')
      : 'Il check-in è chiuso dal ' + fmtDate(s.scadenza) + '. Per cambiamenti scrivici direttamente.';
    if (done) {
      sum = '<div style="display:flex;flex-direction:column;gap:10px">' + s.risposta.ospiti.map(function (o) {
        return '<div style="box-sizing:border-box;border:2px solid #001F3F;border-radius:8px;padding:12px 18px;display:flex;flex-wrap:wrap;gap:8px 20px;justify-content:space-between;align-items:center">' +
          '<span style="font-size:18px;letter-spacing:.06em">' + esc(o.nome) + '</span>' +
          '<span style="font-size:13px;letter-spacing:.18em">' + (o.partecipa ? 'CI SARÀ' : 'NON CI SARÀ') + '</span></div>';
      }).join('') + '</div>';
    } else {
      sum = '<div style="display:flex;flex-direction:column;gap:6px"><span style="font-size:13px;letter-spacing:.2em">PASSEGGERI SU QUESTA PRENOTAZIONE</span>' +
        '<span style="font-size:18px;letter-spacing:.06em">' + s.membri.map(function (g) { return esc(g.nome); }).join(' · ') + '</span></div>';
    }
    var badge = '<span style="align-self:flex-start;font-size:12px;letter-spacing:.2em;padding:6px 14px;border-radius:999px;' +
      (done ? 'background:#001F3F;color:#C5A059' : 'border:2px solid #001F3F') + '">' + (done ? 'CHECK-IN EFFETTUATO' : 'CHECK-IN DA FARE') + '</span>';
    var actions = '';
    if (s.modificabile) actions += btn('start', done ? 'MODIFICA RISPOSTE →' : 'INIZIA IL CHECK-IN →', BTN_NEXT);
    actions += btn('letter', 'RIVEDI LA LETTERA', BTN_BACK);
    if (done && attending().length) actions += btn('pass', 'CARTA D\'IMBARCO', BTN_BACK);
    return '<div style="display:flex;flex-direction:column;gap:24px">' +
      header('PRENOTAZIONE ' + esc(s.code.toUpperCase()), esc(greeting()), status + ' ' + dl) + badge + sum +
      '<div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:flex-end">' + actions + '</div></div>';
  }

  function step2() {
    var h = '<div style="display:flex;flex-direction:column;gap:24px">' +
      header('STEP 2 · PASSEGGERI', 'Chi sarà a bordo?', 'Posti riservati: ' + s.membri.length + '. Indica per ogni persona se ci sarà.') +
      '<div style="display:flex;flex-direction:column;gap:14px">';
    s.membri.forEach(function (g) {
      var yes = isAttending(g.id);
      h += '<div style="box-sizing:border-box;border:2px solid #001F3F;border-radius:8px;padding:18px 20px;display:flex;flex-direction:column;gap:14px">' +
        '<div style="display:flex;flex-wrap:wrap;gap:14px 24px;align-items:center;justify-content:space-between">' +
        '<div style="display:flex;flex-direction:column"><span style="font-size:12px;letter-spacing:.2em;opacity:.75">' + roleOf(g) + '</span><span style="font-size:20px;letter-spacing:.06em">' + esc(g.daCompletare ? (nameOf(g) || g.nome) : g.nome) + '</span></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px">' +
        btn('attendYes', 'CI SARÒ', btnStyle(yes), ' data-id="' + esc(g.id) + '" aria-pressed="' + yes + '"') +
        btn('attendNo', 'NON POTRÒ', btnStyle(!yes), ' data-id="' + esc(g.id) + '" aria-pressed="' + !yes + '"') +
        '</div></div>';
      if (g.daCompletare && yes) {
        h += '<div style="display:flex;flex-direction:column;gap:8px"><label for="n_' + esc(g.id) + '" style="font-size:13px;letter-spacing:.2em">NOME E COGNOME</label>' +
          '<input id="n_' + esc(g.id) + '" data-name="' + esc(g.id) + '" type="text" maxlength="80" value="' + esc(s.names[g.id] || '') + '" placeholder="Nome Cognome" style="' + INPUT + '"></div>';
      }
      h += '</div>';
    });
    return h + '</div>' + errorBox() + nav('nextFromGuests', 'AVANTI →') + '</div>';
  }

  function step3() {
    var h = '<div style="display:flex;flex-direction:column;gap:24px">' +
      header('STEP 3 · SERVIZI A BORDO', 'Menù e intolleranze', 'Seleziona tutto ciò che serve alla cucina, per ogni passeggero.');
    var list = attending();
    if (list.length) {
      h += '<div style="display:flex;flex-direction:column;gap:18px">';
      list.forEach(function (g) {
        var cur = dietOf(g);
        h += '<div style="box-sizing:border-box;border:2px solid #001F3F;border-radius:8px;padding:18px 20px;display:flex;flex-direction:column;gap:12px">' +
          '<div style="display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline"><span style="font-size:18px;letter-spacing:.06em">' + esc(labelOf(g)) + '</span><span style="font-size:12px;letter-spacing:.18em;opacity:.75">' + roleOf(g) + '</span></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:10px">' +
          (g.bambino ? DIET_CHILD : DIET).map(function (label) {
            var on = cur.indexOf(label) >= 0;
            return btn('diet', esc(label), chipStyle(on), ' data-id="' + esc(g.id) + '" data-value="' + esc(label) + '" aria-pressed="' + on + '"');
          }).join('') + '</div></div>';
      });
      h += '</div><div style="display:flex;flex-direction:column;gap:8px"><label for="notes" style="font-size:13px;letter-spacing:.2em">NOTE PER LA CUCINA (FACOLTATIVO)</label>' +
        '<input id="notes" data-field="notes" type="text" maxlength="300" value="' + esc(s.notes) + '" placeholder="Es. specificare allergie particolari" style="' + INPUT + ';font-size:16px;letter-spacing:normal"></div>';
    } else {
      h += '<p style="margin:0;font-size:15px;color:#0A1A2E">Nessun passeggero confermato: puoi passare allo step successivo.</p>';
    }
    return h + errorBox() + nav('nextFromMenu', 'AVANTI →') + '</div>';
  }

  function chips(list, key) {
    return list.map(function (label) {
      var on = s[key] === label;
      return btn('pick', esc(label), chipStyle(on), ' data-key="' + key + '" data-value="' + esc(label) + '" aria-pressed="' + on + '"');
    }).join('');
  }
  function step4() {
    var label = s.saving ? 'SALVATAGGIO…' : 'CONFERMA CHECK-IN';
    return '<div style="display:flex;flex-direction:column;gap:24px">' +
      header('STEP 4 · VIAGGIO E ALLOGGIO', 'Come arriverete ad Alghero?', 'Ci aiuta a organizzare gli spostamenti. Nella pagina <a href="alghero.html" style="text-decoration:underline">Scopri Alghero</a> trovate i nostri consigli su trasporti e alloggi.') +
      '<div style="display:flex;flex-direction:column;gap:10px"><span style="font-size:13px;letter-spacing:.2em">MEZZO DI TRASPORTO</span><div style="display:flex;flex-wrap:wrap;gap:10px">' + chips(TRAVEL, 'travel') + '</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:10px"><span style="font-size:13px;letter-spacing:.2em">ALLOGGIO</span><div style="display:flex;flex-wrap:wrap;gap:10px">' + chips(STAY, 'stay') + '</div></div>' +
      errorBox() + nav('submit', label, BTN_NEXT.replace('background:#001F3F;color:#C5A059', 'background:#C5A059;color:#001F3F') + (s.saving ? ';opacity:.6;cursor:wait' : '')) + '</div>';
  }
  function step5() {
    var list = attending();
    var has = list.length > 0;
    var names = list.map(function (g) { return labelOf(g).toUpperCase(); }).join(' / ');
    var h = '<div style="display:flex;flex-direction:column;gap:24px">' +
      header('STEP 5 · IMBARCO', has ? 'Check-in completato: buon viaggio!' : 'Grazie per averci avvisato',
        has ? 'Ecco la vostra carta d\'imbarco. Non vediamo l\'ora di festeggiare con voi.' : 'Ci dispiace non potervi avere a bordo.' + (s.modificabile ? ' Potete cambiare risposta fino al ' + fmtDate(s.scadenza) + '.' : ''));
    if (has) {
      h += '<div style="position:relative;display:flex;background:#001F3F;color:#F4EEDF;border-radius:14px">' +
        '<div style="flex:1 1 auto;min-width:0;box-sizing:border-box;padding:24px 28px;display:flex;flex-direction:column;gap:16px">' +
        '<div style="display:flex;justify-content:space-between;gap:12px;font-size:12px;letter-spacing:.2em;color:#C5A059"><span>CARTA D\'IMBARCO</span><span>NV 2409</span></div>' +
        '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:28px;letter-spacing:.08em;line-height:1;color:#C5A059"><span>INSIEME</span>' +
        '<svg width="40" height="20" viewBox="0 0 48 24" fill="none" stroke="#C5A059" stroke-width="2" aria-hidden="true"><path d="M2 12 H44 M34 4 L44 12 L34 20"/></svg><span>AHO</span></div>' +
        '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 20px;font-size:13px;letter-spacing:.12em">' +
        '<div style="grid-column:span 2"><div style="color:#C5A059">PASSEGGERI</div><div style="font-size:17px">' + esc(names) + '</div></div>' +
        '<div><div style="color:#C5A059">PRENOTAZIONE</div><div style="font-size:17px">' + esc(s.code.toUpperCase()) + '</div></div>' +
        '<div><div style="color:#C5A059">DATA</div><div style="font-size:17px">24 SET 2027</div></div>' +
        '<div><div style="color:#C5A059">IMBARCO</div><div style="font-size:17px">16:00</div></div>' +
        '<div><div style="color:#C5A059">POSTO</div><div style="font-size:17px">A SORPRESA</div></div></div>' +
        '<div style="height:40px;background:repeating-linear-gradient(90deg,#F4EEDF 0 2px,transparent 2px 5px,#F4EEDF 5px 6px,transparent 6px 10px,#F4EEDF 10px 13px,transparent 13px 15px)" role="img" aria-label="Codice a barre decorativo"></div></div>' +
        '<div style="flex:0 0 150px;box-sizing:border-box;border-left:2px dashed #C5A059;padding:24px 18px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;font-size:13px;letter-spacing:.12em;color:#C5A059">' +
        '<div><div style="opacity:.8">CHECK-IN</div><div style="font-size:16px;color:#F4EEDF">COMPLETATO</div></div>' +
        '<div><div style="opacity:.8">DATA</div><div style="font-size:16px;color:#F4EEDF">24 SET 2027</div></div></div>' +
        '<div style="position:absolute;right:138px;top:-12px;width:24px;height:24px;border-radius:50%;background:#F4EEDF"></div>' +
        '<div style="position:absolute;right:138px;bottom:-12px;width:24px;height:24px;border-radius:50%;background:#F4EEDF"></div></div>';
    }
    return h + '<p style="margin:0;font-size:14px;color:#0A1A2E">' + (s.modificabile ? 'Puoi modificare le risposte fino al ' + fmtDate(s.scadenza) + ' riaprendo lo stesso link. ' : '') + 'Il tavolo ti verrà comunicato più avanti.</p>' +
      '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px">' + (s.modificabile ? btn('edit', 'MODIFICA RISPOSTE', BTN_BACK) : '<span></span>') +
      '<a href="index.html" style="background:#001F3F;color:#C5A059;padding:12px 28px;min-height:48px;box-sizing:border-box;display:inline-flex;align-items:center;border-radius:4px;font-size:15px;letter-spacing:.2em">TORNA ALLA HOME</a></div></div>';
  }

  function render() {
    var prog = document.getElementById('progress');
    prog.innerHTML = s.step === 0 ? '' : STEP_NAMES.map(function (n, i) {
      var cur = i + 1 === s.step, done = i + 1 < s.step;
      var st = 'box-sizing:border-box;min-height:36px;padding:6px 14px;border-radius:999px;font-size:12px;letter-spacing:.18em;display:inline-flex;align-items:center;border:1px solid #C5A059;' +
        (cur ? 'background:#C5A059;color:#001F3F;' : done ? 'background:#00152B;color:#C5A059;' : 'background:transparent;color:#C5A059;');
      return '<li style="' + st + '"' + (cur ? ' aria-current="step"' : '') + '>' + (i + 1) + ' · ' + n + '</li>';
    }).join('');
    document.getElementById('step').innerHTML = [screen0, step1, step2, step3, step4, step5][s.step]();
  }
  function go(step) { s.step = step; s.error = ''; render(); window.scrollTo(0, 0); }

  // ---- backend ----
  function load(code) {
    if (!API_URL) {
      var d = DEMO[code];
      return Promise.resolve(d ? { ok: true, codice: code, membri: d, risposta: null, scadenza: DEMO_SCADENZA, modificabile: new Date() <= new Date(DEMO_SCADENZA) } : { ok: false });
    }
    return fetch(API_URL + '?code=' + encodeURIComponent(code)).then(function (r) { return r.json(); });
  }
  function save(payload) {
    if (!API_URL) {
      console.log('DEMO – risposte NON salvate:', payload);
      return Promise.resolve({ ok: true, risposta: {
        ospiti: payload.ospiti.map(function (o) { return { id: o.id, nome: o.nome, partecipa: o.partecipa, menu: o.menu }; }),
        note_cucina: payload.note_cucina, mezzo: payload.mezzo, alloggio: payload.alloggio, aggiornato_il: new Date().toISOString() } });
    }
    // text/plain evita il preflight CORS, Apps Script legge comunque il JSON
    return fetch(API_URL, { method: 'POST', body: JSON.stringify(payload) }).then(function (r) { return r.json(); });
  }
  function submit() {
    if (s.saving) return;
    var payload = {
      code: s.code,
      ospiti: s.membri.map(function (g) {
        var yes = isAttending(g.id);
        return { id: g.id, nome: labelOf(g), partecipa: yes, menu: yes ? dietOf(g) : [] };
      }),
      note_cucina: s.notes, mezzo: s.travel, alloggio: s.stay
    };
    s.saving = true; s.error = ''; render();
    save(payload).then(function (res) {
      s.saving = false;
      if (res && res.ok) { s.risposta = res.risposta; return go(5); }
      s.error = res && res.error === 'scaduto' ? 'Il check-in è chiuso: per cambiamenti scrivici direttamente.' : 'Salvataggio non riuscito. Riprova tra poco.';
      render();
    }).catch(function () {
      s.saving = false; s.error = 'Connessione non riuscita. Controlla la rete e riprova.'; render();
    });
  }

  // ---- eventi ----
  document.addEventListener('input', function (e) {
    var t = e.target, f = t.getAttribute && t.getAttribute('data-field'), n = t.getAttribute && t.getAttribute('data-name');
    if (f) s[f] = t.value;
    if (n) s.names[n] = t.value;
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-action]');
    if (!b) return;
    var a = b.getAttribute('data-action'), id = b.getAttribute('data-id'), v = b.getAttribute('data-value');
    switch (a) {
      case 'start': loadAnswers(); return go(2);
      case 'pass': return go(5);
      case 'attendYes': s.attend[id] = true; break;
      case 'attendNo': s.attend[id] = false; break;
      case 'diet':
        var g = s.membri.filter(function (x) { return x.id === id; })[0];
        s.diet[id] = toggleDiet(dietOf(g), v);
        break;
      case 'nextFromMenu':
        var altro = attending().some(function (g) { return dietOf(g).indexOf('Altro') >= 0; });
        if (altro && !s.notes.trim()) { s.error = 'Avete scelto «Altro»: scriveteci nelle note per la cucina di cosa si tratta.'; break; }
        return go(4);
      case 'retry': return boot();
      case 'letter': return showLetter();
      case 'pick': s[b.getAttribute('data-key')] = s[b.getAttribute('data-key')] === v ? '' : v; break;
      case 'nextFromGuests':
        var missing = s.membri.filter(function (g) { return g.daCompletare && isAttending(g.id) && !nameOf(g); });
        if (missing.length) { s.error = 'Inserisci nome e cognome di chi sarà con voi.'; break; }
        return go(3);
      case 'next': return go(Math.min(5, s.step + 1));
      case 'back': return go(Math.max(1, s.step - 1));
      case 'edit': loadAnswers(); return go(2);
      case 'submit': return submit();
    }
    render();
  });

  // ---- lettera di benvenuto (busta con sigillo -> carta d'imbarco), poi il check-in ----
  function showLetter() {
    var n = s.membri.filter(function (g) { return !g.daCompletare; }).map(function (g) { return g.nomeProprio || g.nome.split(' ')[0]; });
    var names = n.length <= 1 ? (n[0] || '') : n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1];
    if (s.membri.some(function (g) { return g.daCompletare && g.nome === '+1'; })) names = (names + ' +1').trim(); // solo "+1", gli altri nomi da completare restano fuori
    var d = new Date(s.scadenza), dl = isNaN(d) ? '' : ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear();
    var f = document.createElement('iframe');
    f.src = 'lettera.html?n=' + encodeURIComponent(names) + '&c=' + encodeURIComponent(s.code) + '&d=' + encodeURIComponent(dl);
    f.title = 'Lettera di invito';
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:100;background:#132a47';
    document.body.style.overflow = 'hidden';
    document.body.appendChild(f);
    function close(e) {
      if (e.source !== f.contentWindow || e.data !== 'nv-lettera-chiudi') return;
      try { localStorage.setItem('nv-lettera-' + s.code, '1'); } catch (err) {}
      window.removeEventListener('message', close);
      f.remove(); document.body.style.overflow = ''; window.scrollTo(0, 0);
    }
    window.addEventListener('message', close);
  }

  // ---- avvio: codice dal percorso (/nv-xxxxxxxx), da ?codice= o dall'ultima visita ----
  function findCode() {
    var m = location.pathname.match(CODE_RE) || (new URLSearchParams(location.search).get('codice') || '').match(CODE_RE);
    if (m) return m[0].toLowerCase();
    try { return localStorage.getItem('nv-codice') || ''; } catch (err) { return ''; }
  }
  function letterSeen() {
    try { return localStorage.getItem('nv-lettera-' + s.code) === '1'; } catch (err) { return false; }
  }
  function boot() {
    s.status = 'loading'; s.step = 0; render();
    load(s.code).then(function (res) {
      if (!res || !res.ok) {
        // codice sconosciuto -> "non valido"; problema del server -> "riprova"
        s.status = res && res.error && res.error !== 'codice_non_valido' ? 'neterror' : 'invalid';
        if (s.status === 'neterror') return render();
        try { if (localStorage.getItem('nv-codice') === s.code) localStorage.removeItem('nv-codice'); } catch (err) {}
        return render();
      }
      try { localStorage.setItem('nv-codice', s.code); } catch (err) {}
      s.status = 'ok'; s.membri = res.membri; s.risposta = res.risposta; s.scadenza = res.scadenza; s.modificabile = res.modificabile;
      loadAnswers();
      go(1);
      if (!letterSeen()) showLetter(); // la lettera si apre da sola solo alla prima visita
    }).catch(function () { s.status = 'neterror'; render(); });
  }

  s.code = findCode();
  if (!s.code) { s.status = 'nocode'; render(); return; }
  boot();
})();
