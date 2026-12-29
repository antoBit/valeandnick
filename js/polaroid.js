// Scopri Alghero: mazzo di polaroid da sfogliare con frecce, tocco, trascinamento o tastiera.
// Per aggiungere una foto basta copiare un blocco <figure> in alghero.html.
(function () {
  var box = document.querySelector('.polaroid');
  if (!box) return;
  var pila = box.querySelector('.pila');
  var foto = Array.prototype.slice.call(pila.querySelectorAll('figure'));
  var conta = box.querySelector('.pol-nav span');
  var giri = [-2, 3, -5, 5, -3, 2]; // inclinazione di ogni foto, in gradi
  var n = foto.length, ora = 0, occupato = false;

  function disponi() {
    foto.forEach(function (f, i) {
      var p = (i - ora + n) % n; // 0 = in cima
      f.style.zIndex = n - p;
      f.style.transform = 'rotate(' + giri[i % giri.length] + 'deg)';
      f.style.opacity = 1;
      f.setAttribute('aria-hidden', p ? 'true' : 'false');
    });
    conta.textContent = (ora + 1) + ' / ' + n;
  }
  function fuori(f, verso) {
    f.style.transform = 'translateX(' + 70 * verso + '%) rotate(' + 14 * verso + 'deg)';
    f.style.opacity = 0;
  }
  function vai(dir, verso) {
    if (occupato) return;
    occupato = true;
    var prima = foto[ora];
    ora = (ora + dir + n) % n;
    if (dir > 0) { // la foto in cima esce e torna in fondo al mazzo
      fuori(prima, verso || -1);
      setTimeout(function () { disponi(); occupato = false; }, 300);
    } else { // l'ultima del mazzo rientra in cima
      var f = foto[ora];
      f.style.transition = 'none';
      f.style.zIndex = n + 1;
      fuori(f, verso || -1);
      f.offsetWidth; // applica la posizione di partenza prima di animare
      f.style.transition = '';
      disponi();
      setTimeout(function () { occupato = false; }, 300);
    }
  }

  box.querySelector('.pol-nav').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) vai(Number(b.dataset.dir));
  });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') vai(1);
    if (e.key === 'ArrowLeft') vai(-1);
  });
  var x0 = null;
  pila.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
  pila.addEventListener('pointercancel', function () { x0 = null; });
  window.addEventListener('pointerup', function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0;
    x0 = null;
    if (dx > 40) vai(-1, 1);
    else if (dx < -40 || Math.abs(dx) < 8) vai(1);
  });
  disponi();
})();
