// Los enlaces mailto: no hacen nada si el equipo no tiene un programa de correo.
// Al hacer clic se copia la dirección y se ofrecen Gmail, Outlook y el programa de correo.
(function () {
  var es = document.documentElement.lang === 'es';
  var t = es
    ? { ok: 'Dirección copiada: ', no: 'Mi dirección: ', con: 'Escribir con', app: 'Mi programa de correo' }
    : { ok: 'Address copied: ', no: 'My address: ', con: 'Write with', app: 'My mail app' };
  var escritorio = matchMedia('(hover: hover) and (pointer: fine)');
  function enlace(url, texto, fuera) {
    var a = document.createElement('a');
    a.href = url; a.textContent = texto;
    if (fuera) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function mostrar(caja, href, dir, asunto, copiada) {
    var to = encodeURIComponent(dir), su = encodeURIComponent(asunto);
    var linea = document.createElement('span'), ops = document.createElement('span'), con = document.createElement('span');
    linea.textContent = (copiada ? t.ok : t.no) + dir;
    con.textContent = t.con;
    ops.className = 'ops';
    ops.append(con,
      enlace('https://mail.google.com/mail/?view=cm&fs=1&to=' + to + '&su=' + su, 'Gmail', true),
      enlace('https://outlook.office.com/mail/deeplink/compose?to=' + to + '&subject=' + su, 'Outlook', true),
      enlace(href, t.app));
    caja.replaceChildren(linea, ops);
    caja.hidden = false;
  }
  document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (escritorio.matches) e.preventDefault(); // en el celular el sistema sí ofrece aplicaciones
      var u = new URL(a.href), dir = u.pathname, asunto = u.searchParams.get('subject') || '';
      var caja = a.closest('.hero, .contact').querySelector('.correo');
      var listo = function (ok) { mostrar(caja, a.href, dir, asunto, ok); };
      if (navigator.clipboard) navigator.clipboard.writeText(dir).then(function () { listo(true); }, function () { listo(false); });
      else listo(false);
    });
  });
})();
