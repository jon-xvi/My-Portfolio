// Shared behaviour: theme switch, looping videos with pause buttons, the contents marker,
// the home marquee and the intro loader. GSAP (vendor/gsap.min.js) drives the motion.
(function () {
  var d = document.documentElement;
  var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var g = window.gsap;

  // Theme
  var toggles = document.querySelectorAll('[data-theme-toggle]');
  function syncTheme() {
    var light = d.classList.contains('t-light');
    toggles.forEach(function (b) { b.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode'); });
  }
  toggles.forEach(function (b) {
    b.addEventListener('click', function () {
      var light = d.classList.toggle('t-light');
      try { localStorage.setItem('je-theme', light ? 'light' : 'dark'); } catch (e) {}
      syncTheme();
    });
  });
  syncTheme();

  // Looping videos: play only while on screen, never with reduced motion, and pause on request.
  function setPaused(w, paused) {
    w.classList.toggle('is-paused', paused);
    var b = w.querySelector('[data-video-toggle]');
    if (b) b.setAttribute('aria-label', paused ? 'Play the video' : 'Pause the video');
  }
  function play(v, w) {
    var p = v.play();
    setPaused(w, false);
    if (p && p.catch) p.catch(function () { setPaused(w, true); });
  }
  var seen = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var w = e.target.closest('[data-video]');
      if (w.dataset.user === 'paused') return;
      if (e.isIntersecting) play(e.target, w); else e.target.pause();
    });
  }, { threshold: 0.25 }) : null;
  document.querySelectorAll('[data-video]').forEach(function (w) {
    var v = w.querySelector('video');
    if (!v) return;
    v.muted = true;
    if (calm) { w.dataset.user = 'paused'; setPaused(w, true); }
    var b = w.querySelector('[data-video-toggle]');
    if (b) b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (v.paused) { w.dataset.user = ''; play(v, w); } else { w.dataset.user = 'paused'; v.pause(); setPaused(w, true); }
    });
    if (seen) seen.observe(v); else if (!calm) play(v, w);
  });

  // Animated illustration: the still frame shows first, the GIF replaces it once loaded.
  // It stays still with reduced motion or in lite mode until the play button is pressed.
  document.querySelectorAll('[data-gif]').forEach(function (w) {
    var img = w.querySelector('img');
    var b = w.querySelector('[data-gif-toggle]');
    var still = { src: img.getAttribute('src'), srcset: img.getAttribute('srcset') };
    var wanted = !calm && !d.classList.contains('lite');
    function show() {
      w.classList.toggle('is-paused', !wanted);
      b.setAttribute('aria-label', wanted ? 'Pause the animation' : 'Play the animation');
      if (!wanted) {
        img.srcset = still.srcset;
        img.src = still.src;
        return;
      }
      var gif = window.matchMedia('(max-width: 700px)').matches ? w.dataset.gifSmall : w.dataset.gif;
      var next = new Image();
      next.onload = function () {
        if (!wanted) return;
        img.removeAttribute('srcset');
        img.src = gif;
      };
      next.src = gif;
    }
    b.hidden = false;
    b.addEventListener('click', function () { wanted = !wanted; show(); });
    show();
  });

  // Article books: the cover turns a little under the pointer or keyboard focus.
  if (g) g.matchMedia().add('(prefers-reduced-motion: no-preference)', function () {
    var offs = Array.prototype.map.call(document.querySelectorAll('.book-link'), function (link) {
      var book = link.querySelector('.book');
      function turn(on) {
        g.to(book, { rotationY: on ? -20 : 0, scale: on ? 1.066 : 1, x: on ? -8 : 0, duration: 0.5, ease: 'power2.out', overwrite: true });
      }
      var open = function () { turn(true); };
      var shut = function () { turn(false); };
      var events = [['pointerenter', open], ['pointerleave', shut], ['focus', open], ['blur', shut]];
      events.forEach(function (e) { link.addEventListener(e[0], e[1]); });
      return function () { events.forEach(function (e) { link.removeEventListener(e[0], e[1]); }); };
    });
    return function () { offs.forEach(function (off) { off(); }); };
  });

  // Case study contents: mark the section being read.
  var dots = Array.prototype.slice.call(document.querySelectorAll('[data-dot]'));
  if (dots.length) {
    var mark = function (id) {
      dots.forEach(function (x) {
        var on = x.dataset.dot === id;
        x.style.opacity = on ? 1 : 0;
        if (on) x.parentElement.setAttribute('aria-current', 'location'); else x.parentElement.removeAttribute('aria-current');
      });
    };
    mark(dots[0].dataset.dot);
    if ('IntersectionObserver' in window) {
      var watch = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
      }, { rootMargin: '-30% 0px -60% 0px' });
      document.querySelectorAll('main section[id]').forEach(function (s) { watch.observe(s); });
    }
  }

  // Home marquee of UI shots, with a pause button.
  var track = document.querySelector('[data-marquee]');
  if (track && g) {
    var mm = g.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', function () {
      var tween = g.to(track, { xPercent: -50, ease: 'none', duration: 60, repeat: -1 });
      var box = track.parentElement;
      box.style.position = 'relative';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vid-toggle';
      btn.setAttribute('aria-label', 'Pause the moving shots');
      btn.style.right = '20px';
      btn.style.bottom = '116px';
      btn.insertAdjacentHTML('beforeend', '<span class="sc-heroPlaying"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg></span><span class="sc-heroPaused"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z"></path></svg></span>');
      var held = false;
      btn.addEventListener('click', function () {
        held = !held;
        box.classList.toggle('is-paused', held);
        btn.setAttribute('aria-label', held ? 'Play the moving shots' : 'Pause the moving shots');
        if (held) tween.pause(); else tween.play();
      });
      var hover = function (on) { if (!held && !off) { if (on) tween.pause(); else tween.play(); } };
      track.addEventListener('mouseenter', function () { hover(true); });
      track.addEventListener('mouseleave', function () { hover(false); });
      box.appendChild(btn);
      var off = false;
      var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
        off = !es[0].isIntersecting;
        if (off) tween.pause(); else if (!held) tween.play();
      }) : null;
      if (io) io.observe(box);
      return function () { if (io) io.disconnect(); btn.remove(); box.classList.remove('is-paused'); };
    });
  }

  // Intro loader: shown once per visit (the head script decides), faded out once the page has loaded.
  if (d.classList.contains('intro')) {
    var el = document.getElementById('intro');
    var start = Date.now();
    var finished = false;
    var finish = function () { d.classList.remove('intro'); if (el) el.remove(); };
    var done = function () {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem('je-intro', '1'); } catch (e) {}
      setTimeout(function () {
        if (g && el) g.to(el, { autoAlpha: 0, duration: 0.5, ease: 'power2.out', onComplete: finish }); else finish();
      }, Math.max(0, 900 - (Date.now() - start)));
    };
    var first = document.querySelector('main img');
    var ready = [document.fonts && document.fonts.ready, first && first.decode ? first.decode().catch(function () {}) : null].filter(Boolean);
    Promise.all(ready).then(done, done);
    setTimeout(done, 2500);
  }

  // Book a call: Cal.com's booking window opens over the page. Its script loads only when a
  // visitor asks to book, so nothing from Cal.com runs before then. Without JavaScript, or if
  // Cal.com cannot load, the link still opens the booking page.
  var CAL = 'https://cal.com/john-erizu/30min';
  var calScript = 'https://app.cal.com/embed/embed.js';
  function calReady() {
    if (window.Cal && window.Cal.ns && window.Cal.ns['30min']) return;
    (function (C, A, L) {
      var p = function (a, ar) { a.q.push(ar); };
      var doc = C.document;
      C.Cal = C.Cal || function () {
        var cal = C.Cal, ar = arguments;
        if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; doc.head.appendChild(doc.createElement('script')).src = A; cal.loaded = true; }
        if (ar[0] === L) {
          var api = function () { p(api, arguments); };
          var namespace = ar[1];
          api.q = api.q || [];
          if (typeof namespace === 'string') { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ['initNamespace', namespace]); } else p(cal, ar);
          return;
        }
        p(cal, ar);
      };
    })(window, calScript, 'init');
    window.Cal('init', '30min', { origin: 'https://app.cal.com' });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="' + CAL + '"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    calReady();
    var s = document.querySelector('script[src="' + calScript + '"]');
    if (s && !s.dataset.watched) {
      s.dataset.watched = '1';
      s.addEventListener('error', function () { window.location.href = CAL; });
    }
    var theme = d.classList.contains('t-light') ? 'light' : 'dark';
    var cal = window.Cal.ns['30min'];
    cal('ui', { theme: theme, hideEventTypeDetails: false, layout: 'month_view', cssVarsPerTheme: { light: { 'cal-brand': '#0B63CE' }, dark: { 'cal-brand': '#2E90FF' } } });
    cal('modal', { calLink: 'john-erizu/30min', config: { layout: 'month_view', theme: theme } });
  });
})();
