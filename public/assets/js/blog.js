/* Blog list (blog.html) and single post (blog.html?p=id). */
(function () {
  'use strict';
  var G = window.GS, posts = null, id = new URLSearchParams(location.search).get('p');
  function fmt(d) { try { return new Date(d + 'T00:00:00').toLocaleDateString(G.lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } }
  G.blogBody = function (txt) {
    var out = '', blocks = String(txt || '').split(/\n\s*\n/);
    blocks.forEach(function (b) {
      b = b.trim(); if (!b) return;
      if (b.indexOf('## ') === 0) out += '<h2>' + G.esc(b.slice(3)) + '</h2>';
      else if (b.split('\n').every(function (l) { return l.indexOf('- ') === 0; })) out += '<ul>' + b.split('\n').map(function (l) { return '<li>' + G.esc(l.slice(2)) + '</li>'; }).join('') + '</ul>';
      else out += '<p>' + G.esc(b).replace(/\n/g, '<br>') + '</p>';
    });
    return out;
  };
  G.postCard = function (p) {
    return '<a class="bcard" href="blog.html?p=' + encodeURIComponent(p.id) + '"><span class="badge hot">' + G.esc(p.cat) + '</span><h3>' + G.esc(G.pick(p.title)) + '</h3><p>' + G.esc(G.pick(p.excerpt)) + '</p><small>' + fmt(p.date) + ' · ' + G.t('blog_read') + ' &rarr;</small></a>';
  };
  function render() {
    if (!posts) return;
    var root = document.getElementById('blogRoot'), p = null;
    posts.forEach(function (x) { if (x.id === id) p = x; });
    if (id && p) {
      document.title = G.pick(p.title) + ' - GS Mock Test';
      root.innerHTML = '<div class="crumbs"><a href="blog.html">' + G.t('blog_back') + '</a></div><article class="post"><span class="badge hot">' + G.esc(p.cat) + '</span><h1>' + G.esc(G.pick(p.title)) + '</h1><p class="pdate">' + fmt(p.date) + '</p><div class="prose" style="padding:0">' + G.blogBody(G.pick(p.body)) + '</div></article>';
      return;
    }
    root.innerHTML = '<div class="page-head"><h1>' + G.t('blog_h') + '</h1><p>' + G.t('blog_p') + '</p></div>' + (posts.length ? '<div class="bgrid">' + posts.map(G.postCard).join('') + '</div>' : '<p class="empty">' + G.t('blog_none') + '</p>');
  }
  if (!document.getElementById('blogRoot')) return;
  G.chrome('blog');
  document.addEventListener('gs:lang', render);
  G.fetchJSON('data/blog.json').then(function (d) { posts = d.posts; render(); }).catch(function () { G.fail(); });
})();
