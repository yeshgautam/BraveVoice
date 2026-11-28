/* BraveVoice site interactions: cursor glow, magnetic buttons, card tilt,
   reveal-on-scroll, the chapter dial + hero CTA, and the Netlify-powered
   newsletter. All pointer-fine and reduced-motion guarded. */
(function () {
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cursor glow (homepage only — element may be absent).
  var glow = document.querySelector('.bv-cursor');
  if (glow && fine && !calm) {
    var tx = -400, ty = -400, cx = tx, cy = ty;
    (function loop() {
      cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16;
      glow.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      requestAnimationFrame(loop);
    })();
    window.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
  }

  if (fine && !calm) {
    [].forEach.call(document.querySelectorAll('[data-magnet]'), function (el) {
      var s = 10;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate(' + (dx / r.width) * s + 'px,' + (dy / r.height) * s + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = 'translate(0,0)'; });
    });
    [].forEach.call(document.querySelectorAll('[data-tilt]'), function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(900px) rotateX(' + (py * -7) + 'deg) rotateY(' + (px * 9) + 'deg) translateY(-4px)';
      });
      card.addEventListener('pointerleave', function () {
        card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)';
      });
    });
  }

  // Reveal on scroll.
  var reveals = document.querySelectorAll('.bv-reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    [].forEach.call(reveals, function (el) { io.observe(el); });
  } else {
    [].forEach.call(reveals, function (el) { el.classList.add('is-in'); });
  }

  // Chapter dial + hero CTA (homepage).
  var journey = document.querySelector('.bv-journey');
  var dial = document.querySelector('.bv-dial');
  var heroCta = document.querySelector('.bv-hero-cta');
  var scrub = document.querySelector('.scroll-scrub');
  var active = 0, dialOn = true;

  function syncDial() {
    if (dial) {
      dial.className = dialOn ? 'bv-dial' : 'bv-dial bv-dial--off';
      [].forEach.call(dial.children, function (span, i) {
        if (i === active) span.classList.add('on'); else span.classList.remove('on');
      });
    }
    if (heroCta) heroCta.className = (dialOn && active === 0) ? 'bv-hero-cta' : 'bv-hero-cta off';
  }
  if (journey) {
    var onScroll = function () {
      var r = journey.getBoundingClientRect();
      dialOn = r.bottom > window.innerHeight * 0.55;
      syncDial();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  if (scrub) {
    scrub.addEventListener('scrollscrub:active', function (e) { active = e.detail; syncDial(); });
  }
  syncDial();

  // Newsletter via Netlify Forms (AJAX so the page doesn't navigate away).
  var form = document.querySelector('form.bv-news-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var card = form.closest('.bv-news-card') || form.parentNode;
      var btn = form.querySelector('button');
      var old = form.querySelector('.bv-news-err'); if (old) old.remove();
      if (btn) { btn.disabled = true; btn.textContent = 'Joining…'; }
      var data = new URLSearchParams(new FormData(form)).toString();
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: data })
        .then(function (r) {
          if (!r.ok) throw new Error('bad');
          form.outerHTML = '<p class="bv-news-done">You are in! See you on the first of the month. 💌</p>';
        })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = 'Join free'; }
          var p = document.createElement('p'); p.className = 'bv-news-err';
          p.textContent = 'That did not go through. Mind trying once more?';
          form.insertAdjacentElement('afterend', p);
        });
    });
  }
})();
