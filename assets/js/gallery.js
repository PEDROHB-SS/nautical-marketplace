/* Nautica — boat page photo gallery.
   Reads the <ul class="galeria-fotos"> list in the HTML and builds: main photo on the left
   (uncropped) + the next two on the right. One navigation moves all three together.
   No autoplay, no lightbox, no thumbnails.
   The caption comes from the alt text: whatever follows the dash (—).
   Mobile (≤600px): the main photo enters from the navigation side, follows the finger while
   dragging, each photo appears only once loaded, and once per session a slight nudge hints
   that the gallery can be swiped. None of this runs with reduced motion.
   Videos: an <li data-video="…mp4"> (with its cover <img>) is one more item in the same sequence.
   Its cover shows like a photo, marked with a play icon; the <video> is only created and the file
   only requested when the visitor presses play. Always muted, no native controls (so no volume
   button), inline on phones; changing item stops it and drops the download.
   Expanded view: clicking the main photo (or the corner button of a video) turns the main box itself
   into a full-screen viewer over a dark background. Same slides, same single <video>, same controls:
   nothing is copied or reloaded, so a video keeps its time and its play/pause state. Esc, the close
   button, arrows and swipes work as in the gallery; the page behind does not scroll. */
(function () {
  'use strict';

  var gal = document.querySelector('.gal');
  var lista = gal && gal.querySelector('.galeria-fotos');
  if (!lista) return;

  var nFoto = 0, nVideo = 0;
  var fotos = Array.prototype.map.call(lista.querySelectorAll('img'), function (img) {
    var li = img.closest ? img.closest('li') : img.parentNode;
    var video = (li && li.getAttribute('data-video')) || '';
    return { src: img.getAttribute('src'), alt: img.getAttribute('alt') || '', video: video, num: video ? ++nVideo : ++nFoto };
  });
  var N = fotos.length;
  if (!N) return;

  var mm = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; };
  var cel = mm('(max-width: 600px)'), calmo = mm('(prefers-reduced-motion: reduce)');
  var mexe = function () { return cel.matches && !calmo.matches; };

  var i = 0, vez = 0;
  var mod = function (k) { return ((k % N) + N) % N; };
  var texto = function (k) {
    var a = fotos[k].alt, p = a.split(/\s+[—–]\s+/);
    var t = p.length > 1 ? p.slice(1).join(' — ') : a;
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
  };
  var legenda = function (k) { var t = texto(k); return (fotos[k].video ? 'Vídeo ' : 'Foto ') + fotos[k].num + (t ? ' · ' + t : ''); };

  var seta = function (d) {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"></path></svg>';
  };

  /* ——— build ——— */
  var gm = document.createElement('div');
  gm.className = 'gm' + (N === 1 ? ' n1' : N === 2 ? ' n2' : '');
  var principal = document.createElement('div');
  principal.className = 'g-main';
  gm.appendChild(principal);

  // each position has two image layers that alternate (for the cross-fade)
  function camadas(caixa, cls, tag) {
    return [0, 1].map(function (n) {
      var el = document.createElement(tag);
      el.className = cls + (n === 0 ? ' on' : ' af');
      el.setAttribute('aria-hidden', 'true');
      var img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      el.appendChild(img);
      caixa.appendChild(el);
      return { el: el, img: img };
    });
  }

  var posicoes = [{ caixa: principal, c: camadas(principal, 'slide', 'div'), atual: 0, desloc: 0 }];

  // video items: one play/pause button over the main box and a thin progress line
  var temVideo = nVideo > 0, player = null, tocador = null, barra = null;
  if (temVideo) {
    tocador = document.createElement('button');
    tocador.className = 'g-play';
    tocador.type = 'button';
    tocador.hidden = true;
    tocador.innerHTML = '<span class="g-play-ic" aria-hidden="true">' +
      '<svg class="ic-play" width="26" height="26" viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"></path></svg>' +
      '<svg class="ic-pause" width="24" height="24" viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"></path></svg></span>';
    principal.appendChild(tocador);
    barra = document.createElement('span');
    barra.className = 'g-prog';
    barra.setAttribute('aria-hidden', 'true');
    principal.appendChild(barra);
  }
  // expanded view: an invisible button over the photo (the photo itself is what gets clicked) and a
  // small corner button: "expand" on video items, "close" while the view is open
  var zoom = document.createElement('button');
  zoom.className = 'g-zoom';
  zoom.type = 'button';
  principal.appendChild(zoom);
  var amp = document.createElement('button');
  amp.className = 'g-amp';
  amp.type = 'button';
  amp.innerHTML =
    '<svg class="ic-amp" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"></path></svg>' +
    '<svg class="ic-fechar" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>';
  principal.appendChild(amp);
  var aberta = false;
  var ctl = document.createElement('div');
  ctl.className = 'g-ctl';
  ctl.innerHTML =
    '<button class="garr l" type="button" aria-label="Foto anterior">' + seta('M15 5l-7 7 7 7') + '</button>' +
    '<span class="gcount" aria-live="polite"></span>' +
    '<button class="garr r" type="button" aria-label="Próxima foto">' + seta('M9 5l7 7-7 7') + '</button>';
  principal.appendChild(ctl);
  var contador = ctl.querySelector('.gcount');
  var setaAnt = ctl.querySelector('.l'), setaProx = ctl.querySelector('.r');

  // the smaller ones: +1 and +2 (no repeated photo when there are fewer than 3)
  for (var d = 1; d <= Math.min(2, N - 1); d++) {
    var b = document.createElement('button');
    b.className = 'g-sec';
    b.type = 'button';
    b.setAttribute('data-desloc', d);
    gm.appendChild(b);
    posicoes.push({ caixa: b, c: camadas(b, 'g-cell', 'span'), atual: 0, desloc: d });
  }

  var cap = document.createElement('p');
  cap.className = 'gcap meta';
  gal.insertBefore(gm, lista);
  gal.insertBefore(cap, lista);
  lista.hidden = true;

  // mobile (≤600px): the controls move off the main photo to their own row, below the
  // three photos and before the caption; above 600px (and in the expanded view) they stay on the photo
  function lugarDoControle() {
    if (cel.matches && !aberta) { if (ctl.parentNode !== gal) gal.insertBefore(ctl, cap); }
    else if (ctl.parentNode !== principal) principal.appendChild(ctl);
  }
  lugarDoControle();
  if (cel.addEventListener) cel.addEventListener('change', lugarDoControle);
  else if (cel.addListener) cel.addListener(lugarDoControle);

  /* ——— state ——— */
  // hidden from view, read by screen readers (no visible change to the counter)
  function textoOculto(t) {
    var s = document.createElement('span');
    s.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
    s.textContent = t;
    return s;
  }
  function rotulos() {
    contador.textContent = (i + 1) + ' / ' + N;
    if (temVideo) {
      // the counter is a polite live region: on a video item it is announced as "16 / 17, vídeo"
      if (fotos[i].video) contador.appendChild(textoOculto(', vídeo'));
      // arrows name the item they lead to (galleries without videos keep their fixed labels)
      setaAnt.setAttribute('aria-label', fotos[mod(i - 1)].video ? 'Vídeo anterior' : 'Foto anterior');
      setaProx.setAttribute('aria-label', fotos[mod(i + 1)].video ? 'Próximo vídeo' : 'Próxima foto');
    }
    cap.textContent = legenda(i);
    zoom.hidden = aberta || !!fotos[i].video;
    zoom.setAttribute('aria-label', 'Ampliar foto ' + (i + 1) + ' de ' + N);
    amp.hidden = !aberta && !fotos[i].video;
    amp.setAttribute('aria-label', aberta ? 'Fechar visualização ampliada' : 'Ampliar vídeo ' + fotos[i].num);
    posicoes.forEach(function (p) {
      if (!p.desloc) return;
      var k = mod(i + p.desloc);
      var rot = fotos[k].video ? 'Ver vídeo ' + fotos[k].num + ' (item ' + (k + 1) + ' de ' + N + ')' : 'Ver foto ' + (k + 1) + ' de ' + N;
      p.caixa.setAttribute('aria-label', rot + (texto(k) ? ': ' + texto(k) : ''));
    });
  }
  function pronta(img) {
    if (img.complete && img.naturalWidth) return Promise.resolve();
    if (img.decode) return img.decode().catch(function () {});
    return new Promise(function (ok) { img.onload = img.onerror = ok; });
  }
  function preCarregar() {
    [i - 1, i + 3, i + 4].forEach(function (k) {
      if (N > 3) { var im = new Image(); im.src = fotos[mod(k)].src; }
    });
  }
  function pintar(camada, k) {
    camada.img.src = fotos[k].src;
    camada.el.classList.toggle('vid', !!fotos[k].video);
  }
  function marcarPrincipal(camada, k) {
    camada.img.alt = fotos[k].video ? 'Capa do vídeo: ' + fotos[k].alt : fotos[k].alt;
    camada.el.removeAttribute('aria-hidden');
  }

  // initial state
  posicoes.forEach(function (p, n) {
    var k = mod(i + p.desloc), c0 = p.c[0];
    pintar(c0, k);
    if (n === 0) { c0.img.fetchPriority = 'high'; marcarPrincipal(c0, k); }
    // mobile: the photo fades in once it is ready instead of painting progressively
    if (cel.matches && !(c0.img.complete && c0.img.naturalWidth)) {
      c0.el.classList.remove('on'); c0.el.classList.add('af');
      pronta(c0.img).then(function () {
        if (vez || p.atual !== 0) return;   // the user already navigated: keep that state
        c0.el.classList.remove('af'); c0.el.classList.add('on');
      });
    }
  });
  rotulos();
  // the next photos start loading after the page (or on the first touch on the gallery)
  var preIniciada = false;
  function preInicial() { if (!preIniciada) { preIniciada = true; preCarregar(); } }
  if (document.readyState === 'complete') preInicial(); else window.addEventListener('load', preInicial);

  // change: the three positions load the new photo in the hidden layer and swap together
  // dir: 1 = next, -1 = previous (on mobile, sets the side the main photo enters from)
  function ir(k, dir) {
    if (N < 2) return;
    dir = dir < 0 ? -1 : 1;
    i = mod(k);
    var minha = ++vez;
    // keyboard focus on a button that is about to hide (play; photo expand when the next item is a
    // video; video expand when the next is a photo): hand it to the arrow of the same direction, so
    // focus never falls back to the page and the arrows keep working
    var foco = document.activeElement;
    if ((tocador && foco === tocador) || (foco === zoom && fotos[i].video) || (foco === amp && !aberta && !fotos[i].video)) {
      (dir < 0 ? setaAnt : setaProx).focus();
    }
    pararVideo();
    if (tocador) tocador.hidden = true;
    rotulos();
    var mov = mexe(), p0 = posicoes[0];
    if (mov) {   // the new main photo waits, invisible, on the side it will enter from
      var prox = p0.c[1 - p0.atual].el;
      prox.style.transition = 'none';
      prox.setAttribute('data-de', dir > 0 ? 'd' : 'e');
      void prox.offsetWidth;
      prox.style.transition = '';
    }
    var esperas = posicoes.map(function (p) {
      var nova = p.c[1 - p.atual];
      pintar(nova, mod(i + p.desloc));
      return pronta(nova.img);
    });
    Promise.all(esperas).then(function () {
      if (minha !== vez) return;   // a later click wins
      posicoes.forEach(function (p, n) {
        var sai = p.c[p.atual], entra = p.c[1 - p.atual];
        entra.el.classList.remove('af'); entra.el.classList.add('on');
        sai.el.classList.remove('on'); sai.el.classList.add('af');
        sai.el.setAttribute('aria-hidden', 'true');
        if (n === 0) {
          sai.img.alt = ''; marcarPrincipal(entra, i);
          if (mov) sai.el.setAttribute('data-de', dir > 0 ? 'e' : 'd');   // the outgoing photo leaves to the other side
        }
        p.atual = 1 - p.atual;
      });
      mostrarTocador();
      preCarregar();
    });
  }

  /* ——— video ——— */
  function criarPlayer() {
    var v = document.createElement('video');
    v.className = 'g-video';
    v.muted = true; v.defaultMuted = true; v.volume = 0;
    v.setAttribute('muted', '');
    v.playsInline = true;
    v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.preload = 'none';
    v.setAttribute('disablepictureinpicture', ''); v.setAttribute('disableremoteplayback', '');
    v.setAttribute('aria-hidden', 'true');   // the play button is the accessible control
    v.addEventListener('volumechange', function () { if (!v.muted) v.muted = true; if (v.volume) v.volume = 0; });
    ['play', 'playing', 'pause', 'ended'].forEach(function (ev) { v.addEventListener(ev, estadoPlayer); });
    v.addEventListener('error', function () { principal.classList.remove('rodando'); estadoPlayer(); });   // keep the cover visible
    v.addEventListener('timeupdate', function () {
      if (v.duration) barra.style.transform = 'scaleX(' + Math.min(1, v.currentTime / v.duration) + ')';
    });
    principal.insertBefore(v, tocador);
    return v;
  }
  function estadoPlayer() {
    var tocando = !!player && !player.paused && !player.ended;
    principal.classList.toggle('tocando', tocando);
    tocador.setAttribute('aria-label', (tocando ? 'Pausar vídeo ' : 'Reproduzir vídeo ') + fotos[i].num + ' (sem som)');
  }
  function alternar() {
    var f = fotos[i];
    if (!f.video) return;
    if (!player) player = criarPlayer();
    if (player.getAttribute('data-item') !== String(i)) {   // first play of this item: only now the file is requested
      player.poster = f.src;
      player.src = f.video;
      player.setAttribute('data-item', i);
      barra.style.transform = 'scaleX(0)';
    }
    if (player.paused || player.ended) {
      principal.classList.add('rodando');
      var pr = player.play();
      if (pr && pr.catch) pr.catch(estadoPlayer);
    } else player.pause();
  }
  function pararVideo() {
    if (!player) return;
    player.pause();
    if (player.hasAttribute('src')) {   // drop the file: no playback or download in the background
      player.removeAttribute('src');
      player.removeAttribute('poster');
      player.removeAttribute('data-item');
      player.load();
    }
    principal.classList.remove('rodando', 'tocando');
    barra.style.transform = 'scaleX(0)';
  }
  function mostrarTocador() {
    if (!tocador) return;
    tocador.hidden = !fotos[i].video;
    estadoPlayer();
  }
  if (temVideo) {
    tocador.addEventListener('click', alternar);
    mostrarTocador();
    document.addEventListener('visibilitychange', function () { if (document.hidden && player) player.pause(); });
  }

  /* ——— controls ——— */
  ctl.querySelector('.l').addEventListener('click', function () { ir(i - 1, -1); });
  ctl.querySelector('.r').addEventListener('click', function () { ir(i + 1, 1); });
  posicoes.forEach(function (p) {
    if (p.desloc) p.caixa.addEventListener('click', function () { ir(i + p.desloc, 1); });
  });
  gal.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;   // Alt+← etc. stay with the browser (back/forward)
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(i + 1, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(i - 1, -1); }
  });

  /* ——— expanded view ——— */
  var inertes = [], gesto = 0;
  function abrir() {
    if (aberta) return;
    aberta = true;
    // the gallery's finished entrance animation would keep the fixed viewer inside the gallery box
    gal.classList.remove('up');
    gm.classList.add('aberta');   // a placeholder keeps the gallery's place on the page behind
    principal.classList.add('aberta');
    principal.setAttribute('role', 'dialog');
    principal.setAttribute('aria-modal', 'true');
    principal.setAttribute('aria-label', 'Visualização ampliada');
    document.documentElement.classList.add('g-aberta');   // the page behind does not scroll
    lugarDoControle();
    // everything else on the page leaves keyboard and screen reader reach while the view is open
    for (var el = principal; el.parentNode && el !== document.body; el = el.parentNode) {
      Array.prototype.forEach.call(el.parentNode.children, function (s) {
        if (s !== el && s.tagName !== 'SCRIPT' && !s.hasAttribute('inert')) { s.setAttribute('inert', ''); inertes.push(s); }
      });
    }
    rotulos();
    amp.focus({ preventScroll: true });
  }
  function fechar() {
    if (!aberta) return;
    aberta = false;
    inertes.forEach(function (s) { s.removeAttribute('inert'); });
    inertes = [];
    principal.classList.remove('aberta');
    gm.classList.remove('aberta');
    ['role', 'aria-modal', 'aria-label'].forEach(function (a) { principal.removeAttribute(a); });
    document.documentElement.classList.remove('g-aberta');
    lugarDoControle();
    rotulos();
    // focus returns to the gallery, on the expand button of the item now shown (the one that opened
    // the view, unless the visitor moved to an item of the other kind)
    (fotos[i].video ? amp : zoom).focus({ preventScroll: true });
  }
  zoom.addEventListener('click', function () {
    if (Date.now() - gesto < 500) return;   // the end of a swipe is not a click on the photo
    abrir();
  });
  amp.addEventListener('click', function () { if (aberta) fechar(); else abrir(); });
  document.addEventListener('keydown', function (e) {
    if (!aberta) return;
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); fechar(); return; }
    // arrows also work when focus is not inside the gallery (e.g. after clicking the dark background);
    // inside it, the gallery's own handler already takes them
    if (gal.contains(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(i + 1, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(i - 1, -1); }
  });

  /* ——— touch: a horizontal swipe changes the photo ———
     Only horizontal gestures count (over 40px and more horizontal than vertical), so scrolling
     the page never changes the photo. On mobile, the main photo follows the finger. */
  var x0 = null, y0 = 0, arrastando = false, tocou = false;
  var atualPrincipal = function () { return posicoes[0].c[posicoes[0].atual].el; };
  function soltar() {
    var s = atualPrincipal();
    if (s.style.transform) { s.style.transition = ''; s.style.transform = ''; }
    arrastando = false;
  }
  gm.addEventListener('touchstart', function (e) {
    tocou = true;
    preInicial();
    var t = e.touches[0];
    if (!t || e.touches.length > 1) { x0 = null; return; }
    x0 = t.clientX; y0 = t.clientY; arrastando = false;
  }, { passive: true });
  gm.addEventListener('touchmove', function (e) {
    if (x0 == null || N < 2 || !mexe() || !e.touches[0]) return;
    var dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
    if (!arrastando && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) arrastando = true;
    if (arrastando) {
      var s = atualPrincipal();
      s.style.transition = 'none';
      s.style.transform = 'translateX(' + Math.round(dx * 0.35) + 'px)';
    }
  }, { passive: true });
  gm.addEventListener('touchend', function (e) {
    var t = e.changedTouches[0];
    if (x0 == null || !t) { soltar(); return; }
    var dx = t.clientX - x0, dy = t.clientY - y0;
    x0 = null;
    if (arrastando || Math.abs(dx) > 8) gesto = Date.now();
    soltar();
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) ir(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  }, { passive: true });
  gm.addEventListener('touchcancel', function () { x0 = null; soltar(); }, { passive: true });

  /* ——— swipe hint (touch phones, once per session) ———
     When the gallery comes into view, the main photo nudges left and back to suggest the
     gesture. Skipped if the user has already touched or navigated the gallery. */
  (function dica() {
    if (N < 2 || !mexe() || !mm('(pointer: coarse)').matches || !('IntersectionObserver' in window)) return;
    var chave = 'nx-dica-galeria';
    try { if (window.sessionStorage.getItem(chave)) return; } catch (e) { /* no sessionStorage: continue */ }
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      setTimeout(function () {
        var s = atualPrincipal();
        if (tocou || vez || !s.classList.contains('on')) return;
        try { window.sessionStorage.setItem(chave, '1'); } catch (e) { /* ignore */ }
        gm.classList.add('dica');
        setTimeout(function () { gm.classList.remove('dica'); }, 1400);
      }, 900);
    }, { threshold: 0.6 });
    io.observe(gm);
  })();
})();
