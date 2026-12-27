/* Exam cards: duration, marks, negative marking, like / dislike, start button. Used on home and the tests page. */
(function () {
  'use strict';
  var G = window.GS;
  var FALLBACK = { ssc: '#1f4e9e', upsc: '#7a1f2b', banking: '#1f6b52', railway: '#a8571a', police: '#34425f', state: '#6b3fa0', teaching: '#b23a63', other: '#4d5560' };
  var counts = {};

  function catOf(cats, id) { for (var i = 0; i < cats.length; i++) if (cats[i].id === id) return cats[i]; return null; }
  function card(t, cats, i) {
    var k = catOf(cats, t.cat), col = (k && k.color) || FALLBACK[t.cat] || '#4d5560', run = G.session.get(t.id), mine = G.votes.mine()[t.id];
    var c = counts[t.id] || { l: 0, d: 0 };
    var band = t.img ? 'style="--c:' + col + ';background-image:linear-gradient(180deg,#0000 30%,#000a),url(api/img/' + t.img + ')"' : 'style="--c:' + col + '"';
    var neg = G.neg(t);
    return '<article class="tcard" data-rv style="--i:' + i + '" data-id="' + G.esc(t.id) + '">' +
      '<div class="tc-band' + (t.img ? ' has-img' : '') + '" ' + band + '><span class="tc-ab" aria-hidden="true">' + G.esc(k ? k.icon : '') + '</span>' +
      '<span class="tc-type' + (t.type === 'pyq' ? ' pyq' : '') + '">' + G.esc(G.typeLabel(t.type)) + (t.type === 'pyq' && t.year ? ' ' + G.esc(t.year) : '') + '</span>' +
      (t.free ? '<span class="tc-free">' + G.t('free') + '</span>' : '') + '</div>' +
      '<div class="tc-main"><h3 class="tc-title">' + G.esc(G.pick(t.title)) + '</h3><p class="tc-exam">' + G.esc(t.exam || (k ? G.pick(k.name) : '')) + '</p>' +
      '<ul class="tc-stats">' +
      '<li>' + G.icon('clock') + '<b>' + t.minutes + '</b><span>' + G.t('c_min') + '</span></li>' +
      '<li>' + G.icon('star') + '<b>' + G.num(t.marks) + '</b><span>' + G.t('c_marks') + '</span></li>' +
      '<li>' + G.icon('list') + '<b>' + t.questions + '</b><span>' + G.t('c_q') + '</span></li>' +
      '<li class="' + (t.neg > 0 ? 'neg' : 'noneg') + '">' + G.icon('minus') + (t.neg > 0 ? '<b>' + neg + '</b><span>' + G.t('c_neg') + '</span>' : '<b>' + G.t('c_noneg') + '</b>') + '</li>' +
      '</ul></div>' +
      '<div class="tc-foot"><div class="vote" role="group" aria-label="Like or dislike">' +
      '<button type="button" class="vb like" data-v="like" aria-pressed="' + (mine === 'like') + '" aria-label="' + G.t('c_like') + '">' + G.icon('up') + '<span class="n">' + c.l + '</span><i class="burst" aria-hidden="true"></i></button>' +
      '<button type="button" class="vb dis" data-v="dislike" aria-pressed="' + (mine === 'dislike') + '" aria-label="' + G.t('c_dislike') + '">' + G.icon('down') + '<span class="n">' + c.d + '</span></button></div>' +
      '<a class="btn small" href="exam.html?t=' + encodeURIComponent(t.id) + '">' + G.t(run && !run.done ? 'c_resume' : 'c_start') + '</a></div></article>';
  }
  function render(box, tests, cats) {
    if (!box) return;
    box.innerHTML = tests.map(function (t, i) { return card(t, cats, i); }).join('');
    G.reveal(box);
    var ids = tests.map(function (t) { return t.id; });
    G.votes.counts(ids).then(function (r) {
      Object.keys(r).forEach(function (id) { counts[id] = r[id]; });
      box.querySelectorAll('.tcard').forEach(function (el) {
        var c = counts[el.getAttribute('data-id')]; if (!c) return;
        el.querySelector('.like .n').textContent = c.l; el.querySelector('.dis .n').textContent = c.d;
      });
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.tcard .vb'); if (!b) return;
    var el = b.closest('.tcard'), id = el.getAttribute('data-id'), v = b.getAttribute('data-v');
    var prev = G.votes.mine()[id] || null, now = prev === v ? null : v;
    var c = counts[id] = counts[id] || { l: 0, d: 0 };
    if (prev === 'like') c.l = Math.max(0, c.l - 1); if (prev === 'dislike') c.d = Math.max(0, c.d - 1);
    if (now === 'like') c.l++; if (now === 'dislike') c.d++;
    el.querySelector('.like').setAttribute('aria-pressed', now === 'like'); el.querySelector('.dis').setAttribute('aria-pressed', now === 'dislike');
    el.querySelector('.like .n').textContent = c.l; el.querySelector('.dis .n').textContent = c.d;
    b.classList.remove('pop'); void b.offsetWidth; if (now) b.classList.add('pop');
    G.votes.send(id, now, prev).then(function (r) {
      if (r && typeof r.l === 'number') { counts[id] = r; el.querySelector('.like .n').textContent = r.l; el.querySelector('.dis .n').textContent = r.d; }
    });
  });
  G.cards = { render: render };
})();
