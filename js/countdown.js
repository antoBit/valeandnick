// Giorni mancanti al matrimonio (24/09/2027)
(function () {
  var el = document.getElementById('days');
  if (!el) return;
  var target = new Date('2027-09-24T00:00:00');
  el.textContent = String(Math.max(0, Math.ceil((target - new Date()) / 86400000)));
})();
