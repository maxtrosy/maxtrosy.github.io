// Estado de Nido en vivo: lee el archivo público que el servidor renueva cada minuto.
// Si no se puede leer, la página conserva el mapa y el texto que ya tenía.
(function () {
  var fig = document.querySelector('[data-vivo]');
  if (!fig || !window.IntersectionObserver) return;
  var T = JSON.parse(fig.dataset.txt), idioma = document.documentElement.lang, NS = 'http://www.w3.org/2000/svg';
  var img = fig.querySelector('img'), estado = fig.querySelector('.estado'), claves = fig.querySelector('.key');
  var W = Number(img.getAttribute('width')), H = Number(img.getAttribute('height')), X0 = -8760, Y0 = -1456;
  var svg = document.createElementNS(NS, 'svg'), visible = false, reloj = 0, antes = {};
  svg.setAttribute('viewBox', [X0, Y0, W, H].join(' '));
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T.alt);
  function xy(o) { return [Math.round(o.longitude * 100), Math.round(-100 * Math.log(Math.tan(Math.PI / 4 + o.latitude * Math.PI / 360)) * 180 / Math.PI)]; }
  function poner(tag, a) {
    var n = document.createElementNS(NS, tag);
    for (var k in a) n.setAttribute(k, a[k]);
    return svg.appendChild(n);
  }
  function hace(s) { return s < 90 ? Math.max(1, Math.round(s)) + '\u00a0s' : Math.round(s / 60) + '\u00a0min'; }
  function pintar(d) {
    var edad = Date.now() / 1000 - d.generated, vivo = edad < 300, ahora = {};
    var fresca = function (s) { return s.last_data !== null && d.generated - s.last_data < 300; };
    svg.replaceChildren();
    d.stations.forEach(function (s) {
      var p = xy(s), on = vivo && fresca(s);
      if (on && antes[s.id] !== s.last_data) poner('circle', { cx: p[0], cy: p[1], r: 20, 'class': 'onda' }).style.animationDelay = Math.min(s.delay_s || 0, 30) * .1 + 's';
      poner('path', { d: 'M' + p[0] + ' ' + (p[1] - 21) + 'l19 34h-38z', 'class': on ? 'est on' : 'est' });
      ahora[s.id] = s.last_data;
    });
    antes = ahora;
    d.events.slice().reverse().forEach(function (e) {
      if (d.generated - e.time > 7 * 86400) return;
      var p = xy(e);
      poner('circle', { cx: p[0], cy: p[1], r: 26, 'class': e.status === 'confirmed' ? 'sismo' : 'sismo dudoso' });
    });
    var t = vivo ? T.on.replace('{n}', d.stations.filter(fresca).length).replace('{m}', d.stations.length).replace('{s}', hace(edad))
      : T.off.replace('{d}', new Intl.DateTimeFormat(idioma === 'es' ? 'es-CO' : 'en-US', { timeZone: 'America/Bogota', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(d.generated * 1000));
    if (estado.textContent !== t) estado.textContent = t;
    fig.classList.toggle('activo', vivo);
    if (!svg.isConnected) { img.after(svg); claves.hidden = false; }
  }
  function leer() {
    clearTimeout(reloj);
    if (!visible || document.hidden) return;
    fetch(fig.dataset.vivo, { cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(pintar).catch(function () {})
      .finally(function () { reloj = setTimeout(leer, 60000); });
  }
  new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; leer(); }, { rootMargin: '300px' }).observe(fig);
  document.addEventListener('visibilitychange', leer);
})();
