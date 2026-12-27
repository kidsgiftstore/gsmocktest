/* Admin: login, navigation, dashboard, hero slides, exam categories. */
(function () {
  'use strict';
  var A = window.A, h = A.h, app = document.getElementById('app');

  function loginView(msg) {
    app.innerHTML = '';
    var u = h('input', { class: 'inp', type: 'text', autocomplete: 'username', required: true }), p = h('input', { class: 'inp', type: 'password', autocomplete: 'current-password', required: true }), err = h('p', { class: 'err', role: 'alert' }, msg || '');
    var f = h('form', { class: 'login card', onsubmit: function (e) {
      e.preventDefault(); err.textContent = '';
      A.api('POST', 'login', { user: u.value.trim(), pass: p.value }).then(start).catch(function (x) { err.textContent = x.message; });
    } }, h('img', { src: 'assets/img/logo.png', alt: 'GS Mock Test', width: 96 }), h('h1', null, 'Admin login'), h('div', { class: 'f' }, h('label', { class: 'lbl' }, 'Username'), u), h('div', { class: 'f' }, h('label', { class: 'lbl' }, 'Password'), p), err, h('button', { class: 'btn', type: 'submit' }, 'Log in'));
    app.appendChild(h('div', { class: 'login-wrap' }, f)); u.focus();
  }
  A.onLogout = function () { loginView('Please log in again.'); };

  var NAV = [['dashboard', 'Dashboard'], ['tests', 'Model papers'], ['blog', 'Blog posts'], ['ca', 'Daily current affairs'], ['hero', 'Hero slides'], ['cats', 'Exam categories']];
  function shell() {
    app.innerHTML = '';
    var main = h('main', { class: 'content', id: 'content' });
    var nav = h('nav', { class: 'sidenav' }, h('a', { class: 'brand', href: 'index.html', target: '_blank', rel: 'noopener', 'aria-label': 'Open website' }, h('img', { src: 'assets/img/logo.png', alt: 'GS Mock Test', height: 44 })),
      NAV.map(function (n) { return h('a', { href: '#/' + n[0], 'data-n': n[0] }, n[1]); }),
      h('div', { class: 'grow' }), h('a', { href: 'index.html', target: '_blank', rel: 'noopener' }, 'Open website'),
      h('button', { class: 'lnk', type: 'button', onclick: function () { A.api('POST', 'logout').then(function () { loginView(); }); } }, 'Log out'));
    app.appendChild(h('div', { class: 'shell' }, nav, main));
    return main;
  }
  function route() {
    var main = document.getElementById('content'); if (!main) return;
    var p = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/'), cur = p[0] === 'post' ? (A.curKind === 'ca' ? 'ca' : 'blog') : p[0] === 'test' ? 'tests' : p[0];
    Array.prototype.forEach.call(document.querySelectorAll('.sidenav [data-n]'), function (a) { a.setAttribute('aria-current', a.dataset.n === cur ? 'page' : 'false'); });
    main.scrollTop = 0; window.scrollTo(0, 0);
    if (p[0] === 'tests') A.testList(main); else if (p[0] === 'test') A.testEditor(main, p[1] || 'new');
    else if (p[0] === 'blog') { A.curKind = 'blog'; A.postList(main, 'blog'); } else if (p[0] === 'ca') { A.curKind = 'ca'; A.postList(main, 'ca'); }
    else if (p[0] === 'post') { if (p[1] === 'new') { A.curKind = p[2] === 'ca' ? 'ca' : 'blog'; A.postEditor(main, 'new', A.curKind); } else A.postEditor(main, p[1], A.curKind || 'blog'); }
    else if (p[0] === 'hero') heroView(main); else if (p[0] === 'cats') catsView(main); else dashboard(main);
  }

  function dashboard(root) {
    root.innerHTML = '';
    var stats = h('div', { class: 'stats' });
    root.appendChild(h('h1', null, 'Welcome'));
    root.appendChild(stats);
    root.appendChild(h('div', { class: 'card' }, h('h3', null, 'Quick start'), h('ul', { class: 'tips' },
      h('li', null, h('b', null, 'Model paper: '), 'Model papers \u2192 New paper. Paste questions or type them. Write in Hindi or English, the other language is filled in automatically.'),
      h('li', null, h('b', null, 'Blog: '), 'Blog posts \u2192 New post. Paste the whole article from ChatGPT or any AI tool. Headings, bullet points, links, tables and the FAQ section are applied automatically.'),
      h('li', null, h('b', null, 'Daily current affairs: '), 'One edition each day. It shows up on the home page as a newspaper.'),
      h('li', null, h('b', null, 'Hero slides: '), 'Add banner images that rotate with the exam covers on the home page.'))));
    Promise.all([A.api('GET', 'admin/tests'), A.api('GET', 'admin/posts?kind=blog'), A.api('GET', 'admin/posts?kind=ca')]).then(function (r) {
      [['Papers', r[0].tests.length, '#/tests'], ['Blog posts', r[1].posts.length, '#/blog'], ['CA editions', r[2].posts.length, '#/ca']].forEach(function (s) { stats.appendChild(h('a', { class: 'stat', href: s[2] }, h('b', null, s[1]), h('span', null, s[0]))); });
    }).catch(function (e) { A.toast(e.message, true); });
    if (!A.ai) root.appendChild(h('div', { class: 'card warn' }, h('b', null, 'Auto-translate is off. '), 'In Cloudflare Pages: Settings \u2192 Bindings \u2192 add "Workers AI" with the variable name AI, then redeploy.'));
  }

  function heroView(root) {
    root.innerHTML = ''; var slides = [], box = h('div', null);
    var save = h('button', { class: 'btn', type: 'button' }, 'Save slides');
    root.appendChild(h('div', { class: 'row between' }, h('h1', null, 'Hero slides'), save));
    root.appendChild(h('p', { class: 'muted' }, 'These images rotate on the home page hero together with the exam covers. Best size: 1200 \u00d7 800 (3:2). Add a link to make the button open a page.'));
    root.appendChild(box);
    var add = h('button', { class: 'btn ghost', type: 'button', onclick: function () { slides.push({ img: null, title: {}, sub: {}, btn: {}, link: '' }); render(); } }, '+ Add slide');
    root.appendChild(add);
    function render() {
      box.innerHTML = '';
      slides.forEach(function (s, i) {
        var im = A.imageField({ label: 'Upload image', maxW: 1600, onChange: function (v) { s.img = v; } }); im.set(s.img);
        var t = A.pair({ label: 'Title' }), sub = A.pair({ label: 'Small text' }), bt = A.pair({ label: 'Button text' }), link = h('input', { class: 'inp', type: 'text', placeholder: 'tests.html or https://\u2026', value: s.link || '' });
        t.set(s.title); sub.set(s.sub); bt.set(s.btn);
        [t, sub, bt].forEach(function (p, k) { var key = ['title', 'sub', 'btn'][k]; ['en', 'hi'].forEach(function (l) { p[l].addEventListener('input', function () { s[key][l] = p[l].value; }); }); });
        link.addEventListener('input', function () { s.link = link.value; });
        var mv = function (d) { var j = i + d; if (j < 0 || j >= slides.length) return; var x = slides[i]; slides[i] = slides[j]; slides[j] = x; render(); };
        box.appendChild(h('div', { class: 'card' }, h('div', { class: 'row between' }, h('b', null, 'Slide ' + (i + 1)), h('div', { class: 'row' }, h('button', { class: 'lnk', type: 'button', onclick: function () { mv(-1); } }, '\u2191'), h('button', { class: 'lnk', type: 'button', onclick: function () { mv(1); } }, '\u2193'), h('button', { class: 'lnk danger', type: 'button', onclick: function () { slides.splice(i, 1); render(); } }, 'Remove'))), im.el, t.el, sub.el, bt.el, h('div', { class: 'f' }, h('label', { class: 'lbl' }, 'Button link'), link)));
      });
      if (!slides.length) box.appendChild(h('p', { class: 'muted' }, 'No slides yet. Only the exam covers are shown.'));
    }
    save.onclick = function () {
      save.disabled = true;
      Promise.all(slides.map(function (s) { return Promise.all(['title', 'sub', 'btn'].map(function (k) { return A.fillPair(s[k]).then(function (v) { s[k] = v; }); })); }))
        .then(function () { return A.api('PUT', 'admin/hero', { hero: slides }); }).then(function () { A.toast('Saved'); render(); })
        .catch(function (e) { A.toast(e.message, true); }).then(function () { save.disabled = false; });
    };
    A.api('GET', 'admin/hero').then(function (r) { slides = r.hero || []; render(); }).catch(function (e) { A.toast(e.message, true); });
  }

  function catsView(root) {
    root.innerHTML = ''; var list = [], box = h('div', null), save = h('button', { class: 'btn', type: 'button' }, 'Save categories');
    root.appendChild(h('div', { class: 'row between' }, h('h1', null, 'Exam categories'), save));
    root.appendChild(h('p', { class: 'muted' }, 'These control the Exams menu, the hero covers, filters and cards. In "Exams" write one exam per line (or separate with commas).'));
    root.appendChild(box);
    root.appendChild(h('button', { class: 'btn ghost', type: 'button', onclick: function () { list.push({ id: '', icon: '', color: '#4d5560', name: {}, exams: '', desc: {} }); render(); } }, '+ Add category'));
    function render() {
      box.innerHTML = '';
      list.forEach(function (k, i) {
        var nm = A.pair({ label: 'Category name' }); nm.set(k.name); ['en', 'hi'].forEach(function (l) { nm[l].addEventListener('input', function () { k.name[l] = nm[l].value; }); });
        var code = h('input', { class: 'inp', type: 'text', maxlength: 6, value: k.icon || '', placeholder: 'SSC', oninput: function () { k.icon = code.value; } });
        var col = h('input', { class: 'inp color', type: 'color', value: k.color || '#4d5560', oninput: function () { k.color = col.value; } });
        var ex = h('textarea', { class: 'inp', rows: 4, oninput: function () { k.exams = ex.value; } }); ex.value = String(k.exams || '').split(' \u00b7 ').join('\n');
        var mv = function (d) { var j = i + d; if (j < 0 || j >= list.length) return; var x = list[i]; list[i] = list[j]; list[j] = x; render(); };
        box.appendChild(h('div', { class: 'card' }, h('div', { class: 'row between' }, h('b', null, (k.name.en || k.name.hi || 'New category')), h('div', { class: 'row' }, h('button', { class: 'lnk', type: 'button', onclick: function () { mv(-1); } }, '\u2191'), h('button', { class: 'lnk', type: 'button', onclick: function () { mv(1); } }, '\u2193'), h('button', { class: 'lnk danger', type: 'button', onclick: function () { list.splice(i, 1); render(); } }, 'Remove'))), nm.el,
          h('div', { class: 'grid3' }, h('div', { class: 'f' }, h('label', { class: 'lbl' }, 'Short code (on covers)'), code), h('div', { class: 'f' }, h('label', { class: 'lbl' }, 'Cover colour'), col)), h('div', { class: 'f' }, h('label', { class: 'lbl' }, 'Exams'), ex)));
      });
    }
    save.onclick = function () {
      save.disabled = true;
      Promise.all(list.map(function (k) { return A.fillPair(k.name).then(function (v) { k.name = v; }); }))
        .then(function () { return A.api('PUT', 'admin/categories', { categories: list.map(function (k) { return { id: k.id || A.slug(k.name.en), icon: k.icon, color: k.color, name: k.name, exams: String(k.exams).replace(/\n/g, ' \u00b7 '), desc: k.desc || {} }; }) }); })
        .then(function () { return loadCats(); }).then(function () { A.toast('Saved. The website menu is updated.'); })
        .catch(function (e) { A.toast(e.message, true); }).then(function () { save.disabled = false; });
    };
    A.api('GET', 'admin/categories').then(function (r) {
      if (r.categories.length) { list = r.categories; render(); return; }
      return fetch('data/categories.json').then(function (x) { return x.json(); }).then(function (j) { list = j.categories; render(); A.toast('Showing the built-in list. Change it and save to customize.'); });
    }).catch(function (e) { A.toast(e.message, true); });
  }

  function loadCats() {
    return A.api('GET', 'admin/categories').then(function (r) { if (r.categories.length) { A.cats = r.categories; return; } return fetch('data/categories.json').then(function (x) { return x.json(); }).then(function (j) { A.cats = j.categories; }); });
  }
  function start() {
    A.api('GET', 'admin/me').then(function (me) { A.ai = !!me.ai; return loadCats(); }).then(function () { shell(); route(); }).catch(function () { loginView(); });
  }
  window.addEventListener('hashchange', route);
  start();
})();
