/* blog.html and current-affairs.html: list published posts from the database. */
(function () {
  'use strict';
  var G = window.GS, box = document.getElementById('list'), kind = box.getAttribute('data-kind'), more = document.getElementById('more');
  var items = [], off = 0, q = '', PAGE = 12, done = false;

  function row(p, i) {
    var locale = G.lang === 'hi' ? 'hi-IN' : 'en-IN';
    if (kind === 'ca') {
      var d = new Date(p.date + 'T00:00:00');
      return '<button type="button" class="paper-card" style="--i:' + i + '" data-i="' + i + '"><span class="pc-mast">' + G.esc(G.t('paper_name')) + '</span><span class="pc-date"><b>' + d.getDate() + '</b>' + d.toLocaleDateString(locale, { month: 'short', year: 'numeric' }) + '</span><span class="pc-head">' + G.esc(G.pick(p.title)) + '</span><span class="pc-lines"><i></i><i></i><i></i><i></i></span></button>';
    }
    return '<a class="bcard" data-rv style="--i:' + (i % PAGE) + '" href="blog/' + encodeURIComponent(p.slug) + '">' + (p.img ? '<img src="api/img/' + p.img + '" alt="" loading="lazy">' : '') +
      '<div class="bc-body"><div class="bc-date">' + G.esc(new Date(p.date + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })) + '</div><h2 class="bc-title">' + G.esc(G.pick(p.title)) + '</h2>' +
      (G.pick(p.excerpt) ? '<p class="bc-ex">' + G.esc(G.pick(p.excerpt)) + '</p>' : '') + '<span class="bc-more">' + G.esc(G.t('blog_read')) + G.icon('right') + '</span></div></a>';
  }
  function draw() {
    box.innerHTML = items.length ? items.map(row).join('') : '<p class="blog-empty" style="grid-column:1/-1">' + G.esc(G.t(kind === 'ca' ? 'ca_empty' : 'blog_empty')) + '</p>';
    G.reveal(box); more.hidden = done || !items.length;
  }
  function load(reset) {
    if (reset) { items = []; off = 0; done = false; }
    G.api('posts?kind=' + kind + '&limit=' + PAGE + '&offset=' + off + (q ? '&q=' + encodeURIComponent(q) : '')).then(function (r) {
      items = items.concat(r.posts); off += r.posts.length; if (r.posts.length < PAGE) done = true; draw();
    }).catch(function () { done = true; draw(); });
  }
  G.chrome(kind === 'ca' ? 'ca' : 'blog');
  more.addEventListener('click', function () { load(false); });
  var s = document.getElementById('q'); if (s) { var t; s.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { q = s.value.trim(); load(true); }, 300); }); }
  if (kind === 'ca') box.addEventListener('click', function (e) { var b = e.target.closest('.paper-card'); if (b) G.paper.open(items, +b.getAttribute('data-i')); });
  document.addEventListener('gs:lang', draw);
  load(true);
})();
