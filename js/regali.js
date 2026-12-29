// Servizi extra (regali): apre il riquadro con IBAN e causale suggerita.
// Il sito non raccoglie pagamenti.
(function () {
  var dlg = document.getElementById('bonifico');
  var title = document.getElementById('bon-title');
  var causale = document.getElementById('causale');
  var status = document.getElementById('copiato');

  document.querySelectorAll('button.add').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var name = btn.getAttribute('data-title');
      title.textContent = name;
      causale.textContent = 'Regalo nozze N&V – [vostro nome]';
      status.textContent = '';
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    });
  });

  // Copia: prima l'API moderna (HTTPS), poi il metodo classico, infine la selezione del testo
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    (dlg.open ? dlg : document.body).appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.parentNode.removeChild(ta);
    return ok;
  }
  function selectText(el) {
    var r = document.createRange(); r.selectNodeContents(el);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  }

  document.querySelectorAll('button.copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var el = document.getElementById(btn.getAttribute('data-target'));
      var text = el.textContent;
      if (el.id === 'iban') text = text.replace(/\s+/g, '');
      var done = function () { status.textContent = 'COPIATO NEGLI APPUNTI'; };
      var fail = function () {
        if (fallbackCopy(text)) return done();
        selectText(el);
        status.textContent = 'Testo selezionato: copiatelo con Cmd/Ctrl + C';
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fail);
      } else {
        fail();
      }
    });
  });
})();
