/* All tests: search, exam filter and type filter. The filter state lives in the URL. */
(function () {
  'use strict';
  var G = window.GS, cat = null;
  var params = new URLSearchParams(location.search);
  var F = { cat: params.get('cat') || '', type: params.get('type') || '', q: params.get('q') || '' };

  function syncUrl() {
    var p = new URLSearchParams();
    if (F.cat) p.set('cat', F.cat); if (F.type) p.set('type', F.type); if (F.q) p.set('q', F.q);
    var s = p.toString();
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); } catch (e) {}
  }
  function chip(label, val, on, kind) {
    return '<button type="button" class="chip" data-' + kind + '="' + G.esc(val) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + G.esc(label) + '</button>';
  }
  function chips() {
    var cc = document.getElementById('catChips'), tc = document.getElementById('typeChips');
    cc.innerHTML = chip(G.t('all'), '', !F.cat, 'cat') + cat.categories.map(function (k) { return chip(G.pick(k.name), k.id, F.cat === k.id, 'cat'); }).join('');
    tc.innerHTML = chip(G.t('all'), '', !F.type, 'type') +
      [['full', G.t('full')], ['sectional', G.t('sectional')], ['practice', G.t('practice')], ['pyq', G.t('pyq')]].map(function (t) { return chip(t[1], t[0], F.type === t[0], 'type'); }).join('');
  }
  function matches(t) {
    if (F.cat && t.cat !== F.cat) return false;
    if (F.type && t.type !== F.type) return false;
    if (F.q) {
      var hay = (t.title.en + ' ' + (t.title.hi || '') + ' ' + t.exam + ' ' + G.catName(cat.categories, t.cat)).toLowerCase();
      var words = F.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) return false;
    }
    return true;
  }
  function list() {
    var box = document.getElementById('list'), empty = document.getElementById('empty');
    var items = cat.tests.filter(matches);
    empty.hidden = items.length > 0;
    if (!items.length) { box.innerHTML = ''; return; }
    G.cards.render(box, items, cat.categories);
  }
  function render() { chips(); list(); document.getElementById('q').value = F.q; }

  G.chrome('tests');
  document.getElementById('q').addEventListener('input', function (e) { F.q = e.target.value.trim(); syncUrl(); if (cat) list(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat],[data-type]');
    if (b && cat) { if (b.hasAttribute('data-cat')) F.cat = b.getAttribute('data-cat'); else F.type = b.getAttribute('data-type'); syncUrl(); render(); }
    if (e.target.id === 'clear') { F = { cat: '', type: '', q: '' }; syncUrl(); render(); }
  });
  document.addEventListener('gs:lang', function () { if (cat) render(); });
  G.loadCatalog().then(function (c) { cat = c; render(); }).catch(function () {
    var n = document.getElementById('loadErr'); n.hidden = false; n.textContent = G.t('load_err');
  });
})();
