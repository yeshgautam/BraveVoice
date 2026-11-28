/* Vanilla port of the BraveVoice scroll-scrub film engine.
   Sticky stage + tall scroll bands; scroll position scrubs each clip's
   currentTime and crossfades layers. Reuses scroll-scrub.css verbatim.
   Dispatches `scrollscrub:active` on the root when the active chapter changes. */
(function () {
  var root = document.querySelector('.scroll-scrub');
  if (!root) return;

  var clamp = function (v, lo, hi) { lo = lo == null ? 0 : lo; hi = hi == null ? 1 : hi; return Math.min(hi, Math.max(lo, v)); };
  var smoothstep = function (v) { var x = clamp(v); return x * x * (3 - 2 * x); };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(hover: none) and (pointer: coarse)');
  var small = window.matchMedia('(max-width: 860px)');
  var isMobile = function () { return coarse.matches || small.matches; };

  var layers = [].slice.call(root.querySelectorAll('[data-scroll-scrub-layer]'));
  var bands = [].slice.call(root.querySelectorAll('[data-scroll-scrub-band]'));
  if (!layers.length || layers.length !== bands.length) return;

  var seg = layers.map(function (layer, i) {
    var band = bands[i];
    return {
      layer: layer, band: band,
      clip: layer.getAttribute('data-clip'),
      mobileClip: layer.getAttribute('data-mobile-clip') || null,
      section: parseInt(band.getAttribute('data-section'), 10) || i,
      start: 0, end: 0, current: 0, target: 0,
      visible: i === 0, loading: false, ready: false, failed: false,
      video: null, objectUrl: null, loadedSource: null
    };
  });

  var rootTop = 0, total = 1, vh = window.innerHeight, active = -1, dirty = true;

  function sourceFor(s) { return isMobile() && s.mobileClip ? s.mobileClip : s.clip; }

  function layout() {
    var pageY = window.scrollY || window.pageYOffset;
    rootTop = root.getBoundingClientRect().top + pageY;
    vh = window.innerHeight;
    for (var i = 0; i < seg.length; i++) {
      var r = seg[i].band.getBoundingClientRect();
      seg[i].start = r.top + pageY - rootTop;
      seg[i].end = seg[i].start + r.height;
    }
    total = Math.max(seg[seg.length - 1].end || vh, vh);
    dirty = true;
  }

  function loadClip(s) {
    var source = sourceFor(s);
    if (reduceMotion || s.loading || s.ready || s.failed || !source) return;
    s.loading = true; s.loadedSource = source;
    fetch(source).then(function (res) {
      if (!res.ok) throw new Error('clip ' + res.status);
      return res.blob();
    }).then(function (blob) {
      if (s.loadedSource !== source) return;
      var url = URL.createObjectURL(blob);
      var v = document.createElement('video');
      v.className = 'scroll-scrub__video';
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.src = url;
      v.addEventListener('loadedmetadata', function () {
        if (s.video === v) { s.ready = true; s.loading = false; dirty = true; }
      }, { once: true });
      v.addEventListener('seeked', function () {
        if (s.video === v) s.layer.dataset.videoPainted = 'true';
      }, { once: true });
      v.addEventListener('error', function () {
        if (s.video !== v) return;
        v.remove(); URL.revokeObjectURL(url);
        s.video = null; s.failed = true; s.loading = false; s.ready = false;
        s.layer.dataset.videoFailed = 'true';
      }, { once: true });
      s.layer.appendChild(v);
      s.objectUrl = url; s.video = v;
    }).catch(function () {
      if (s.loadedSource !== source) return;
      s.failed = true; s.loading = false; s.layer.dataset.videoFailed = 'true';
    });
  }

  function readScroll() {
    var pageY = window.scrollY || window.pageYOffset;
    var y = clamp(pageY - rootTop, 0, total);
    var crossfade = 0.1 * vh;
    var idx = 0, i, s;
    for (i = 0; i < seg.length; i++) {
      s = seg[i];
      if (y >= s.start) idx = i;
      var len = Math.max(s.end - s.start, 1);
      s.target = clamp((y - s.start) / len);
      var outside = 0;
      if (y < s.start) outside = s.start - y;
      if (y > s.end) outside = y - s.end;
      var opacity = smoothstep(1 - outside / Math.max(crossfade, 1));
      if (reduceMotion) opacity = outside === 0 ? 1 : 0;
      s.visible = opacity > 0.001;
      s.layer.style.opacity = String(opacity);
      s.layer.style.zIndex = i === idx ? '2' : '1';
      if (y > s.start - 1.5 * vh && y < s.end + 1.5 * vh) loadClip(s);
    }
    var cur = seg[idx];
    if (cur.section !== active) {
      active = cur.section;
      root.dataset.activeSection = String(active);
      root.dispatchEvent(new CustomEvent('scrollscrub:active', { detail: active }));
    }
    root.style.setProperty('--ss-progress', String(clamp(y / total)));
  }

  function updateVideos() {
    for (var i = 0; i < seg.length; i++) {
      var s = seg[i], v = s.video;
      if (!v || !s.ready || v.seeking) continue;
      if (!s.visible && Math.abs(s.current - s.target) < 0.002) continue;
      s.current += (s.target - s.current) * 0.2;
      var t = clamp(s.current, 0, 0.999) * (v.duration || 1);
      var eps = isMobile() ? 0.02 : 0.008;
      if (Math.abs(v.currentTime - t) > eps) {
        try { v.currentTime = t; } catch (e) { /* keep last frame */ }
      }
    }
  }

  function tick() {
    if (dirty) { dirty = false; readScroll(); }
    updateVideos();
    window.requestAnimationFrame(tick);
  }

  // Chapter route buttons jump to their scene.
  var routeButtons = [].slice.call(root.querySelectorAll('.scroll-scrub__route-button'));
  routeButtons.forEach(function (btn, i) {
    btn.addEventListener('click', function () {
      var s = seg.filter(function (x) { return x.section === i; })[0];
      if (!s) return;
      window.scrollTo({ behavior: reduceMotion ? 'auto' : 'smooth', top: rootTop + s.start + 0.15 * (s.end - s.start) });
    });
  });
  root.addEventListener('scrollscrub:active', function (e) {
    routeButtons.forEach(function (btn, i) {
      if (i === e.detail) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });
  });

  window.addEventListener('scroll', function () { dirty = true; }, { passive: true });
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', layout);
  // Recompute once posters/layout settle.
  window.addEventListener('load', layout);
  layout();
  window.requestAnimationFrame(tick);
})();
