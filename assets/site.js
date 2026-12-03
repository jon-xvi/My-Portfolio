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
      var hover = function (on) { if (!held) { if (on) tween.pause(); else tween.play(); } };
      track.addEventListener('mouseenter', function () { hover(true); });
      track.addEventListener('mouseleave', function () { hover(false); });
      box.appendChild(btn);
      return function () { btn.remove(); box.classList.remove('is-paused'); };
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
      }, Math.max(0, 1100 - (Date.now() - start)));
    };
    if (document.readyState === 'complete') done(); else window.addEventListener('load', done, { once: true });
    setTimeout(done, 3000);
  }
})();
