// Check-in RSVP a 5 step: cerca prenotazione, passeggeri, menù, viaggio, carta d'imbarco.
//
// ATTENZIONE: questo è un PROTOTIPO. Gli inviti sono finti (INVITES qui sotto) e le risposte
// NON vengono salvate da nessuna parte. Per la versione online servono:
//   1. cercaInvito(codice, cognome)  -> legge l'invito dal foglio dati (es. Google Sheets + webhook n8n)
//   2. salvaRisposte(payload)         -> scrive le risposte (vedi la funzione submit() più in basso)
(function () {
  // ---- DATI DI PROVA: da sostituire con la chiamata al backend ----
  var INVITES = {
    'NV-7K4Q': {
      surname: 'Rossi', title: 'Famiglia Rossi', freeSlots: 0,
      guests: [
        { id: 'a1', name: 'Mario Rossi' },
        { id: 'a2', name: 'Giulia Rossi' },
        { id: 'a3', name: 'Luca Rossi', child: true, age: 8 }
      ]
    },
    'NV-9M2X': {
      surname: 'Bianchi', title: 'Anna Bianchi', freeSlots: 1,
      guests: [{ id: 'b1', name: 'Anna Bianchi' }]
    }
  };
  var SHOW_TEST_CODES = true; // mettere false nella versione online

  var DIET = ['Nessuna esigenza', 'Vegetariano', 'Vegano', 'Senza glutine', 'Senza lattosio', 'Frutta a guscio', 'Altro'];
  var DIET_CHILD = ['Menù bambino', 'Porzione adulta', 'Seggiolone', 'Senza glutine', 'Senza lattosio', 'Frutta a guscio', 'Altro'];
  var TRAVEL = ['Aereo (AHO)', 'Nave', 'Auto', 'Sono già in Sardegna'];
  var STAY = ['Ho già prenotato', 'Cerco consigli', 'Sistemazione propria'];
  var STEP_NAMES = ['CERCA', 'PASSEGGERI', 'MENÙ', 'VIAGGIO', 'IMBARCO'];

  var s = {
    step: 1, code: '', surname: '', invite: '', error: '',
    attend: {}, diet: {}, plusOn: false, plusChosen: false, plusName: '',
    notes: '', travel: '', stay: ''
  };

  // ---- utilità ----
  function esc(x) {
    return String(x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var chipBase = 'cursor:pointer;min-height:44px;padding:8px 16px;border-radius:999px;font-size:14px;letter-spacing:.1em;border:2px solid #6A1B2E;';
  function chipStyle(on) { return chipBase + (on ? 'background:#6A1B2E;color:#C5A059;' : 'background:transparent;color:#6A1B2E;'); }
  var btnBase = 'cursor:pointer;min-height:44px;padding:8px 18px;border-radius:4px;font-size:14px;letter-spacing:.15em;border:2px solid #6A1B2E;';
  function btnStyle(on) { return btnBase + (on ? 'background:#6A1B2E;color:#C5A059;' : 'background:transparent;color:#6A1B2E;'); }
  var BTN_BACK = 'cursor:pointer;min-height:48px;padding:12px 24px;border:2px solid #6A1B2E;border-radius:4px;background:transparent;color:#6A1B2E;font-size:15px;letter-spacing:.2em';
  var BTN_NEXT = 'cursor:pointer;min-height:48px;padding:12px 28px;border:0;border-radius:4px;background:#6A1B2E;color:#C5A059;font-size:15px;letter-spacing:.2em';
  var INPUT = 'box-sizing:border-box;min-height:48px;padding:10px 14px;border:2px solid #6A1B2E;border-radius:6px;background:#FBF8F0;color:#2B1017;font-size:17px;letter-spacing:.1em';
  function btn(action, label, style, extra) { return '<button type="button" data-action="' + action + '"' + (extra || '') + ' style="' + style + '">' + label + '</button>'; }
  function header(kicker, title, text) {
    return '<div style="display:flex;flex-direction:column;gap:6px"><span style="font-size:13px;letter-spacing:.25em">' + kicker + '</span>' +
      '<h2 style="margin:0;font-size:28px;font-weight:400;letter-spacing:.05em">' + title + '</h2>' +
      '<p style="margin:0;font-size:15px;color:#2B1017">' + text + '</p></div>';
  }
  function errorBox() {
    return s.error ? '<p role="alert" style="margin:0;font-size:14px;letter-spacing:.04em;color:#6A1B2E;border:2px solid #6A1B2E;border-radius:6px;padding:10px 14px">' + esc(s.error) + '</p>' : '';
  }
  function nav(nextAction, nextLabel, nextStyle) {
    return '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
      btn('back', '← INDIETRO', BTN_BACK) + btn(nextAction, nextLabel, nextStyle || BTN_NEXT) + '</div>';
  }

  // ---- dati derivati ----
  function inv() { return INVITES[s.invite] || null; }
  function hasFreeSlot() { var i = inv(); return !!(i && i.freeSlots > 0); }
  function isAttending(id) { return s.attend[id] !== false; }
  function roleOf(g) { return g.child ? 'BAMBINO · ' + g.age + ' ANNI' : 'PASSEGGERO'; }
  function allGuests() {
    var base = inv() ? inv().guests : [];
    var plus = hasFreeSlot() && s.plusOn && s.plusName.trim() !== '' ? [{ id: 'p1', name: s.plusName.trim() }] : [];
    return base.concat(plus);
  }
  function attending() { return allGuests().filter(function (g) { return isAttending(g.id); }); }
  function dietOf(g) { return s.diet[g.id] || (g.child ? ['Menù bambino'] : []); }

  // ---- step ----
  function step1() {
    var h = '<div style="display:flex;flex-direction:column;gap:24px">' +
      header('STEP 1 · PRENOTAZIONE', 'Trova la tua prenotazione', 'Inquadrando il QR il codice è già inserito. Altrimenti scrivilo qui, insieme al cognome indicato sulla partecipazione.') +
      '<form id="searchForm" style="display:flex;flex-direction:column;gap:24px">' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px">' +
      '<div style="display:flex;flex-direction:column;gap:8px"><label for="code" style="font-size:13px;letter-spacing:.2em">CODICE PRENOTAZIONE</label>' +
      '<input id="code" data-field="code" type="text" autocomplete="off" value="' + esc(s.code) + '" placeholder="NV-XXXX" style="' + INPUT + '"></div>' +
      '<div style="display:flex;flex-direction:column;gap:8px"><label for="surname" style="font-size:13px;letter-spacing:.2em">COGNOME</label>' +
      '<input id="surname" data-field="surname" type="text" value="' + esc(s.surname) + '" placeholder="Il tuo cognome" style="' + INPUT + '"></div>' +
      '</div>' + errorBox() +
      '<div style="display:flex;justify-content:flex-end"><button type="submit" style="' + BTN_NEXT + '">CERCA PRENOTAZIONE →</button></div></form>';
    if (SHOW_TEST_CODES) {
      var t = 'cursor:pointer;min-height:44px;padding:8px 16px;border-radius:999px;font-size:14px;letter-spacing:.08em;border:2px solid #6A1B2E;background:transparent;color:#6A1B2E';
      h += '<div style="box-sizing:border-box;border:2px dashed #6A1B2E;border-radius:8px;padding:16px 18px;display:flex;flex-direction:column;gap:10px">' +
        '<span style="font-size:12px;letter-spacing:.2em">SOLO PROTOTIPO · CODICI DI PROVA</span><div style="display:flex;flex-wrap:wrap;gap:10px">' +
        btn('useFamily', 'NV-7K4Q · FAMIGLIA GIÀ DEFINITA', t) + btn('usePlusOne', 'NV-9M2X · +1 LIBERO', t) + '</div></div>';
    }
    return h + '</div>';
  }

  function step2() {
    var i = inv();
    var seats = i.guests.length + (hasFreeSlot() ? i.freeSlots : 0);
    var sub = hasFreeSlot() ? 'Hai ' + seats + ' posti: il tuo e uno per un accompagnatore.' : 'Posti riservati: ' + seats + '. Indica per ogni persona se ci sarà.';
    var h = '<div style="display:flex;flex-direction:column;gap:24px">' +
      header('STEP 2 · PASSEGGERI', 'Prenotazione trovata: ' + esc(i.title), sub) +
      '<div style="display:flex;flex-direction:column;gap:14px">';
    i.guests.forEach(function (g) {
      var yes = isAttending(g.id);
      h += '<div style="box-sizing:border-box;border:2px solid #6A1B2E;border-radius:8px;padding:18px 20px;display:flex;flex-wrap:wrap;gap:14px 24px;align-items:center;justify-content:space-between">' +
        '<div style="display:flex;flex-direction:column"><span style="font-size:12px;letter-spacing:.2em;opacity:.75">' + roleOf(g) + '</span><span style="font-size:20px;letter-spacing:.06em">' + esc(g.name) + '</span></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px">' +
        btn('attendYes', 'CI SARÒ', btnStyle(yes), ' data-id="' + g.id + '" aria-pressed="' + yes + '"') +
        btn('attendNo', 'NON POTRÒ', btnStyle(!yes), ' data-id="' + g.id + '" aria-pressed="' + !yes + '"') +
        '</div></div>';
    });
    if (hasFreeSlot()) {
      var off = s.plusChosen && !s.plusOn;
      h += '<div style="box-sizing:border-box;border:2px solid #6A1B2E;border-radius:8px;padding:18px 20px;display:flex;flex-direction:column;gap:14px">' +
        '<div style="display:flex;flex-direction:column"><span style="font-size:12px;letter-spacing:.2em;opacity:.75">ACCOMPAGNATORE (+1)</span><span style="font-size:16px;letter-spacing:.04em">Hai un posto in più: vuoi portare qualcuno?</span></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px">' +
        btn('plusYes', 'AGGIUNGO UN ACCOMPAGNATORE', btnStyle(s.plusOn), ' aria-pressed="' + s.plusOn + '"') +
        btn('plusNo', 'VENGO DA SOLO/A', btnStyle(off), ' aria-pressed="' + off + '"') + '</div>';
      if (s.plusOn) {
        h += '<div style="display:flex;flex-direction:column;gap:8px"><label for="plusname" style="font-size:13px;letter-spacing:.2em">NOME E COGNOME DELL\'ACCOMPAGNATORE</label>' +
          '<input id="plusname" data-field="plusName" type="text" value="' + esc(s.plusName) + '" placeholder="Nome Cognome" style="' + INPUT + '"></div>';
      }
      h += '</div>';
    }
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
        h += '<div style="box-sizing:border-box;border:2px solid #6A1B2E;border-radius:8px;padding:18px 20px;display:flex;flex-direction:column;gap:12px">' +
          '<div style="display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline"><span style="font-size:18px;letter-spacing:.06em">' + esc(g.name) + '</span><span style="font-size:12px;letter-spacing:.18em;opacity:.75">' + roleOf(g) + '</span></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:10px">' +
          (g.child ? DIET_CHILD : DIET).map(function (label) {
            var on = cur.indexOf(label) >= 0;
            return btn('diet', esc(label), chipStyle(on), ' data-id="' + g.id + '" data-value="' + esc(label) + '" aria-pressed="' + on + '"');
          }).join('') + '</div></div>';
      });
      h += '</div><div style="display:flex;flex-direction:column;gap:8px"><label for="notes" style="font-size:13px;letter-spacing:.2em">NOTE PER LA CUCINA (FACOLTATIVO)</label>' +
        '<input id="notes" data-field="notes" type="text" value="' + esc(s.notes) + '" placeholder="Es. specificare allergie particolari" style="' + INPUT + ';font-size:16px;letter-spacing:normal"></div>';
    } else {
      h += '<p style="margin:0;font-size:15px;color:#2B1017">Nessun passeggero confermato: puoi passare allo step successivo.</p>';
    }
    return h + nav('next', 'AVANTI →') + '</div>';
  }

  function chips(list, key) {
    return list.map(function (label) {
      var on = s[key] === label;
      return btn('pick', esc(label), chipStyle(on), ' data-key="' + key + '" data-value="' + esc(label) + '" aria-pressed="' + on + '"');
    }).join('');
  }
  function step4() {
    return '<div style="display:flex;flex-direction:column;gap:24px">' +
      header('STEP 4 · VIAGGIO E ALLOGGIO', 'Come arriverete ad Alghero?', 'Ci aiuta a organizzare gli spostamenti. Nella pagina <a href="alghero.html" style="text-decoration:underline">Scopri Alghero</a> trovate i nostri consigli su trasporti e alloggi.') +
      '<div style="display:flex;flex-direction:column;gap:10px"><span style="font-size:13px;letter-spacing:.2em">MEZZO DI TRASPORTO</span><div style="display:flex;flex-wrap:wrap;gap:10px">' + chips(TRAVEL, 'travel') + '</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:10px"><span style="font-size:13px;letter-spacing:.2em">ALLOGGIO</span><div style="display:flex;flex-wrap:wrap;gap:10px">' + chips(STAY, 'stay') + '</div></div>' +
      errorBox() + nav('submit', 'CONFERMA CHECK-IN', BTN_NEXT.replace('background:#6A1B2E;color:#C5A059', 'background:#C5A059;color:#6A1B2E')) + '</div>';
  }

  function step5() {
    var list = attending();
    var has = list.length > 0;
    var names = list.map(function (g) { return g.name.toUpperCase(); }).join(' / ');
    var h = '<div style="display:flex;flex-direction:column;gap:24px">' +
      header('STEP 5 · IMBARCO', has ? 'Check-in completato: buon viaggio!' : 'Grazie per averci avvisato',
        has ? 'Ecco la vostra carta d\'imbarco. Non vediamo l\'ora di festeggiare con voi.' : 'Ci dispiace non potervi avere a bordo. Potete cambiare risposta fino alla data limite.');
    if (has) {
      h += '<div style="position:relative;display:flex;background:#6A1B2E;color:#F4EEDF;border-radius:14px">' +
        '<div style="flex:1 1 auto;min-width:0;box-sizing:border-box;padding:24px 28px;display:flex;flex-direction:column;gap:16px">' +
        '<div style="display:flex;justify-content:space-between;gap:12px;font-size:12px;letter-spacing:.2em;color:#C5A059"><span>CARTA D\'IMBARCO</span><span>NV 2409</span></div>' +
        '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:28px;letter-spacing:.08em;line-height:1;color:#C5A059"><span>INSIEME</span>' +
        '<svg width="40" height="20" viewBox="0 0 48 24" fill="none" stroke="#C5A059" stroke-width="2" aria-hidden="true"><path d="M2 12 H44 M34 4 L44 12 L34 20"/></svg><span>AHO</span></div>' +
        '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 20px;font-size:13px;letter-spacing:.12em">' +
        '<div style="grid-column:span 2"><div style="color:#C5A059">PASSEGGERI</div><div style="font-size:17px">' + esc(names) + '</div></div>' +
        '<div><div style="color:#C5A059">PRENOTAZIONE</div><div style="font-size:17px">' + esc(s.invite) + '</div></div>' +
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
    return h + '<p style="margin:0;font-size:14px;color:#2B1017">Puoi modificare le risposte fino al 25 maggio 2027. Il tavolo ti verrà comunicato più avanti.</p>' +
      '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px">' + btn('edit', 'MODIFICA RISPOSTE', BTN_BACK) +
      '<a href="index.html" style="background:#6A1B2E;color:#C5A059;padding:12px 28px;min-height:48px;box-sizing:border-box;display:inline-flex;align-items:center;border-radius:4px;font-size:15px;letter-spacing:.2em">TORNA ALLA HOME</a></div></div>';
  }

  function render() {
    document.getElementById('progress').innerHTML = STEP_NAMES.map(function (n, i) {
      var cur = i + 1 === s.step, done = i + 1 < s.step;
      var st = 'box-sizing:border-box;min-height:36px;padding:6px 14px;border-radius:999px;font-size:12px;letter-spacing:.18em;display:inline-flex;align-items:center;border:1px solid #C5A059;' +
        (cur ? 'background:#C5A059;color:#6A1B2E;' : done ? 'background:#561523;color:#C5A059;' : 'background:transparent;color:#C5A059;');
      return '<li style="' + st + '"' + (cur ? ' aria-current="step"' : '') + '>' + (i + 1) + ' · ' + n + '</li>';
    }).join('');
    document.getElementById('step').innerHTML = [step1, step2, step3, step4, step5][s.step - 1]();
  }
  function go(step) { s.step = step; s.error = ''; render(); window.scrollTo(0, 0); }

  // ---- ricerca e salvataggio (da collegare al backend) ----
  function search() {
    var c = s.code.trim().toUpperCase().replace(/\s+/g, '');
    var found = INVITES[c];
    if (found && found.surname.toLowerCase() === s.surname.trim().toLowerCase()) {
      Object.assign(s, { invite: c, attend: {}, diet: {}, plusOn: false, plusChosen: false, plusName: '' });
      go(2);
    } else {
      s.error = 'Codice o cognome non corretti. Controlla la partecipazione.';
      render();
    }
  }
  function submit() {
    var payload = {
      codice: s.invite,
      ospiti: allGuests().map(function (g) {
        var yes = isAttending(g.id);
        return { id: g.id, nome: g.name, partecipa: yes, menu: yes ? dietOf(g) : [] };
      }),
      note_cucina: s.notes,
      mezzo: s.travel,
      alloggio: s.stay,
      data_risposta: new Date().toISOString()
    };
    // TODO: inviare "payload" al backend, es.:
    // fetch('https://[WEBHOOK-N8N]/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    console.log('RSVP da salvare:', payload);
    go(5);
  }

  // ---- eventi ----
  document.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-field');
    if (f) s[f] = e.target.value;
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'searchForm') { e.preventDefault(); search(); }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-action]');
    if (!b) return;
    var a = b.getAttribute('data-action'), id = b.getAttribute('data-id'), v = b.getAttribute('data-value');
    switch (a) {
      case 'useFamily': s.code = 'NV-7K4Q'; s.surname = 'Rossi'; s.error = ''; break;
      case 'usePlusOne': s.code = 'NV-9M2X'; s.surname = 'Bianchi'; s.error = ''; break;
      case 'attendYes': s.attend[id] = true; break;
      case 'attendNo': s.attend[id] = false; break;
      case 'plusYes': s.plusOn = true; s.plusChosen = true; s.error = ''; break;
      case 'plusNo': s.plusOn = false; s.plusChosen = true; s.plusName = ''; s.error = ''; break;
      case 'diet':
        var g = allGuests().filter(function (x) { return x.id === id; })[0];
        var cur = dietOf(g);
        s.diet[id] = cur.indexOf(v) >= 0 ? cur.filter(function (x) { return x !== v; }) : cur.concat([v]);
        break;
      case 'pick': s[b.getAttribute('data-key')] = s[b.getAttribute('data-key')] === v ? '' : v; break;
      case 'nextFromGuests':
        if (hasFreeSlot() && s.plusOn && s.plusName.trim() === '') { s.error = 'Inserisci nome e cognome dell\'accompagnatore.'; break; }
        return go(3);
      case 'next': return go(Math.min(5, s.step + 1));
      case 'back': return go(Math.max(1, s.step - 1));
      case 'edit': return go(2);
      case 'submit': return submit();
    }
    render();
  });

  // Codice precompilato dal QR: checkin.html?codice=NV-7K4Q
  var qs = new URLSearchParams(location.search).get('codice');
  if (qs) s.code = qs.toUpperCase();
  render();
})();
