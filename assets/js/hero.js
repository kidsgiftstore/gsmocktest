/* Home hero: exams on a scroll-driven 3D carousel. Click an exam (or "Start Test Now") to pick a test. */
(function () {
  'use strict';
  var G = window.GS;
  var COLORS = { ssc: '#1f4e9e', upsc: '#7a1f2b', banking: '#1f6b52', railway: '#a8571a', police: '#34425f', state: '#6b3fa0', teaching: '#b23a63', other: '#4d5560' };
  var $ = function (id) { return document.getElementById(id); };
  var track = $('hxTrack'), stage = $('hxStage'), info = $('hxInfo'), dlg = $('hxDlg');
  if (!track || !stage) return;

  var C = null, cats = [], tests = [], slides = [], items = [], els = [], fronts = [], N = 0;
  var pos = 0, last = -1, mx = 0, active = true, cur = 0, sel = null, view = 0;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* touch devices: swipe left/right turns the carousel, up/down scrolls the page. Desktop: page scroll turns it. */
  var swipe = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var topOff = 64, sw = 0, sh = 0, rng = 1, swTarget = 0, drag = null, noClick = false;

  /* ---------- exam booklet drawn on a canvas, so no image files are needed ---------- */
  function booklet(abbr, color, exams, back) {
    var c = document.createElement('canvas'); c.width = c.height = 500;
    var x = c.getContext('2d');
    var body = new Path2D('M128 56H372Q388 56 388 72V428Q388 444 372 444H128Q112 444 112 428V72Q112 56 128 56Z');
    x.shadowColor = '#000a'; x.shadowBlur = 18; x.shadowOffsetY = 14; x.fillStyle = color; x.fill(body); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; x.save(); x.clip(body);
    var g = x.createLinearGradient(100, 0, 400, 0);
    [[0, '#000b'], [.12, '#fff3'], [.5, '#0000'], [.8, '#0005'], [1, '#000c']].forEach(function (s) { g.addColorStop(s[0], s[1]); });
    x.fillStyle = g; x.fillRect(0, 0, 500, 500);
    for (var i = 0; i < 9000; i++) { x.fillStyle = i % 2 ? '#fff1' : '#0002'; x.fillRect(112 + Math.random() * 276, 56 + Math.random() * 388, 2, 1); }
    x.fillStyle = '#0003'; x.fillRect(112, 56, 36, 388);
    x.strokeStyle = '#0008'; x.lineWidth = 4; x.beginPath(); x.moveTo(148, 56); x.lineTo(148, 444); x.stroke();
    x.strokeStyle = '#fff3'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(151, 56); x.lineTo(151, 444); x.stroke();
    x.textAlign = 'center'; x.fillStyle = '#f2efe8';
    var cx = 270;
    if (!back) {
      x.font = '600 13px Poppins, system-ui, sans-serif'; x.globalAlpha = .8; x.fillText('GS MOCK TEST', cx, 104); x.globalAlpha = 1;
      var size = abbr.length > 3 ? 58 : 76;
      x.font = '700 ' + size + 'px Poppins, system-ui, sans-serif'; x.fillText(abbr, cx, 232);
      x.fillStyle = '#c9b48a'; x.fillRect(cx - 60, 258, 120, 2.5);
      var fs = 16; x.fillStyle = '#f2efe8'; x.globalAlpha = .92;
      do { x.font = '500 ' + fs + 'px Poppins, system-ui, sans-serif'; fs--; } while (x.measureText(exams).width > 218 && fs > 9);
      x.fillText(exams, cx, 292); x.globalAlpha = 1;
      for (var b = 0; b < 4; b++) {
        x.beginPath(); x.arc(cx - 60 + b * 40, 392, 12, 0, 7);
        if (b === abbr.length % 4) { x.fillStyle = '#c9b48a'; x.fill(); } else { x.strokeStyle = '#f2efe8aa'; x.lineWidth = 2; x.stroke(); }
      }
    } else {
      x.font = '600 13px Poppins, system-ui, sans-serif'; x.globalAlpha = .8; x.fillText(abbr, cx, 104); x.globalAlpha = 1;
      x.fillStyle = '#c9b48a'; x.fillRect(cx - 40, 116, 80, 2.5); x.fillStyle = '#f2efe8';
      exams.split(' \u00b7 ').slice(0, 6).forEach(function (t, i) { x.font = '500 19px Poppins, system-ui, sans-serif'; x.fillText(t, cx, 176 + i * 36); });
      x.fillStyle = '#f2efe8'; x.globalAlpha = .85;
      for (var k = 0; k < 38; k++) x.fillRect(190 + k * 2.2 + (k % 3), 372, 1 + (k % 4 === 0 ? 1 : 0), 44);
      x.globalAlpha = 1;
    }
    x.restore();
    x.strokeStyle = '#fff2'; x.lineWidth = 2; x.stroke(body);
    return c.toDataURL();
  }
  function colorOf(k) { return k.color || COLORS[k.id] || '#4d5560'; }
  function front(i) { return booklet(cats[i].icon, colorOf(cats[i]), shortList(cats[i].exams), false); }
  function shortList(e) { return e.split(' \u00b7 ').slice(0, 5).join(' \u00b7 '); }
  function testsOf(id) { return tests.filter(function (t) { return t.cat === id; }); }

  /* ---------- carousel ----------
     Smoothness: only transform + opacity change per frame (compositor-only), no filter/blur,
     the loop runs only while something is moving, and smoothing is time-based. */
  var trackTop = 0, raf = 0, lastT = 0, zs = [], tabs = [], sizePx = 0, rxPx = 0;
  function measure() {
    sw = stage.clientWidth; sh = stage.clientHeight;
    topOff = parseFloat(getComputedStyle(stage).top) || 0;
    rng = Math.max(1, track.offsetHeight - stage.offsetHeight);
    trackTop = track.getBoundingClientRect().top + (window.pageYOffset || 0);
    sizePx = Math.min(sw * (swipe ? .62 : .56), sh * .5); rxPx = Math.min(sw * (swipe ? .36 : .4), 560);
    for (var i = 0; i < els.length; i++) els[i].style.setProperty('--s', sizePx + 'px');
    kick();
  }
  function scrollTarget() {
    var p = Math.min(1, Math.max(0, (topOff - trackTop + (window.pageYOffset || 0)) / rng));
    return p * (N - 1);
  }
  function kick() { if (!raf && N) { lastT = 0; raf = requestAnimationFrame(frame); } }
  function frame(t) {
    raf = 0;
    if (!N) return;
    var dt = lastT ? Math.min(.05, (t - lastT) / 1000) : .016; lastT = t;
    var target = swipe ? swTarget : scrollTarget(), diff = target - pos;
    if (calm || (drag && drag.moved) || Math.abs(diff) < .0008) pos = target; else pos += diff * (1 - Math.exp(-dt * (swipe ? 10 : 7)));
    if (active || pos === target) draw();
    var now = ((Math.round(pos) % N) + N) % N;
    if (now !== last) { last = now; swap(); }
    if (pos !== target) raf = requestAnimationFrame(frame);
  }
  function draw() {
    for (var i = 0; i < N; i++) {
      var a = (i - pos) / N * 2 * Math.PI, d = (Math.cos(a) + 1) / 2, el = els[i];
      var sc = .3 + .7 * d * d;
      el.style.transform = 'translate3d(' + (Math.sin(a) * rxPx + (calm || swipe ? 0 : mx * 30 * d)).toFixed(1) + 'px,' + ((d - 1) * sh * .2).toFixed(1) + 'px,0) scale(' + sc.toFixed(4) + ')';
      el.style.opacity = (.28 + .72 * d).toFixed(3);
      var z = Math.round(d * 100); if (z !== zs[i]) { zs[i] = z; el.style.zIndex = z; }
      var tb = d > .85 ? 0 : -1; if (tb !== tabs[i]) { tabs[i] = tb; el.tabIndex = tb; }
    }
  }
  function delta(i) { var d = ((i - pos) % N + N) % N; return d > N / 2 ? d - N : d; }
  function step(n) { swTarget = Math.round(pos) + n; kick(); }
  function activate() {
    var it = items[last < 0 ? 0 : last]; if (!it) return;
    if (it.kind === 'cat') openDetail(it.ci); else if (it.ref.link) location.href = it.ref.link;
  }
  function setInfo() {
    var it = items[last]; if (!it) return;
    var btn = $('hxOpen');
    if (it.kind === 'cat') {
      var k = cats[it.ci], n = testsOf(k.id).length;
      $('hxName').textContent = G.pick(k.name);
      $('hxSub').textContent = k.exams.split(' \u00b7 ').slice(0, 5).join(' \u00b7 ') + ' \u00b7 ' + (n ? G.t(n === 1 ? 'tests_count1' : 'tests_count', { n: n }) : G.t('tests_soon'));
      btn.hidden = false; btn.textContent = G.t('hx_start');
    } else {
      $('hxName').textContent = G.pick(it.ref.title); $('hxSub').textContent = G.pick(it.ref.sub);
      btn.hidden = !it.ref.link; btn.textContent = G.pick(it.ref.btn) || G.t('hx_start');
    }
  }
  function swap() {
    info.classList.add('swap');
    setTimeout(function () { setInfo(); info.classList.remove('swap'); }, calm ? 0 : 200);
  }

  /* ---------- detail dialog ---------- */
  function fillDialog() {
    var k = cats[cur], list = testsOf(k.id);
    $('hxName2').textContent = G.pick(k.name);
    $('hxSub2').textContent = k.exams;
    $('hxDesc').textContent = G.pick(k.desc);
    $('hxClose').textContent = G.t('hx_close');
    $('hxHowT').textContent = G.t('hx_how');
    $('hxHow').innerHTML = ['hx_how1', 'hx_how2', 'hx_how3', 'hx_how4'].map(function (s) { return '<li>' + G.esc(G.t(s)) + '</li>'; }).join('');
    $('hxChoose').textContent = list.length ? G.t('hx_choose') : '';
    var shots = [fronts[cur], booklet(k.icon, colorOf(k), shortList(k.exams), true)];
    $('hxBig').src = shots[view] || shots[0]; $('hxBig').alt = G.pick(k.name);
    $('hxThumbs').replaceChildren.apply($('hxThumbs'), shots.map(function (src, n) {
      var t = document.createElement('button'); t.type = 'button';
      t.innerHTML = '<img src="' + src + '" alt="' + G.esc(G.t(n ? 'hx_back' : 'hx_front')) + '">';
      t.setAttribute('aria-pressed', n === view);
      t.onclick = function () { view = n; $('hxBig').src = src; var b = $('hxThumbs').children; for (var j = 0; j < b.length; j++) b[j].setAttribute('aria-pressed', b[j] === t); };
      return t;
    }));
    var box = $('hxTests');
    if (!list.length) {
      box.innerHTML = '<div class="hx-soon">' + G.esc(G.t('hx_soon')) + '</div>'; sel = null;
    } else {
      if (!sel || !list.some(function (t) { return t.id === sel; })) sel = list.length === 1 ? list[0].id : null;
      box.replaceChildren.apply(box, list.map(function (t) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-id', t.id);
        b.innerHTML = '<b>' + G.esc(G.pick(t.title)) + '</b><span>' + t.questions + ' ' + G.t('q_short') + ' \u00b7 ' + t.minutes + ' ' + G.t('min_short') + ' \u00b7 ' + G.num(t.marks) + ' ' + G.t('marks_short') + ' \u00b7 ' + G.typeLabel(t.type) + '</span>';
        b.setAttribute('aria-pressed', t.id === sel);
        b.onclick = function () { sel = t.id; var c = box.children; for (var j = 0; j < c.length; j++) c[j].setAttribute('aria-pressed', c[j] === b); goBtn(); };
        return b;
      }));
    }
    goBtn();
  }
  function goBtn() {
    var g = $('hxGo');
    g.disabled = !sel;
    g.textContent = sel ? G.t('hx_start') : G.t(testsOf(cats[cur].id).length ? 'hx_select' : 'hx_start');
  }
  function openDetail(i) {
    cur = i; view = 0; sel = null; fillDialog();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
  }

  /* ---------- build ---------- */
  function build() {
    cats = C.categories; tests = C.tests;
    items = slides.map(function (r) { return { kind: 'slide', ref: r }; }).concat(cats.map(function (k, i) { return { kind: 'cat', ci: i }; }));
    N = items.length;
    els = items.map(function (it, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'hx-item' + (it.kind === 'slide' ? ' slide' : '');
      if (it.kind === 'cat') {
        b.setAttribute('aria-label', G.pick(cats[it.ci].name)); fronts[it.ci] = front(it.ci);
        b.innerHTML = '<img src="' + fronts[it.ci] + '" alt="">';
      } else {
        b.setAttribute('aria-label', G.pick(it.ref.title) || 'Slide');
        b.innerHTML = '<img src="api/img/' + it.ref.img + '" alt="" decoding="async">';
      }
      b.onclick = function () {
        if (noClick) return;
        var d = delta(i);
        if (swipe && Math.abs(d) > .5) { swTarget = Math.round(pos + d); kick(); return; }
        if (it.kind === 'cat') openDetail(it.ci); else if (it.ref.link) location.href = it.ref.link;
      };
      stage.insertBefore(b, info);
      return b;
    });
    if (swipe) {
      track.classList.add('hx-swipe');
      var tag = stage.querySelector('.hx-tag'); if (tag) { tag.setAttribute('data-i18n', 'hx_tag_swipe'); G.applyI18n(); }
      ['prev', 'next'].forEach(function (d) {
        var n = document.createElement('button'); n.type = 'button'; n.className = 'hx-nav ' + d; n.setAttribute('aria-label', d);
        n.innerHTML = G.icon(d === 'prev' ? 'left' : 'right'); n.onclick = function () { step(d === 'prev' ? -1 : 1); };
        stage.appendChild(n);
      });
    }
    last = -1; measure(); setInfo();
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { active = e[0].isIntersecting; if (active) kick(); }, { rootMargin: '200px' }).observe(track);
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('700 80px Poppins'), document.fonts.load('500 16px Poppins')]).then(function () {
        cats.forEach(function (k, i) { fronts[i] = front(i); });
        items.forEach(function (it, n) { if (it.kind === 'cat') els[n].firstChild.src = fronts[it.ci]; });
      }).catch(function () {});
    }
  }

  /* swipe handling (touch): horizontal drags turn the carousel, vertical drags are left to the browser so the page scrolls */
  stage.addEventListener('pointerdown', function (e) {
    if (!swipe || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { x: e.clientX, pos: pos, lx: e.clientX, lt: performance.now(), v: 0, moved: false };
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (!drag.moved) { if (Math.abs(dx) < 7) return; drag.moved = true; try { stage.setPointerCapture(e.pointerId); } catch (x) {} }
    var unit = Math.max(110, sw * .3), nowT = performance.now(), dt = nowT - drag.lt;
    swTarget = pos = drag.pos - dx / unit;
    if (dt > 0) drag.v = .75 * drag.v + .25 * (e.clientX - drag.lx) / dt;
    drag.lx = e.clientX; drag.lt = nowT; kick();
  });
  function endDrag() {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.moved) return;
    noClick = true; setTimeout(function () { noClick = false; }, 80);
    var unit = Math.max(110, sw * .3), fling = Math.max(-3, Math.min(3, -d.v * 260 / unit));
    swTarget = Math.round(pos + fling); kick();
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  addEventListener('pointermove', function (e) { if (!swipe && e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; kick(); } }, { passive: true });
  addEventListener('scroll', function () { if (!swipe) kick(); }, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  $('hxOpen').onclick = function () { if (N) activate(); };
  $('hxGo').onclick = function () { if (sel) location.href = 'exam.html?t=' + encodeURIComponent(sel); };
  $('hxClose').onclick = function () { dlg.close(); };
  dlg.onclose = function () { document.body.style.overflow = ''; };
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  document.addEventListener('gs:lang', function () { setInfo(); if (dlg.open) fillDialog(); });

  Promise.all([G.loadCatalog(), G.home()]).then(function (r) { C = r[0]; slides = (r[1] && r[1].hero) || []; build(); }).catch(function () {
    var d = document.createElement('div'); d.className = 'hx-err'; d.textContent = G.t('load_err'); stage.appendChild(d);
    $('hxOpen').hidden = true;
  });
  window.GS_hero = { refresh: function () { if (C) { cats = C.categories; tests = C.tests; setInfo(); } } };
})();
