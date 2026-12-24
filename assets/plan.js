// Mapa jugable: mueve las cinco unidades e intenta superar el plan óptimo.
// Los datos (qué cruces alcanza cada sitio candidato en 4 minutos) se descargan solo al usarlo.
(function () {
  document.querySelectorAll('[data-plan]').forEach(function (fig) {
    var T = JSON.parse(fig.dataset.txt), idioma = document.documentElement.lang;
    var lienzo = fig.querySelector('.lienzo'), img = lienzo.querySelector('img'), lectura = fig.querySelector('.lectura');
    var boton = fig.querySelector('.probar'), franjas = fig.querySelector('.franjas'), pie = fig.querySelector('.pie'), nota = pie.textContent;
    var quieto = matchMedia('(prefers-reduced-motion:reduce)');
    var datos = {}, franja = '10-16', D = null, plan = JSON.parse(fig.dataset.u), mejor = 0, jugando = false, cuadro = 0;
    var canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    canvas.hidden = true; canvas.setAttribute('aria-hidden', 'true');
    img.after(canvas);

    var unidades = plan.map(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'uni';
      b.setAttribute('aria-label', T.unidad.replace('{i}', i + 1));
      lienzo.append(b);
      return b;
    });
    plan = plan.map(function (p, i) { situar(i, p[1], p[2]); return p[0]; });

    function situar(i, x, y) {
      unidades[i].style.left = x / 10 + '%';
      unidades[i].style.top = y / Number(img.getAttribute('height')) * 100 + '%';
    }
    function por(n) { return n.toLocaleString(idioma, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + (idioma === 'es' ? '\u00a0%' : '%'); }
    function decir(t) { if (lectura.textContent !== t) lectura.textContent = t; }

    function cargar(f) {
      return datos[f] || (datos[f] = fetch(fig.dataset.plan + f + '.json').then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      }).then(function (j) {
        var n = j.x.length, a = 0, b = 0, t = atob(j.r), r = new Uint8Array(t.length), i;
        for (i = 0; i < t.length; i++) r[i] = t.charCodeAt(i);
        for (i = 0; i < n; i++) { j.x[i] = a += j.x[i]; j.y[i] = b += j.y[i]; }
        j.n = n; j.r = r; j.fila = (n + 7) >> 3;
        j.total = j.w.reduce(function (s, w) { return s + w; }, 0);
        return j;
      }).catch(function (e) { delete datos[f]; throw e; }));
    }
    function llega(s, i) { return D.r[s * D.fila + (i >> 3)] >> (i & 7) & 1; }

    function cubierto(p) {
      var s = 0;
      for (var i = 0; i < D.n; i++) for (var k = 0; k < 5; k++) if (llega(p[k], i)) { s += D.w[i]; break; }
      return s / D.total * 100;
    }

    // radio: hasta dónde ha crecido el alcance de cada unidad, en unidades del mapa
    function pintar(radio) {
      var ancho = lienzo.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2), k = ancho / D.v[0];
      canvas.width = Math.round(ancho * dpr); canvas.height = Math.round(ancho * D.v[1] / D.v[0] * dpr);
      c.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
      var lin = new Path2D(), si = new Path2D(), no = new Path2D(), sit = new Path2D(), i, j;
      for (i = 0; i < D.n; i++) {
        var x = D.x[i], y = D.y[i], u = -1, cerca = Infinity;
        if (x < 0 || y < 0 || x > D.v[0] || y > D.v[1]) continue;
        for (j = 0; j < 5; j++) if (llega(plan[j], i)) {
          var d = Math.hypot(D.s[plan[j] * 2] - x, D.s[plan[j] * 2 + 1] - y);
          if (d < cerca && d <= radio) { cerca = d; u = j; }
        }
        (u < 0 ? no : si).rect(x - 2.5, y - 2.5, 5, 5);
        if (u >= 0) { lin.moveTo(x, y); lin.lineTo(D.s[plan[u] * 2], D.s[plan[u] * 2 + 1]); }
      }
      c.lineWidth = Math.max(1, .55 / k); c.strokeStyle = 'rgba(242,194,48,.15)'; c.stroke(lin);
      c.fillStyle = '#7d807f'; c.fill(no);
      c.fillStyle = '#eceae4'; c.fill(si);
      if (jugando) {
        for (i = 0; i < D.s.length; i += 2) if (plan.indexOf(i / 2) < 0) { sit.moveTo(D.s[i] + 6, D.s[i + 1]); sit.arc(D.s[i], D.s[i + 1], 6, 0, 7); }
        c.lineWidth = 2; c.strokeStyle = 'rgba(242,194,48,.75)'; c.stroke(sit);
      }
      canvas.hidden = false; img.classList.add('oculta');
    }

    function crecer() {
      cancelAnimationFrame(cuadro);
      if (quieto.matches) return pintar(Infinity);
      var t0 = performance.now();
      (function paso(t) {
        var a = Math.min(1, Math.max(0, t - t0) / 750), r = (1 - Math.pow(1 - a, 4)) * 620;
        pintar(a < 1 ? r : Infinity);
        if (a < 1) cuadro = requestAnimationFrame(paso);
      })(t0);
    }

    function mostrar(animar) {
      plan.forEach(function (s, i) { situar(i, D.s[s * 2], D.s[s * 2 + 1]); });
      var p = cubierto(plan), max = por(D.c);
      if (animar) crecer(); else { cancelAnimationFrame(cuadro); pintar(Infinity); }
      if (!jugando) decir(T.optimo.replace('{c}', max));
      else if (p > D.c - .06) decir(T.igual.replace('{c}', max));
      else { mejor = Math.max(mejor, p); decir(T.tuyo.replace('{p}', por(p)).replace('{m}', por(mejor)).replace('{c}', max)); }
      boton.textContent = jugando ? T.volver : T.probar;
      pie.textContent = jugando ? T.ayuda : nota;
    }

    function con(hacer) {
      if (D) return hacer();
      var lento = setTimeout(function () { decir(T.carga); }, 250), f = franja;
      cargar(f).then(function (j) { clearTimeout(lento); if (f === franja) { D = j; hacer(); } },
        function () { clearTimeout(lento); decir(T.falla); });
    }

    function empezar() { if (!jugando) { jugando = true; mejor = 0; } }

    function mover(i, s) {
      if (s < 0 || plan.indexOf(s) >= 0) return;
      empezar(); plan[i] = s; mostrar(false);
    }

    unidades.forEach(function (b, i) {
      var toma = null;
      function hacia(e) {
        var r = lienzo.getBoundingClientRect(), x = (e.clientX - r.left - toma.x) / r.width * D.v[0], y = (e.clientY - r.top - toma.y) / r.height * D.v[1];
        var s = -1, m = Infinity;
        for (var k = 0; k < D.s.length / 2; k++) {
          var X = D.s[k * 2], Y = D.s[k * 2 + 1], d = Math.hypot(X - x, Y - y);
          if (d < m && X > 0 && Y > 0 && X < D.v[0] && Y < D.v[1] && (plan[i] === k || plan.indexOf(k) < 0)) { m = d; s = k; }
        }
        if (s !== plan[i]) mover(i, s);
      }
      b.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        var r = b.getBoundingClientRect();
        toma = { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
        b.setPointerCapture(e.pointerId); b.classList.add('toma'); lienzo.classList.add('mueve');
        con(function () { if (toma) { empezar(); mostrar(false); } });
      });
      b.addEventListener('pointermove', function (e) { if (toma && D) hacia(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) {
        b.addEventListener(n, function () { toma = null; b.classList.remove('toma'); lienzo.classList.remove('mueve'); });
      });
      b.addEventListener('keydown', function (e) {
        var v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!v) return;
        e.preventDefault();
        con(function () {
          var x = D.s[plan[i] * 2], y = D.s[plan[i] * 2 + 1], s = -1, m = Infinity;
          for (var k = 0; k < D.s.length / 2; k++) {
            var dx = D.s[k * 2] - x, dy = D.s[k * 2 + 1] - y, d = Math.hypot(dx, dy), a = (dx * v[0] + dy * v[1]) / d;
            if (d && a > .6 && d / a < m && plan.indexOf(k) < 0 && x + dx > 0 && y + dy > 0 && x + dx < D.v[0] && y + dy < D.v[1]) { m = d / a; s = k; }
          }
          mover(i, s);
        });
      });
    });

    boton.addEventListener('click', function () {
      con(function () {
        jugando = !jugando; mejor = 0;
        plan = (jugando ? D.i : D.o).slice();
        mostrar(true);
      });
    });
    boton.hidden = false;
    fig.addEventListener('pointerenter', function () { cargar(franja).catch(function () {}); }, { once: true });

    if (franjas) {
      franjas.hidden = false;
      franjas.addEventListener('change', function (e) {
        franja = e.target.value; D = null;
        con(function () { jugando = false; plan = D.o.slice(); mostrar(true); });
      });
    }
    new ResizeObserver(function () { if (D && !canvas.hidden) { cancelAnimationFrame(cuadro); pintar(Infinity); } }).observe(lienzo);
  });
})();
