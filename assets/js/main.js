/* Nautica — shared behaviour for every page:
   WhatsApp links, mobile menu, related listings, home carousel and scroll reveal.
   No external dependencies. */
(function () {
  'use strict';

  /* ——— WhatsApp number: defined ONLY here ———
     Digits only: country code (55) + area code + number. */
  var WHATSAPP = '5518996999001';
  var MENSAGEM_PADRAO = 'Olá! Vim pelo site da Nautica.';

  var root = document.querySelector('.nx');
  if (!root) return;

  /* ——— WhatsApp links ———
     Every link with data-whatsapp becomes https://wa.me/…; without JS it points to the contact section.
     On a boat page the message includes the boat name (from the <h1>) and the page URL.
     data-whatsapp="info" asks for more information; data-mensagem="…" sets a custom message. */
  function whatsapp() {
    var paginaBarco = root.getAttribute('data-pagina') === 'embarcacao';
    var h1 = root.querySelector('h1');
    var nome = paginaBarco && h1 ? h1.textContent.trim() : '';
    // clean page address: no query (utm_*, fbclid, gclid …) and no #fragment
    var endereco = location.href.split(/[?#]/)[0];
    root.querySelectorAll('[data-whatsapp]').forEach(function (a) {
      var msg = a.getAttribute('data-mensagem');
      if (!msg) {
        if (nome && a.getAttribute('data-whatsapp') === 'info') {
          msg = 'Olá! Gostaria de mais informações sobre a embarcação ' + nome + ': ' + endereco;
        } else if (nome) {
          msg = 'Olá! Tenho interesse na embarcação ' + nome + ': ' + endereco;
        } else {
          msg = MENSAGEM_PADRAO;
        }
      }
      a.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg);
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ——— mobile menu (≤960px) ——— */
  function menu() {
    var btn = root.querySelector('.mnu-b');
    var painel = btn && document.getElementById(btn.getAttribute('aria-controls'));
    if (!btn || !painel) return;
    function abrir(sim, devolverFoco) {
      btn.setAttribute('aria-expanded', sim ? 'true' : 'false');
      painel.classList.toggle('open', sim);
      if (!sim && devolverFoco) btn.focus();
    }
    btn.addEventListener('click', function () { abrir(btn.getAttribute('aria-expanded') !== 'true'); });
    painel.addEventListener('click', function (e) { if (e.target.closest('a')) abrir(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') abrir(false, true);
    });
    var largo = window.matchMedia('(min-width: 961px)');
    var aoMudar = function (e) { if (e.matches) abrir(false); };
    if (largo.addEventListener) largo.addEventListener('change', aoMudar); else if (largo.addListener) largo.addListener(aoMudar);
  }

  /* ——— Related listings ("Outras embarcações", boat pages) ———
     Built from assets/js/listings.js, excluding the current boat.
     Cyclic order: a page shows the listings that come AFTER it in the list,
     wrapping around to the start. A page that is not in the list shows the first ones. */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function outras() {
    var caixa = root.querySelector('[data-outras]');
    var lista = window.NAUTICA_ANUNCIOS;
    if (!caixa || !lista || !lista.length) return;
    var atual = caixa.getAttribute('data-outras');
    var max = parseInt(caixa.getAttribute('data-max') || '2', 10);
    var pos = -1;
    for (var i = 0; i < lista.length; i++) { if (lista[i].pasta === atual) { pos = i; break; } }
    var outrasLista = [];
    for (var k = 1; k < lista.length + 1 && outrasLista.length < max; k++) {
      var a = lista[(pos + k) % lista.length];
      if (a.pasta !== atual) outrasLista.push(a);
    }
    if (!outrasLista.length) {
      // no other listing: hide the section (and the divider before it)
      var secao = caixa.closest('section');
      if (secao) {
        secao.hidden = true;
        var antes = secao.previousElementSibling;
        if (antes && antes.matches('hr.rule')) antes.hidden = true;
      }
      return;
    }
    caixa.innerHTML = outrasLista.map(function (a) {
      var base = '../' + esc(a.pasta) + '/';
      return '<article class="hv rv"><div class="stack">' +
        '<img class="ph" src="' + base + 'photos/' + esc(a.capa || '01.jpg') + '" alt="' + esc(a.nome) + '" loading="lazy">' +
        '<img class="ph b" src="' + base + 'photos/' + esc(a.capa2 || '02.jpg') + '" alt="" loading="lazy">' +
        '</div><div class="fc-t"><div><h3 class="h3"><a class="stretch" href="' + base + '">' + esc(a.nome) + '</a></h3>' +
        '<p class="meta">' + esc(a.resumo) + '</p></div><div class="price">' + esc(a.preco) + '</div></div></article>';
    }).join('');
  }

  /* ——— scroll reveal ———
     .rv: the element fades in; .st: its children fade in one after another. Runs once.
     Without JS or with reduced motion, nothing is hidden. */
  function movimento() {
    var reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduz || !('IntersectionObserver' in window)) return;
    var els = root.querySelectorAll('.rv, .st');
    var vh = window.innerHeight;
    // elements already on screen at load are shown at once (no flash)
    els.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) el.classList.add('in');
    });
    var io = new IntersectionObserver(function (lista) {
      lista.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    els.forEach(function (el) { if (!el.classList.contains('in')) io.observe(el); });
    // keyboard focus inside a hidden element reveals it immediately
    root.addEventListener('focusin', function (e) {
      for (var el = e.target; el && el !== root; el = el.parentElement) {
        if (el.matches('.rv:not(.in), .st:not(.in)')) {
          el.classList.add('in', 'foco');
          io.unobserve(el);
        }
      }
    });
    root.classList.add('mo');
  }

  /* ——— sticky price bar (boat pages, mobile) ———
     Appears only after the top price has scrolled out of view and hides while the contact
     panel is visible, so price and button are never shown twice or cover the panel.
     The CSS applies it up to 600px only. */
  function barraFixa() {
    var barra = root.querySelector('.mbar');
    if (!barra) return;
    var preco = null;
    root.querySelectorAll('.price-lg').forEach(function (el) { if (!preco && !el.closest('.panel')) preco = el; });
    var painel = root.querySelector('.panel');
    var topo = root.querySelector('.hdr');
    if (!preco) return;
    // cheap check (two measurements) on scroll, no requestAnimationFrame needed
    function avaliar() {
      var alto = window.innerHeight;
      var limite = topo ? topo.getBoundingClientRect().bottom : 0;
      var passou = preco.getBoundingClientRect().bottom < limite;
      var noPainel = false;
      if (painel) { var r = painel.getBoundingClientRect(); noPainel = r.top < alto && r.bottom > 0; }
      root.classList.toggle('barra-on', passou && !noPainel);
    }
    root.classList.add('barra-js');
    avaliar();
    window.addEventListener('scroll', avaliar, { passive: true });
    window.addEventListener('resize', avaliar);
  }

  /* ——— footer: current year in the copyright line (without JS the year in the HTML stays) ——— */
  function ano() {
    var y = String(new Date().getFullYear());
    root.querySelectorAll('[data-ano]').forEach(function (el) { el.textContent = y; });
  }

  /* ——— 404 page: keep same-page anchors working when a <base> element is set ——— */
  function ancorasComBase() {
    if (!document.querySelector('base[href]')) return;
    root.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var alvo = document.getElementById(a.getAttribute('href').slice(1));
      if (!alvo) return;
      e.preventDefault();
      alvo.scrollIntoView();
      if (alvo.tabIndex < 0 && alvo.hasAttribute('tabindex')) alvo.focus({ preventScroll: true });
    });
  }

  /* ——— Home featured carousel: one listing at a time ———
     Previous/next arrows, dots (direct choice) and arrow keys on the controls.
     Cyclic: after the last slide it returns to the first. No autoplay, no swipe. */
  function carrossel() {
    root.querySelectorAll('[data-carrossel]').forEach(function (car) {
      var slides = car.querySelectorAll('.car-s');
      var dots = car.querySelectorAll('.car-d');
      var ctl = car.querySelector('.car-ctl');
      var st = car.querySelector('.car-st');
      var n = slides.length, i = 0;
      if (!ctl) return;
      if (n < 2) { ctl.hidden = true; return; }
      function ir(k) {
        i = (k + n) % n;
        slides.forEach(function (s, j) { s.classList.toggle('on', j === i); });
        dots.forEach(function (d, j) {
          if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
        });
        if (st) st.textContent = 'Embarcação ' + (i + 1) + ' de ' + n + ': ' + (dots[i] ? dots[i].getAttribute('aria-label') : '');
      }
      car.querySelector('.car-p').addEventListener('click', function () { ir(i - 1); });
      car.querySelector('.car-n').addEventListener('click', function () { ir(i + 1); });
      dots.forEach(function (d, j) { d.addEventListener('click', function () { ir(j); }); });
      ctl.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        ir(i + (e.key === 'ArrowRight' ? 1 : -1));
        if (e.target.classList.contains('car-d') && dots[i]) dots[i].focus();
      });
    });
  }

  // iPhone/iPad: without a touch listener on the page, Safari does not apply :active states
  // (the CSS touch feedback). Empty passive listener: scrolling is not affected.
  document.addEventListener('touchstart', function () {}, { passive: true });

  outras();
  carrossel();
  whatsapp();
  menu();
  ancorasComBase();
  ano();
  barraFixa();
  movimento();
})();
