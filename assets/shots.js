// UI Shots: a wall of shots that pans endlessly in every direction.
// One block holds every shot once; copies of it repeat around it. Columns are arranged by hand so
// similar shots never sit side by side, and sized so one block always fills the screen: the first
// view never shows the same shot twice.
(function () {
  var view = document.getElementById('main');
  var plane = document.getElementById('shots-plane');
  var root = view && view.closest('.page');
  if (!view || !plane) return;
  var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // On low-end devices (see the head script) the tiles show still posters; videos play in the lightbox.
  var still = calm || document.documentElement.classList.contains('lite');
  var g = window.gsap;
  var B = '/artifacts/site/shots/';
  var items = [
    { src: B + 'phone-wood.webp', thumb: B + 'phone-wood-sm.webp', ar: 0.667, alt: 'Savings app Save screen on an iPhone resting on wood' },
    { src: B + 'save.mp4', poster: B + 'save-poster.webp', ar: 1, video: true, alt: 'Animated onboarding screen: Save' },
    { src: B + 'wallet-home.webp', thumb: B + 'wallet-home-sm.webp', ar: 0.953, alt: 'Wallet app home with a 500,000 naira balance' },
    { src: B + 'lumera.mp4', thumb: B + 'lumera-sm.mp4', poster: B + 'lumera-poster.webp', ar: 0.5625, video: true, alt: 'Lumera website hero, The Future Thinks Differently, in motion' },
    { src: B + 'analytics.webp', thumb: B + 'analytics-sm.webp', ar: 0.666, alt: 'Analytics screen with a spending ring chart, on a phone among tennis balls' },
    { src: B + 'invest.mp4', poster: B + 'invest-poster.webp', ar: 1, video: true, alt: 'Animated onboarding screen: Invest' },
    { src: B + 'skincare.webp', thumb: B + 'skincare-sm.webp', ar: 0.737, alt: 'Skincare store landing page: Made for Skin That Turns Heads' },
    { src: B + 'wallet-receipt.webp', thumb: B + 'wallet-receipt-sm.webp', ar: 0.953, alt: 'Wallet app receipt: transaction successful' },
    { src: B + 'furniture.mp4', thumb: B + 'furniture-sm.mp4', poster: B + 'furniture-poster.webp', ar: 0.5625, video: true, alt: 'Furniture store product page for a lounge chair, in motion' },
    { src: B + 'invoice.webp', thumb: B + 'invoice-sm.webp', ar: 0.75, alt: 'Invoice screen on a phone held in a hand' },
    { src: B + 'grow.mp4', poster: B + 'grow-poster.webp', ar: 1, video: true, alt: 'Animated onboarding screen: Grow' }
  ];

  function build(vw, vh) {
    var VW = Math.max(320, vw), VH = Math.max(560, vh);
    var narrow = VW < 640 || VW / VH < 0.9;
    var cols = narrow ? [[2, 1, 3, 10, 9], [5, 0, 6, 8, 7, 4]] : [[1, 6, 3], [0, 8, 5], [9, 4, 2], [7, 10]];
    var G = narrow ? 12 : 20, COLS = cols.length;
    var natural = cols.map(function (list) { return list.reduce(function (s, i) { return s + items[i].ar; }, 0); });
    var avgAr = natural.reduce(function (s, v) { return s + v; }, 0) / COLS;
    var avgGaps = cols.reduce(function (s, list) { return s + list.length; }, 0) / COLS * G;
    var CW = Math.ceil(Math.max(VW / COLS - G, (VH - avgGaps) / avgAr));
    var H = Math.round(avgAr * CW + avgGaps);
    var cells = [];
    cols.forEach(function (list, c) {
      var avail = H - list.length * G, y = 0;
      list.forEach(function (i, n) {
        var h = n === list.length - 1 ? avail - y : Math.round(items[i].ar * avail / natural[c]);
        cells.push({ i: i, x: c * (CW + G) + G / 2, y: y + n * G + G / 2, w: CW, h: h });
        y += h;
      });
    });
    return { key: (narrow ? 'n' : 'w') + VW + 'x' + VH, cells: cells, BW: COLS * (CW + G), BH: H, VW: VW };
  }

  var L = null, cur = { x: 0, y: 0 }, tgt = { x: 0, y: 0 }, moved = 0, downAt = 0;
  var wrap = function (v, W) { return ((v % W) + W) % W - W; };
  var apply = function () {
    plane.style.transform = 'translate3d(' + wrap(cur.x, L.BW).toFixed(2) + 'px,' + wrap(cur.y, L.BH).toFixed(2) + 'px,0)';
  };

  var seen = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting && !still) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    });
  }, { root: view, threshold: 0.2 }) : null;

  function render() {
    var next = build(view.clientWidth, view.clientHeight);
    if (L && L.key === next.key) return;
    L = next;
    if (seen) seen.disconnect();
    plane.replaceChildren();
    plane.style.width = L.BW * 3 + 'px';
    plane.style.height = L.BH * 3 + 'px';
    var frag = document.createDocumentFragment();
    for (var by = 0; by < 3; by++) for (var bx = 0; bx < 3; bx++) {
      var main = bx === 0 && by === 0;
      L.cells.forEach(function (cell) {
        var it = items[cell.i];
        var t = document.createElement('button');
        t.type = 'button';
        t.className = 'tile';
        t.setAttribute('aria-label', 'Enlarge: ' + it.alt);
        if (!main) { t.setAttribute('aria-hidden', 'true'); t.tabIndex = -1; }
        t.style.cssText = 'position:absolute;left:' + (bx * L.BW + cell.x) + 'px;top:' + (by * L.BH + cell.y) + 'px;width:' + cell.w + 'px;height:' + cell.h + 'px;padding:0;border:0;border-radius:8px;overflow:hidden;background:var(--surface);cursor:inherit';
        var m;
        if (it.video) {
          m = document.createElement('video');
          m.muted = true; m.loop = true; m.playsInline = true; m.preload = main ? 'metadata' : 'none';
          m.poster = it.poster; m.src = it.thumb || it.src;
          m.setAttribute('aria-hidden', 'true');
        } else {
          m = document.createElement('img');
          m.alt = ''; m.loading = main ? 'eager' : 'lazy'; m.decoding = 'async'; m.draggable = false; m.src = it.thumb || it.src;
        }
        m.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover;pointer-events:none';
        t.appendChild(m);
        t.addEventListener('click', function () { if (moved > 6) return; open(cell.i, t); });
        frag.appendChild(t);
        if (it.video && seen) seen.observe(m);
      });
    }
    plane.appendChild(frag);
    // Start with the block centred across the screen and its top edge at the top.
    cur.x = tgt.x = -Math.max(0, (L.BW - L.VW) / 2);
    cur.y = tgt.y = 0;
    apply();
  }
  render();

  var ease = calm ? 1 : 0.12;
  var tick = function () {
    var dx = tgt.x - cur.x, dy = tgt.y - cur.y;
    if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) return;
    cur.x += dx * ease; cur.y += dy * ease; apply();
  };
  if (g) g.ticker.add(tick); else (function loop() { tick(); requestAnimationFrame(loop); })();

  var rz = 0;
  window.addEventListener('resize', function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(render); });

  view.addEventListener('wheel', function (e) {
    e.preventDefault();
    var k = e.deltaMode === 1 ? 32 : 1;
    tgt.x -= e.deltaX * k; tgt.y -= e.deltaY * k;
  }, { passive: false });

  var last = null, vx = 0, vy = 0;
  function move(e) {
    if (!last) return;
    var dx = e.clientX - last.x, dy = e.clientY - last.y;
    moved += Math.abs(dx) + Math.abs(dy);
    tgt.x += dx; tgt.y += dy; vx = dx; vy = dy;
    last = { x: e.clientX, y: e.clientY };
  }
  function up() {
    if (!last) return;
    last = null; view.style.cursor = 'grab';
    if (!calm) { tgt.x += vx * 10; tgt.y += vy * 10; }
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
  }
  view.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || !lb.hidden) return;
    downAt = Date.now(); last = { x: e.clientX, y: e.clientY }; vx = 0; vy = 0; moved = 0; view.style.cursor = 'grabbing';
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
  view.addEventListener('scroll', function () { view.scrollTop = 0; view.scrollLeft = 0; });
  // Keyboard users: bring a focused shot to the middle of the screen.
  view.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!t.classList || !t.classList.contains('tile') || Date.now() - downAt < 600) return;
    var tx = wrap(cur.x, L.BW) + t.offsetLeft, ty = wrap(cur.y, L.BH) + t.offsetTop;
    tgt.x = cur.x + (view.clientWidth - t.offsetWidth) / 2 - tx;
    tgt.y = cur.y + (view.clientHeight - t.offsetHeight) / 2 - ty;
  });

  // Lightbox
  var lb = document.getElementById('shots-lightbox');
  var dlg = document.getElementById('shots-dialog');
  var lbImg = document.getElementById('lb-img');
  var lbVid = document.getElementById('lb-video');
  var lbCap = document.getElementById('lb-cap');
  var lbClose = document.getElementById('lb-close');
  var lastFocus = null;
  function open(i, from) {
    var it = items[i];
    lastFocus = from || document.activeElement;
    lbCap.textContent = it.alt;
    if (it.video) {
      lbImg.hidden = true; lbImg.removeAttribute('src');
      lbVid.hidden = false; lbVid.poster = it.poster; lbVid.src = it.src; lbVid.setAttribute('aria-label', it.alt);
      if (!calm) { var p = lbVid.play(); if (p && p.catch) p.catch(function () {}); }
    } else {
      lbVid.hidden = true; lbVid.pause(); lbVid.removeAttribute('src');
      lbImg.hidden = false; lbImg.alt = it.alt; lbImg.src = it.src;
    }
    lb.hidden = false;
    lbClose.focus();
  }
  function close() {
    if (lb.hidden) return;
    lb.hidden = true;
    lbVid.pause(); lbVid.removeAttribute('src'); lbVid.load();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  lbClose.addEventListener('click', close);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });

  root.addEventListener('keydown', function (e) {
    if (!lb.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') {
        // keep focus inside the lightbox: its only stops are the video controls and Close
        var stops = [lbClose];
        if (!lbVid.hidden) stops.unshift(lbVid);
        var at = stops.indexOf(document.activeElement);
        e.preventDefault();
        stops[(at + (e.shiftKey ? stops.length - 1 : 1)) % stops.length].focus();
      }
      return;
    }
    if (!view.contains(e.target)) return;
    var step = 240;
    if (e.key === 'ArrowLeft') tgt.x += step;
    else if (e.key === 'ArrowRight') tgt.x -= step;
    else if (e.key === 'ArrowUp') tgt.y += step;
    else if (e.key === 'ArrowDown') tgt.y -= step;
    else return;
    e.preventDefault();
  });
})();
