(function () {
  'use strict';
  var cfg = window.ASAH_CONFIG || {};
  var URL_RE = /^https:\/\/script\.google\.com\/(?:a\/macros\/[A-Za-z0-9.-]+|macros)\/s\/[A-Za-z0-9_-]+\/exec$/;
  var ORIGIN_RE = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent\.com|script\.google\.com)$/;
  var TIMEOUT = cfg.timeoutMs > 0 ? cfg.timeoutMs : 20000;
  var el = function (id) { return document.getElementById(id); };
  var frame = el('frame');
  var gate = el('gate');
  var gateTitle = el('gateTitle');
  var gateText = el('gateText');
  var actions = el('gateActions');
  var retryBtn = el('retryBtn');
  var directLink = el('directLink');
  var showBtn = el('showBtn');
  var timer = 0;
  var ready = false;

  /** Shows the gate with a message and the requested buttons ('retry', 'direct', 'show'). */
  function show(title, text, buttons) {
    gateTitle.textContent = title;
    gateText.textContent = text;
    retryBtn.hidden = buttons.indexOf('retry') < 0;
    directLink.hidden = buttons.indexOf('direct') < 0 || !directLink.getAttribute('href');
    showBtn.hidden = buttons.indexOf('show') < 0;
    actions.hidden = retryBtn.hidden && directLink.hidden && showBtn.hidden;
    gate.hidden = false;
  }

  /** Validates the configured address and loads the application in the frame. */
  function start() {
    window.clearTimeout(timer);
    ready = false;
    var u = cfg.appUrl;
    if (!u || !URL_RE.test(u)) {
      show('Alamat aplikasi belum diatur', 'Pengelola perlu mengisi alamat aplikasi (appUrl) pada berkas config.js di repositori GitHub, lalu memuat ulang halaman ini.', []);
      return;
    }
    directLink.setAttribute('href', u);
    if (navigator.onLine === false) {
      show('Sedang offline', 'Sambungkan perangkat ke internet, lalu coba lagi.', ['retry']);
      return;
    }
    show('Memuat aplikasi', 'Mohon tunggu sebentar.', []);
    frame.src = u;
    timer = window.setTimeout(function () {
      if (!ready) {
        show('Aplikasi belum tampil', 'Koneksi mungkin lambat, atau pengelola belum mengaktifkan penyematan (ALLOW_EMBED dan EMBED_ORIGINS). Coba lagi, atau buka aplikasi langsung.', ['retry', 'direct', 'show']);
      }
    }, TIMEOUT);
  }

  window.addEventListener('message', function (e) {
    if (!e.data || e.data.asah !== 'ready' || !ORIGIN_RE.test(e.origin)) return;
    ready = true;
    window.clearTimeout(timer);
    gate.hidden = true;
  });
  window.addEventListener('online', function () {
    if (!ready && gateTitle.textContent === 'Sedang offline') start();
  });
  retryBtn.addEventListener('click', start);
  showBtn.addEventListener('click', function () { gate.hidden = true; });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* the shell still works without it */ });
    });
  }
  start();
})();
