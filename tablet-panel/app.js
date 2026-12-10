// Panel de casa. ES5 a propósito: debe funcionar en el navegador de Android 4.4.
(function () {
  'use strict';

  var cfg = window.PANEL_CONFIG;
  var DEMO_COLORS = ['#3b2a4f', '#17435a', '#5a2f2f', '#2d4a35', '#52411f'];
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  var els = {
    tiles: document.getElementById('tiles'),
    status: document.getElementById('status'),
    clock: document.getElementById('clock'),
    date: document.getElementById('date'),
    fclock: document.getElementById('fclock'),
    frame: document.getElementById('frame'),
    start: document.getElementById('start'),
    slides: [document.getElementById('slideA'), document.getElementById('slideB')]
  };

  // ---------- Utilidades ----------
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function request(method, url, headers, body, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    xhr.timeout = 8000;
    for (var h in headers) { if (headers.hasOwnProperty(h)) { xhr.setRequestHeader(h, headers[h]); } }
    xhr.onload = function () { cb(xhr.status >= 200 && xhr.status < 300 ? null : new Error('HTTP ' + xhr.status), xhr.responseText); };
    xhr.onerror = xhr.ontimeout = function () { cb(new Error('Sin conexión'), null); };
    xhr.send(body || null);
  }

  function showStatus(msg, isErr) {
    els.status.textContent = msg || '';
    els.status.className = 'status' + (isErr ? ' err' : '');
  }

  // ---------- Reloj ----------
  function tickClock() {
    var d = new Date();
    var t = pad(d.getHours()) + ':' + pad(d.getMinutes());
    els.clock.textContent = t;
    els.fclock.textContent = t;
    els.date.textContent = DAYS[d.getDay()] + ', ' + d.getDate() + ' de ' + MONTHS[d.getMonth()];
  }

  // ---------- Batería ----------
  // La APK expone TabletApp.getBattery() -> "87|1" (nivel|cargando). El WebView de Android 4.4 no trae la API estándar.
  // Hay un indicador en el panel y otro sobre las fotos; se actualizan juntos.
  var batteries = document.querySelectorAll('.battery');

  function showBattery(level, charging) {
    var extra = '';
    var text = '';
    if (!isNaN(level)) {
      extra = ' show' + (charging ? ' chg' : '') + (level <= 20 && !charging ? ' low' : '');
      text = level + '%' + (charging ? ' · cargando' : '');
    }
    for (var i = 0; i < batteries.length; i++) {
      var b = batteries[i];
      b.className = b.className.replace(/\s*\b(show|chg|low)\b/g, '') + extra;
      if (text) {
        b.querySelector('.batt i').style.width = Math.max(4, Math.min(100, level)) + '%';
        b.querySelector('.batt-text').textContent = text;
      }
    }
  }

  function readBattery() {
    try {
      if (window.TabletApp && window.TabletApp.getBattery) {
        var p = String(window.TabletApp.getBattery()).split('|');
        showBattery(parseInt(p[0], 10), p[1] === '1');
      } else if (navigator.getBattery) {
        navigator.getBattery().then(function (b) { showBattery(Math.round(b.level * 100), b.charging); });
      }
    } catch (e) { showBattery(NaN, false); }
  }

  // ---------- Dispositivos ----------
  var devices = cfg.devices.map(function (d) {
    return { cfg: d, on: false, busy: false, el: null, stateEl: null };
  });

  function haHeaders() {
    return { 'Authorization': 'Bearer ' + cfg.homeAssistant.token, 'Content-Type': 'application/json' };
  }

  function haUrl(path) { return cfg.homeAssistant.url.replace(/\/$/, '') + path; }

  // Envía la orden real. cb(err). `wantOn` es el estado deseado.
  function send(dev, wantOn, cb) {
    var c = dev.cfg;
    if (c.type === 'demo') { setTimeout(function () { cb(null); }, 150); return; }
    if (c.type === 'ha') {
      if (!cfg.homeAssistant.url || !cfg.homeAssistant.token) { cb(new Error('Falta configurar Home Assistant')); return; }
      var service = wantOn ? 'turn_on' : 'turn_off';
      request('POST', haUrl('/api/services/homeassistant/' + service), haHeaders(), JSON.stringify({ entity_id: c.entity }), cb);
      return;
    }
    if (c.type === 'webhook') {
      var u = wantOn ? c.onUrl : c.offUrl;
      if (!u) { cb(new Error('Falta la URL de ' + (wantOn ? 'encendido' : 'apagado'))); return; }
      request('GET', u, {}, null, cb);
      return;
    }
    cb(new Error('Tipo de dispositivo desconocido'));
  }

  function render(dev) {
    dev.el.className = 'tile' + (dev.on ? ' on' : '') + (dev.busy ? ' busy' : '');
    dev.stateEl.textContent = dev.on ? 'Encendido' : 'Apagado';
  }

  function setDevice(dev, wantOn, quiet) {
    if (dev.busy) { return; }
    dev.busy = true; render(dev);
    send(dev, wantOn, function (err) {
      dev.busy = false;
      if (err) { showStatus(dev.cfg.name + ': ' + err.message, true); } else { dev.on = wantOn; if (!quiet) { showStatus(''); } }
      render(dev);
    });
  }

  function buildTiles() {
    devices.forEach(function (dev) {
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = '<span class="ico"></span><span class="name"></span><span class="state"></span>';
      b.childNodes[0].textContent = dev.cfg.icon || '•';
      b.childNodes[1].textContent = dev.cfg.name;
      dev.el = b; dev.stateEl = b.childNodes[2];
      b.onclick = function () { setDevice(dev, !dev.on); };
      els.tiles.appendChild(b);
      render(dev);
    });
    document.getElementById('photos').onclick = function () { showFrame(); };
    document.getElementById('alloff').onclick = function () {
      devices.forEach(function (dev) { if (dev.on) { setDevice(dev, false, true); } });
    };
  }

  // Lee el estado real de Home Assistant para que el panel no se desincronice
  // si alguien enciende una luz con Alexa o con el interruptor.
  function syncFromHA() {
    if (!cfg.homeAssistant.url || !cfg.homeAssistant.token) { return; }
    request('GET', haUrl('/api/states'), haHeaders(), null, function (err, text) {
      if (err) { showStatus('Home Assistant: ' + err.message, true); return; }
      var map = {};
      try { JSON.parse(text).forEach(function (s) { map[s.entity_id] = s.state; }); } catch (e) { return; }
      devices.forEach(function (dev) {
        if (dev.cfg.type === 'ha' && !dev.busy && map[dev.cfg.entity]) {
          dev.on = map[dev.cfg.entity] === 'on';
          render(dev);
        }
      });
    });
  }

  // ---------- Marco de fotos ----------
  var slideIdx = 0, front = 0, slideTimer = null;

  function slideBackground(i) {
    if (cfg.photos.length) { return 'url("' + cfg.photos[i % cfg.photos.length] + '")'; }
    var c = DEMO_COLORS[i % DEMO_COLORS.length];
    return '-webkit-linear-gradient(135deg,' + c + ',#14110f)';
  }

  function nextSlide() {
    var back = 1 - front;
    els.slides[back].style.background = slideBackground(slideIdx);
    els.slides[back].style.backgroundSize = 'cover';
    els.slides[back].style.backgroundPosition = 'center';
    els.slides[back].className = 'slide vis';
    els.slides[front].className = 'slide';
    front = back;
    slideIdx++;
  }

  function startSlides() {
    if (slideTimer) { return; }
    nextSlide();
    slideTimer = setInterval(nextSlide, cfg.slideSeconds * 1000);
  }

  function stopSlides() { clearInterval(slideTimer); slideTimer = null; }

  // ---------- Inactividad ----------
  var idleTimer = null;

  function showFrame() { els.frame.className = 'frame show'; startSlides(); }
  function hideFrame() { els.frame.className = 'frame'; stopSlides(); }

  function resetIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(showFrame, cfg.idleSeconds * 1000);
  }

  // Con las fotos visibles, el primer toque solo vuelve al panel (no pulsa un botón por accidente).
  function onTouch(e) {
    if (els.frame.className.indexOf('show') !== -1) {
      hideFrame();
      if (e && e.preventDefault) { e.preventDefault(); }
      if (e && e.stopPropagation) { e.stopPropagation(); }
    }
    resetIdle();
  }

  // ---------- Pantalla completa ----------
  function goFullscreen() {
    var el = document.documentElement;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (fn) { try { fn.call(el); } catch (e) { /* el navegador no lo permite */ } }
  }

  // Intenta fijar la orientación vertical (solo funciona en pantalla completa y según el navegador).
  function lockPortrait() {
    try {
      var o = window.screen.orientation;
      if (o && o.lock) {
        var p = o.lock('portrait');
        if (p && p.catch) { p.catch(function () { /* no soportado */ }); }
        return;
      }
      var l = screen.lockOrientation || screen.webkitLockOrientation || screen.mozLockOrientation || screen.msLockOrientation;
      if (l) { l.call(screen, 'portrait'); }
    } catch (e) { /* sin bloqueo: la tablet se queda con la orientación que tenga */ }
  }

  // ---------- Arranque ----------
  buildTiles();
  tickClock();
  setInterval(tickClock, 15000);
  syncFromHA();
  setInterval(syncFromHA, 10000);
  readBattery();
  setInterval(readBattery, 30000);

  document.getElementById('startBtn').onclick = function () {
    goFullscreen();
    lockPortrait();
    els.start.className = 'start hide';
    resetIdle();
  };

  // Dentro de la APK la página se carga desde file://: la app ya es pantalla completa, no hace falta el botón.
  if (window.location.protocol === 'file:') {
    els.start.className = 'start hide';
    resetIdle();
  }

  // Captura el toque antes de que llegue a los botones del panel.
  ['touchstart', 'mousedown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, onTouch, true);
  });
})();
