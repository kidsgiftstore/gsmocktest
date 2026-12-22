/* Shared card renderers. Loaded after common.js and strings2.js. */
(function () {
  var G = window.GS;
  G.testCard = function (t) {
    var run = G.session.get(t.id);
    return '<article class="tcard"><div><div class="meta">' + (t.free ? '<span class="badge free">' + G.t('free') + '</span>' : '') + '<span class="badge">' + G.typeLabel(t.type) + '</span>' + (t.sectionwise ? '<span class="badge hot">' + G.t('sectional') + '</span>' : '') + '</div>' +
      '<h3 style="margin-top:8px">' + G.esc(G.pick(t.title)) + '</h3></div>' +
      '<div class="facts"><span><b>' + t.questions + '</b>' + G.t('q_short') + '</span><span><b>' + t.minutes + '</b>' + G.t('min_short') + '</span><span><b>' + G.num(t.marks) + '</b>' + G.t('marks_short') + '</span></div>' +
      '<div class="row"><span style="color:var(--muted);font-size:.84rem">' + G.esc(t.exam) + '</span><a class="btn small" href="exam.html?t=' + encodeURIComponent(t.id) + '">' + G.t(run && !run.done ? 'resume' : 'start') + '</a></div></article>';
  };
  G.examCard = function (d, e) {
    var n = G.testsFor(d, e.id).length;
    return '<a class="ecard" href="' + G.examUrl(e.id) + '">' + G.logo(d, e) + '<span><b>' + G.esc(G.pick(e.n)) + '</b><small>' +
      (n ? '<span class="cnt">' + (n === 1 ? G.t('exam_tests1') : G.t('exam_tests', { n: n })) + '</span>' : G.esc(G.t('exam_syl'))) + '</small></span></a>';
  };

  /* Category rows of mock-test cards in a horizontal carousel (home page). */
  var IC = {
    q: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/></svg>',
    t: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
    n: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 12h14"/></svg>',
    p: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>'
  };
  G.mockCard = function (d, t) {
    var c = G.catOf(d, t.cat) || { color: '#ea5a0c', name: { en: '', hi: '' }, icon: 'GS' }, run = G.session.get(t.id);
    var neg = t.wrong > 0 ? G.t('neg_marking', { n: '-' + G.num(t.wrong) }) : G.t('no_negative');
    return '<article class="mcard"><div class="mbanner" style="--c:' + c.color + '"><span class="badge free">' + G.t('free') + '</span><span class="mexam">' + G.esc(t.exam || G.pick(c.name)) + '</span><span class="mstyle">' + G.typeLabel(t.type) + '</span></div>' +
      '<div class="mbody"><div class="mcat">' + G.esc(G.pick(c.name)) + '</div><h3>' + G.esc(G.pick(t.title)) + '</h3>' +
      '<p class="mfacts"><span>' + IC.q + ' ' + t.questions + ' ' + G.t('q_short') + '</span><span>' + IC.t + ' ' + t.minutes + ' ' + G.t('min_short') + '</span></p>' +
      '<p class="mneg">' + IC.n + ' ' + neg + '</p>' +
      '<div class="mtags"><span>' + G.esc(t.exam) + '</span><span>' + G.t('both_lang') + '</span>' + (t.level ? '<span>' + G.esc(t.level) + '</span>' : '') + '</div>' +
      '<a class="mstart" href="exam.html?t=' + encodeURIComponent(t.id) + '">' + IC.p + ' ' + G.t(run && !run.done ? 'resume_test' : 'start_test') + '</a></div></article>';
  };
  G.mockRows = function (d) {
    return d.categories.filter(function (c) { return d.tests.some(function (t) { return t.cat === c.id; }); }).map(function (c) {
      var list = d.tests.filter(function (t) { return t.cat === c.id; });
      return '<section class="mrow"><div class="mhead"><span class="logo sm" style="--c:' + c.color + '">' + G.esc(c.icon) + '</span><h3>' + G.esc(G.pick(c.name)) + '</h3><a href="tests.html?cat=' + c.id + '">' + G.t('all_in_cat', { n: G.esc(G.pick(c.name)) }) + ' &rarr;</a></div>' +
        '<div class="mwrap"><button type="button" class="marrow l" data-dir="-1" aria-label="' + G.t('scroll_l') + '">&#8249;</button><div class="mtrack">' + list.map(function (t) { return G.mockCard(d, t); }).join('') + '</div><button type="button" class="marrow r" data-dir="1" aria-label="' + G.t('scroll_r') + '">&#8250;</button></div></section>';
    }).join('');
  };
  G.bindCarousels = function (root) {
    var upd = function (w) { var tr = w.querySelector('.mtrack'), l = w.querySelector('.l'), r = w.querySelector('.r'); l.hidden = tr.scrollLeft < 8; r.hidden = tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 8; };
    root.addEventListener('click', function (e) { var b = e.target.closest('.marrow'); if (!b) return; var w = b.parentNode, tr = w.querySelector('.mtrack'); tr.scrollBy({ left: tr.clientWidth * 0.8 * +b.getAttribute('data-dir'), behavior: 'smooth' }); });
    [].forEach.call(root.querySelectorAll('.mwrap'), function (w) { w.querySelector('.mtrack').addEventListener('scroll', function () { upd(w); }, { passive: true }); upd(w); });
    window.addEventListener('resize', function () { [].forEach.call(root.querySelectorAll('.mwrap'), upd); });
  };

  /* Banner slider (home page): swipeable, autoplay, dots and arrows. */
  G.slider = function (root, items) {
    if (root._stop) root._stop();
    var tr, n = items.length, idx = 0, timer = null;
    root.innerHTML = '<div class="sl-track" aria-roledescription="carousel">' + items.map(function (b, i) {
      if (b.promo) return '<a class="sl-slide pslide ' + G.esc(b.theme || '') + '" href="' + G.esc(b.link) + '"><span class="pbody"><b>' + G.esc(b.title) + '</b><span>' + G.esc(b.text) + '</span><i>' + G.esc(b.cta) + ' &rarr;</i></span></a>';
      var img = '<img src="' + G.esc(b.image) + '" alt="' + G.esc(b.alt || '') + '"' + (i ? ' loading="lazy"' : '') + '>';
      return b.link ? '<a class="sl-slide" href="' + G.esc(b.link) + '"' + (/^https?:/.test(b.link) ? ' target="_blank" rel="noopener"' : '') + '>' + img + '</a>' : '<div class="sl-slide">' + img + '</div>';
    }).join('') + '</div>' + (n > 1 ? '<button type="button" class="sl-arrow l" aria-label="Previous">&#8249;</button><button type="button" class="sl-arrow r" aria-label="Next">&#8250;</button><div class="sl-dots">' + items.map(function (b, i) { return '<button type="button" data-i="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>'; }).join('') + '</div>' : '');
    if (n < 2) return;
    tr = root.querySelector('.sl-track');
    root._stop = function () { clearInterval(timer); timer = null; };
    var dots = root.querySelectorAll('.sl-dots button');
    var go = function (i) { idx = (i + n) % n; tr.scrollTo({ left: idx * tr.clientWidth, behavior: 'smooth' }); };
    var mark = function () { for (var k = 0; k < dots.length; k++) dots[k].setAttribute('aria-current', k === idx ? 'true' : 'false'); };
    var stop = function () { clearInterval(timer); timer = null; };
    var play = function () { stop(); if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; timer = setInterval(function () { go(idx + 1); }, 5000); };
    tr.addEventListener('scroll', function () { var i = Math.round(tr.scrollLeft / tr.clientWidth); if (i !== idx) { idx = i; mark(); } }, { passive: true });
    root.addEventListener('click', function (e) {
      var d = e.target.closest('[data-i]'); if (d) { go(+d.getAttribute('data-i')); play(); return; }
      if (e.target.closest('.sl-arrow.l')) { go(idx - 1); play(); } else if (e.target.closest('.sl-arrow.r')) { go(idx + 1); play(); }
    });
    ['mouseenter', 'touchstart', 'focusin'].forEach(function (ev) { root.addEventListener(ev, stop, { passive: true }); });
    ['mouseleave', 'touchend', 'focusout'].forEach(function (ev) { root.addEventListener(ev, play, { passive: true }); });
    mark(); play();
  };
  G.fail = function (id) { var n = document.getElementById(id || 'loadErr'); if (n) { n.hidden = false; n.textContent = G.t('load_err'); } };
})();
