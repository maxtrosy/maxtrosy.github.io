// Lectura mes a mes de la gráfica de precios. Sin este archivo la página se lee completa igual.
(function () {
  var plot = document.querySelector('[data-serie]');
  if (!plot) return;
  var serie = JSON.parse(document.getElementById('serie').textContent);
  var out = document.getElementById('lectura'), cur = plot.querySelector('.cur');
  var lang = document.documentElement.lang, i = Number(plot.dataset.pico), top = Number(plot.dataset.tope);
  var mes = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  function pintar(k) {
    i = Math.max(0, Math.min(serie.length - 1, k));
    var d = serie[i], t = mes.format(new Date(d[0] + '-01T00:00:00Z')) + ': ' +
      Math.round(d[1]).toLocaleString(lang, { useGrouping: 'always' }) + ' COP/kWh, ' + plot.dataset[d[2]];
    cur.hidden = false;
    cur.style.left = i / (serie.length - 1) * 100 + '%';
    cur.style.setProperty('--py', 100 - d[1] / top * 100 + '%');
    out.textContent = t.charAt(0).toUpperCase() + t.slice(1);
    plot.setAttribute('aria-valuenow', i);
    plot.setAttribute('aria-valuetext', t);
  }
  plot.setAttribute('role', 'slider');
  plot.setAttribute('tabindex', '0');
  plot.setAttribute('aria-valuemin', 0);
  plot.setAttribute('aria-valuemax', serie.length - 1);
  pintar(i);
  function mover(e) {
    var r = plot.getBoundingClientRect();
    pintar(Math.round((e.clientX - r.left) / r.width * (serie.length - 1)));
  }
  plot.addEventListener('pointermove', mover);
  plot.addEventListener('pointerdown', mover);
  plot.addEventListener('keydown', function (e) {
    var paso = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -12, PageUp: 12, Home: -999, End: 999 }[e.key];
    if (paso) { e.preventDefault(); pintar(i + paso); }
  });
})();
