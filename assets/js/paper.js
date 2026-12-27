/* Newspaper reader: opens a daily current-affairs edition as a newspaper page. */
(function () {
  'use strict';
  var G = window.GS, dlg = null, list = [], idx = 0, cache = {};

  function fmtDate(iso, long) {
    try { return new Date(iso + 'T00:00:00').toLocaleDateString(G.lang === 'hi' ? 'hi-IN' : 'en-IN', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short' }); } catch (e) { return iso || ''; }
  }
  function build() {
    dlg = document.createElement('dialog'); dlg.className = 'paper-dlg'; dlg.setAttribute('aria-label', 'Newspaper');
    dlg.innerHTML = '<div class="paper" id="paperSheet"><button type="button" class="p-close" id="pClose"></button>' +
      '<header class="mast"><div class="mast-top"><span id="pEd"></span><span id="pDate"></span></div><h2 class="mast-name" id="pName"></h2><p class="mast-tag" id="pTag"></p></header>' +
      '<div class="p-body"><aside class="eds"><h3 id="pPrevT"></h3><ul id="pEds"></ul></aside>' +
      '<article class="story" id="pStory"></article></div></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { document.body.style.overflow = ''; });
    dlg.querySelector('#pClose').onclick = function () { dlg.close(); };
    dlg.querySelector('#pEds').addEventListener('click', function (e) { var b = e.target.closest('button[data-i]'); if (b) show(+b.getAttribute('data-i'), true); });
    dlg.querySelector('#pStory').addEventListener('click', function (e) { var b = e.target.closest('[data-step]'); if (b) show(idx + (+b.getAttribute('data-step')), true); });
    document.addEventListener('gs:lang', function () { if (dlg.open) show(idx, false); });
  }
  function load(it) {
    if (it.body) return Promise.resolve(it);
    if (cache[it.slug]) return Promise.resolve(cache[it.slug]);
    return G.api('post/' + encodeURIComponent(it.slug)).then(function (p) { cache[it.slug] = p; return p; });
  }
  function show(i, turn) {
    if (i < 0 || i >= list.length) return;
    idx = i; var it = list[i];
    dlg.querySelector('#pClose').textContent = G.t('paper_close');
    dlg.querySelector('#pName').textContent = G.t('paper_name');
    dlg.querySelector('#pTag').textContent = G.t('paper_tag');
    dlg.querySelector('#pPrevT').textContent = G.t('paper_prev');
    dlg.querySelector('#pDate').textContent = fmtDate(it.date, true);
    dlg.querySelector('#pEd').textContent = G.t('paper_edition') + ' ' + (list.length - i);
    dlg.querySelector('#pEds').innerHTML = list.map(function (x, n) {
      return '<li><button type="button" data-i="' + n + '"' + (n === i ? ' aria-current="true"' : '') + '><b>' + G.esc(fmtDate(x.date)) + '</b><span>' + G.esc(G.pick(x.title)) + '</span></button></li>';
    }).join('');
    var st = dlg.querySelector('#pStory');
    st.innerHTML = '<p class="story-load">\u2026</p>';
    load(it).then(function (p) {
      if (idx !== i) return;
      var body = (p.body && (p.body[G.lang] || p.body.en || p.body.hi)) || '';
      var title = G.pick(p.title);
      st.innerHTML = '<h1 class="headline">' + G.esc(title) + '</h1>' +
        '<p class="byline">' + G.esc(fmtDate(p.date, true)) + (p.author ? ' \u00b7 ' + G.esc(p.author) : '') + (p.sample ? ' \u00b7 <em>' + G.t('ca_sample') + '</em>' : '') + '</p>' +
        (p.img ? '<figure class="p-fig"><img src="api/img/' + p.img + '" alt="' + G.esc((p.imgAlt && G.pick(p.imgAlt)) || title) + '"></figure>' : '') +
        '<div class="cols">' + body + '</div>' +
        (p.sample ? '<p class="p-note">' + G.esc(G.t('ca_sample_note')) + '</p>' : '') +
        '<div class="p-foot">' + (i < list.length - 1 ? '<button type="button" data-step="1">' + G.icon('left') + G.esc(fmtDate(list[i + 1].date)) + '</button>' : '<span></span>') +
        (p.slug ? '<a href="blog/' + encodeURIComponent(p.slug) + '">' + G.esc(G.t('paper_read')) + G.icon('right') + '</a>' : '') +
        (i > 0 ? '<button type="button" data-step="-1">' + G.esc(fmtDate(list[i - 1].date)) + G.icon('right') + '</button>' : '<span></span>') + '</div>';
      st.scrollTop = 0;
    }).catch(function () { st.innerHTML = '<p class="notice">' + G.esc(G.t('load_err')) + '</p>'; });
    if (turn) { st.classList.remove('turn'); void st.offsetWidth; st.classList.add('turn'); }
  }
  G.paper = {
    open: function (items, i) {
      if (!dlg) build();
      list = items; document.body.style.overflow = 'hidden';
      var sheet = dlg.querySelector('#paperSheet'); sheet.classList.remove('unfold'); void sheet.offsetWidth; sheet.classList.add('unfold');
      if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
      show(i || 0, false);
    }
  };
})();
