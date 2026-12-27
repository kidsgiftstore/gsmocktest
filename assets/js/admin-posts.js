/* Admin: blog posts and daily current-affairs editor with SEO tools. */
(function () {
  'use strict';
  var A = window.A, h = A.h;
  var F = function (label, el, hint) { return h('div', { class: 'f' }, h('label', { class: 'lbl' }, label), el, hint ? h('p', { class: 'hint' }, hint) : null); };

  /* ---------- list ---------- */
  A.postList = function (root, kind) {
    var title = kind === 'ca' ? 'Daily current affairs' : 'Blog posts';
    root.innerHTML = '';
    var tbody = h('tbody', null);
    root.appendChild(h('div', { class: 'row between' }, h('h1', null, title), h('a', { class: 'btn', href: '#/post/new/' + kind }, '+ New ' + (kind === 'ca' ? 'edition' : 'post'))));
    root.appendChild(h('div', { class: 'card' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, 'Title'), h('th', null, 'Date'), h('th', null, 'Status'), h('th', null, ''))), tbody)));
    A.api('GET', 'admin/posts?kind=' + kind).then(function (r) {
      if (!r.posts.length) { tbody.appendChild(h('tr', null, h('td', { colspan: 4, class: 'muted' }, 'Nothing here yet. Click "New" to write the first one.'))); return; }
      r.posts.forEach(function (p) {
        tbody.appendChild(h('tr', null,
          h('td', null, h('a', { href: '#/post/' + p.id }, p.title.en || p.title.hi), p.title.hi && p.title.en ? h('div', { class: 'muted small' }, p.title.hi) : null),
          h('td', null, p.date || ''), h('td', null, h('span', { class: 'pill ' + p.status }, p.status)),
          h('td', { class: 'acts' }, p.status === 'published' ? h('a', { href: 'blog/' + encodeURIComponent(p.slug), target: '_blank', rel: 'noopener' }, 'View') : null,
            h('button', { class: 'lnk danger', type: 'button', onclick: function () { if (confirm('Delete this ' + (kind === 'ca' ? 'edition' : 'post') + '?')) A.api('DELETE', 'admin/post/' + p.id).then(function () { A.postList(root, kind); }).catch(function (e) { A.toast(e.message, true); }); } }, 'Delete'))));
      });
    }).catch(function (e) { A.toast(e.message, true); });
  };

  /* ---------- editor ---------- */
  A.postEditor = function (root, idOrNew, kind) {
    var id = idOrNew === 'new' ? null : +idOrNew, slugTouched = false, titleTouched = false, active = 'en', faq = { en: [], hi: [] };
    root.innerHTML = '';
    var title = A.pair({ label: 'Title', max: 250, onInput: function () { titleTouched = true; refresh(); } });
    var excerpt = A.pair({ label: 'Short summary (shown on cards)', area: true, rows: 2, max: 500 });
    var body = { en: A.rich({ lang: 'en', label: 'English content', onChange: A.debounce(function () { refresh(); }, 300), onPaste: function () { pulled('en'); } }), hi: A.rich({ lang: 'hi', label: 'Hindi content', onChange: A.debounce(function () { refresh(); }, 300), onPaste: function () { pulled('hi'); } }) };
    var faqBox = { en: h('div', { class: 'faqs' }), hi: h('div', { class: 'faqs' }) };
    var metaT = A.pair({ label: 'SEO title', max: 120, onInput: function () { refresh(); } }), metaD = A.pair({ label: 'SEO description', area: true, rows: 2, max: 320, onInput: function () { refresh(); } });
    var alt = A.pair({ label: 'Image alt text', max: 200, onInput: function () { refresh(); } });
    var slug = h('input', { class: 'inp', type: 'text', placeholder: 'auto from English title', oninput: function () { slugTouched = true; refresh(); } });
    var kw = h('input', { class: 'inp', type: 'text', placeholder: 'e.g. ssc cgl syllabus', oninput: refresh });
    var canon = h('input', { class: 'inp', type: 'url', placeholder: 'https://\u2026 (only if this is a copy of another page)' });
    var noidx = h('input', { type: 'checkbox' });
    var status = h('select', { class: 'inp' }, h('option', { value: 'draft' }, 'Draft'), h('option', { value: 'published' }, 'Published'));
    var date = h('input', { class: 'inp', type: 'date', value: A.today(), onchange: function () { dateTitle(); } });
    var cat = h('select', { class: 'inp' }, h('option', { value: '' }, 'General'), A.cats.map(function (k) { return h('option', { value: k.id }, (k.name && (k.name.en || k.name.hi)) || k.id); }));
    var tags = h('input', { class: 'inp', type: 'text', placeholder: 'comma separated, e.g. ssc, cgl, tips' });
    var author = h('input', { class: 'inp', type: 'text', placeholder: 'Author name', value: 'GS Mock Test' });
    var img = A.imageField({ label: 'Upload featured image', maxW: 1200, onChange: function () { refresh(); } });
    var score = h('div', { class: 'score' }), checks = h('ul', { class: 'checks' }), serp = h('div', { class: 'serp' });
    var saveBtn = h('button', { class: 'btn ghost', type: 'button' }, 'Save draft'), pubBtn = h('button', { class: 'btn', type: 'button' }, 'Publish'), viewLink = h('a', { class: 'lnk', target: '_blank', rel: 'noopener', hidden: true }, 'View page');
    var tabs = h('div', { class: 'tabs', role: 'tablist' });
    var trBtn = h('button', { class: 'btn ghost small', type: 'button' }, '');
    var autoCb = h('input', { type: 'checkbox', checked: A.auto || null, onchange: function () { A.auto = autoCb.checked; localStorage.setItem('gs_auto', A.auto ? '1' : '0'); } });

    function renderFaq(l) {
      var box = faqBox[l]; box.innerHTML = '';
      faq[l].forEach(function (f, i) {
        var q = h('input', { class: 'inp', type: 'text', value: f.q, placeholder: 'Question', oninput: function () { f.q = q.value; refresh(); } });
        var ed = A.rich({ mini: true, lang: l, label: 'Answer', onChange: function () { f.a = ed.get(); refresh(); } }); ed.set(f.a);
        box.appendChild(h('div', { class: 'faq-i' }, h('div', { class: 'row' }, q, h('button', { class: 'lnk danger', type: 'button', onclick: function () { faq[l].splice(i, 1); renderFaq(l); refresh(); } }, 'Remove')), ed.el));
      });
      box.appendChild(h('button', { class: 'btn ghost small', type: 'button', onclick: function () { faq[l].push({ q: '', a: '' }); renderFaq(l); } }, '+ Add question'));
    }
    function pulled(l) {
      var r = A.extractFaq(body[l].get());
      if (r.faq.length) { body[l].set(r.html); faq[l] = r.faq; renderFaq(l); A.toast(r.faq.length + ' FAQ items moved to the FAQ box (for Google FAQ results).'); }
      /* a pasted article usually starts with its own title: use it as the title and remove the duplicate heading */
      var cur = body[l].get(), m = /^<h2>([\s\S]*?)<\/h2>/.exec(cur);
      if (m && (cur.match(/<h2>/g) || []).length >= 2) {
        var t = A.text(m[1]), have = title.get()[l];
        if (!have) { title[l].value = t; title[l].dispatchEvent(new Event('blur')); titleTouched = true; }
        if (!have || have.toLowerCase() === t.toLowerCase()) body[l].set(cur.replace(/^<h2>[\s\S]*?<\/h2>/, ''));
      }
      refresh();
    }
    function dateTitle() {
      if (kind !== 'ca' || titleTouched) return;
      var d = new Date(date.value + 'T00:00:00');
      title.set({ en: 'Daily Current Affairs \u2013 ' + d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), hi: 'डेली करेंट अफेयर्स \u2013 ' + d.toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' }) });
      if (!slugTouched) refresh();
    }
    function setTab(l) {
      active = l;
      ['en', 'hi'].forEach(function (x) { body[x].el.hidden = x !== l; faqBox[x].hidden = x !== l; });
      Array.prototype.forEach.call(tabs.querySelectorAll('button'), function (b) { b.setAttribute('aria-selected', b.dataset.l === l ? 'true' : 'false'); });
      trBtn.textContent = l === 'en' ? 'Translate English \u2192 Hindi' : 'Translate Hindi \u2192 English';
      refresh();
    }
    ['en', 'hi'].forEach(function (l) { tabs.appendChild(h('button', { type: 'button', role: 'tab', 'data-l': l, onclick: function () { setTab(l); } }, l === 'en' ? 'English' : 'हिन्दी')); });
    trBtn.onclick = function () { translateSide(active).catch(function (e) { A.toast(e.message, true); }); };

    /* translate one language into the other (only fills what is empty unless the other side is empty entirely) */
    function translateSide(from) {
      var to = A.other(from); trBtn.disabled = true; trBtn.textContent = 'Translating\u2026';
      var jobs = [];
      var bf = body[from].get(), bt = body[to].get();
      if (bf && !A.text(bt)) jobs.push(A.translateHtml(bf, to).then(function (x) { body[to].set(x); }));
      if (faq[from].length && !faq[to].length) jobs.push(Promise.all(faq[from].map(function (f) { return Promise.all([A.translate([f.q], to), A.translateHtml(f.a, to)]).then(function (r) { return { q: r[0][0], a: r[1] }; }); })).then(function (l) { faq[to] = l; renderFaq(to); }));
      [title, excerpt, metaT, metaD, alt].forEach(function (p) { var v = p.get(); if (v[from] && !v[to]) jobs.push(A.translate([v[from]], to).then(function (r) { p[to].value = r[0]; })); });
      return Promise.all(jobs).then(function () { refresh(); A.toast('Done. Please read the translation once before publishing.'); }).then(function () { trBtn.disabled = false; setTab(active); }, function (e) { trBtn.disabled = false; setTab(active); throw e; });
    }

    /* ---------- SEO checks ---------- */
    function seo() {
      var l = active, t = title.get()[l] || title.get().en || title.get().hi, mt = metaT.get()[l] || t, md = metaD.get()[l] || excerpt.get()[l] || '';
      var html = body[l].get(), tx = A.text(html), words = tx ? tx.split(/\s+/).length : 0, k = kw.value.trim().toLowerCase();
      var box = document.createElement('div'); box.innerHTML = html;
      var h2 = Array.prototype.map.call(box.querySelectorAll('h2'), function (x) { return x.textContent.toLowerCase(); });
      var links = Array.prototype.map.call(box.querySelectorAll('a[href]'), function (a) { return a.getAttribute('href'); });
      var ext = links.filter(function (u) { return /^https?:/i.test(u) && u.indexOf(location.host) < 0; }).length, inn = links.length - ext;
      var imgs = box.querySelectorAll('img'), noalt = Array.prototype.filter.call(imgs, function (i) { return !i.getAttribute('alt'); }).length;
      var first = tx.split(/\s+/).slice(0, 100).join(' ').toLowerCase(), dens = k && words ? (tx.toLowerCase().split(k).length - 1) * k.split(/\s+/).length / words * 100 : 0;
      var sl = (slug.value || A.slug(title.get().en || t)).toLowerCase(), list = [];
      var add = function (s, msg) { list.push({ s: s, m: msg }); };
      add(mt.length >= 30 && mt.length <= 60 ? 'good' : mt.length ? 'warn' : 'bad', 'SEO title is ' + mt.length + ' characters (best 30\u201360)');
      add(md.length >= 120 && md.length <= 160 ? 'good' : md.length ? 'warn' : 'bad', 'SEO description is ' + md.length + ' characters (best 120\u2013160)');
      if (!k) add('warn', 'Set a focus keyword to run the keyword checks');
      else {
        add(mt.toLowerCase().indexOf(k) >= 0 ? 'good' : 'bad', 'Focus keyword is in the SEO title');
        add(md.toLowerCase().indexOf(k) >= 0 ? 'good' : 'warn', 'Focus keyword is in the SEO description');
        add(sl.indexOf(A.slug(k)) >= 0 ? 'good' : 'warn', 'Focus keyword is in the URL');
        add(first.indexOf(k) >= 0 ? 'good' : 'warn', 'Focus keyword is in the first 100 words');
        add(h2.some(function (x) { return x.indexOf(k) >= 0; }) ? 'good' : 'warn', 'Focus keyword is in a heading (H2)');
        add(dens >= .4 && dens <= 3 ? 'good' : 'warn', 'Keyword density ' + dens.toFixed(1) + '% (best 0.5\u20133%)');
      }
      add(words >= 600 ? 'good' : words >= 300 ? 'warn' : 'bad', words + ' words (600+ is best for blog articles)');
      add(h2.length >= 2 ? 'good' : 'warn', h2.length + ' H2 headings (use at least 2)');
      add(box.querySelector('ul,ol') ? 'good' : 'warn', 'Has a bullet or numbered list');
      add(inn ? 'good' : 'warn', inn + ' internal link(s) (link to your tests or other posts)');
      add(ext ? 'good' : 'warn', ext + ' external link(s)');
      add(img.get() ? 'good' : 'warn', 'Featured image is set');
      add(img.get() && (alt.get()[l] || alt.get().en) ? 'good' : img.get() ? 'warn' : 'warn', 'Featured image has alt text');
      if (imgs.length) add(noalt ? 'warn' : 'good', noalt ? noalt + ' image(s) in the article have no alt text' : 'All article images have alt text');
      add(faq[l].length >= 2 ? 'good' : 'warn', faq[l].length + ' FAQ item(s) (FAQ helps get rich results)');
      return { list: list, t: mt, d: md, slug: sl };
    }
    function refresh() {
      if (!checks) return;
      var r = seo(), pts = r.list.reduce(function (a, c) { return a + (c.s === 'good' ? 1 : c.s === 'warn' ? .5 : 0); }, 0), pc = Math.round(100 * pts / r.list.length);
      score.innerHTML = '<b class="' + (pc >= 80 ? 'good' : pc >= 55 ? 'warn' : 'bad') + '">' + pc + '</b><span>SEO score (' + (active === 'en' ? 'English' : 'हिन्दी') + ')</span>';
      checks.innerHTML = r.list.map(function (c) { return '<li class="' + c.s + '">' + A.esc(c.m) + '</li>'; }).join('');
      serp.innerHTML = '<div class="s-t">' + A.esc((r.t || 'Title').slice(0, 62)) + '</div><div class="s-u">' + A.esc(location.origin + '/blog/' + r.slug) + '</div><div class="s-d">' + A.esc((r.d || 'Description').slice(0, 165)) + '</div>';
      if (!slugTouched) slug.value = A.slug(title.get().en || '') || (kind === 'ca' ? 'current-affairs-' + date.value : '');
    }

    /* ---------- fill every empty language side before saving ---------- */
    function fillMissing() {
      var jobs = [];
      ['en', 'hi'].forEach(function (l) {
        var b = body[l].get(), e = excerpt.get();
        if (!e[l] && A.text(b)) excerpt[l].value = A.text(b).slice(0, 155);
        var r = A.extractFaq(b); if (r.faq.length) { body[l].set(r.html); faq[l] = r.faq; renderFaq(l); }
      });
      if (!A.auto) return Promise.resolve();
      var bothT = title.get(); if (!bothT.en && !bothT.hi) return Promise.resolve();
      ['en', 'hi'].forEach(function (from) {
        var to = A.other(from);
        if (A.text(body[from].get()) && !A.text(body[to].get())) jobs.push(A.translateHtml(body[from].get(), to).then(function (x) { body[to].set(x); }));
        if (faq[from].length && !faq[to].length) jobs.push(Promise.all(faq[from].filter(function (f) { return f.q; }).map(function (f) { return Promise.all([A.translate([f.q], to), A.translateHtml(f.a, to)]).then(function (r) { return { q: r[0][0], a: r[1] }; }); })).then(function (l) { faq[to] = l; renderFaq(to); }));
        [title, excerpt, metaT, metaD, alt].forEach(function (p) { var v = p.get(); if (v[from] && !v[to]) jobs.push(A.translate([v[from]], to).then(function (r) { p[to].value = r[0]; })); });
      });
      return Promise.all(jobs);
    }
    function save(st) {
      var btns = [saveBtn, pubBtn]; btns.forEach(function (b) { b.disabled = true; });
      var label = pubBtn.textContent; pubBtn.textContent = 'Saving\u2026';
      fillMissing().then(function () {
        if (!slugTouched) slug.value = A.slug(title.get().en || '') || (kind === 'ca' ? 'current-affairs-' + date.value : A.slug(title.get().hi));
        var f = { en: faq.en.filter(function (x) { return x.q && A.text(x.a); }), hi: faq.hi.filter(function (x) { return x.q && A.text(x.a); }) };
        var payload = { id: id, kind: kind, status: st, date: date.value, slug: slug.value, cat: cat.value, title: title.get(), excerpt: excerpt.get(), body: { en: body.en.get(), hi: body.hi.get() }, faq: f, img: img.get(), imgAlt: alt.get(), tags: tags.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean), author: author.value.trim(), seo: { title: metaT.get(), desc: metaD.get(), kw: kw.value.trim(), canonical: canon.value.trim(), noindex: noidx.checked } };
        return A.api('PUT', 'admin/post', payload);
      }).then(function (r) {
        id = r.id; status.value = st; slug.value = r.slug; slugTouched = true;
        A.toast(st === 'published' ? 'Published' : 'Draft saved');
        viewLink.hidden = st !== 'published'; viewLink.href = 'blog/' + encodeURIComponent(r.slug);
        if (location.hash.indexOf('/new/') > 0) history.replaceState(null, '', '#/post/' + id);
        pubBtn.textContent = 'Update';
      }).catch(function (e) { A.toast(e.message, true); pubBtn.textContent = label; }).then(function () { btns.forEach(function (b) { b.disabled = false; }); });
    }
    saveBtn.onclick = function () { save('draft'); }; pubBtn.onclick = function () { save('published'); };

    var main = h('div', { class: 'main' },
      h('div', { class: 'card' }, title.el, excerpt.el),
      h('div', { class: 'card' }, h('div', { class: 'row between' }, tabs, trBtn), body.en.el, body.hi.el, h('h3', null, 'FAQ'), h('p', { class: 'hint' }, 'Paste a full article that has an "FAQ" section: the questions and answers move here automatically.'), faqBox.en, faqBox.hi),
      h('div', { class: 'card' }, h('h3', null, 'SEO settings'), metaT.el, metaD.el, alt.el, h('div', { class: 'two' }, F('Focus keyword', kw), F('URL slug', slug)), F('Canonical URL (optional)', canon), h('label', { class: 'chk' }, noidx, ' Hide from Google (noindex)')));
    var side = h('div', { class: 'side' },
      h('div', { class: 'card' }, h('div', { class: 'row' }, saveBtn, pubBtn), h('div', { class: 'row' }, F('Status', status), F('Date', date)), viewLink,
        h('label', { class: 'chk' }, autoCb, ' Auto-translate Hindi \u2194 English'), h('p', { class: 'hint' }, 'Type in one language only. The other language is filled in automatically when you save.')),
      h('div', { class: 'card' }, h('h3', null, 'Featured image'), img.el),
      kind === 'blog' ? h('div', { class: 'card' }, F('Category', cat), F('Tags', tags), F('Author', author)) : h('div', { class: 'card' }, F('Author', author)),
      h('div', { class: 'card' }, score, serp, checks));
    root.appendChild(h('div', { class: 'row between' }, h('h1', null, (id ? 'Edit ' : 'New ') + (kind === 'ca' ? 'current affairs edition' : 'blog post')), h('a', { class: 'lnk', href: '#/' + (kind === 'ca' ? 'ca' : 'blog') }, '\u2190 Back to list')));
    root.appendChild(h('div', { class: 'editor' }, main, side));
    renderFaq('en'); renderFaq('hi'); setTab('en');

    if (id) {
      A.api('GET', 'admin/post/' + id).then(function (p) {
        kind = p.kind; title.set(p.title); excerpt.set(p.excerpt); body.en.set(p.body.en); body.hi.set(p.body.hi); faq = { en: p.faq.en || [], hi: p.faq.hi || [] }; renderFaq('en'); renderFaq('hi');
        metaT.set(p.seo.title); metaD.set(p.seo.desc); alt.set(p.imgAlt); kw.value = p.seo.kw || ''; canon.value = p.seo.canonical || ''; noidx.checked = !!p.seo.noindex;
        slug.value = p.slug; slugTouched = true; status.value = p.status; date.value = p.date || A.today(); cat.value = p.cat || ''; tags.value = (p.tags || []).join(', '); author.value = p.author || ''; img.set(p.img); titleTouched = true;
        viewLink.hidden = p.status !== 'published'; viewLink.href = 'blog/' + encodeURIComponent(p.slug); pubBtn.textContent = p.status === 'published' ? 'Update' : 'Publish'; setTab(active);
      }).catch(function (e) { A.toast(e.message, true); });
    } else dateTitle();
  };
})();
