/* Admin dashboard: login, list, create, edit and delete tests and blog posts through the Worker API. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var slug = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); };
  var S = { secs: [] }, cats = [], exams = [], DATA = { tests: [], posts: [] }, editingId = null, editingPost = null;

  function toast(t, err) { var n = $('toast'); n.textContent = t; n.className = 'toast' + (err ? ' err' : ''); n.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { n.hidden = true; }, 3800); }
  function say(id, text, err) { var n = $(id); n.hidden = !text; n.textContent = text || ''; n.className = 'info' + (err ? ' err' : ''); }
  function api(method, path, body) {
    return fetch(path, { method: method, credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 401 && path.indexOf('/api/login') < 0) { showLogin(); throw new Error(d.error || 'Please log in.'); }
        if (!r.ok) throw new Error(d.error || 'Request failed (' + r.status + ')');
        return d;
      });
    });
  }

  /* ---------- login ---------- */
  function showLogin(msg) { $('appView').hidden = true; $('loginView').hidden = false; if (msg) { $('lerr').textContent = msg; $('lerr').hidden = false; } }
  function showApp() { $('loginView').hidden = true; $('appView').hidden = false; loadAll(); }
  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault(); $('lerr').hidden = true; $('lbtn').disabled = true;
    api('POST', '/api/login', { user: $('lu').value.trim(), pass: $('lp').value }).then(function () { $('lp').value = ''; showApp(); })
      .catch(function (er) { $('lerr').textContent = er.message; $('lerr').hidden = false; }).then(function () { $('lbtn').disabled = false; });
  });
  $('logout').onclick = function () { api('POST', '/api/logout').then(function () { showLogin(); }); };
  fetch('/api/me', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
    if (d.ok) showApp(); else showLogin(d.configured === false ? 'Login abhi set nahi hua. Cloudflare mein ADMIN_USER aur ADMIN_PASS secrets add karein.' : '');
  }).catch(function () { showLogin('Server se connect nahi ho paya.'); });

  /* ---------- data + lists ---------- */
  function loadAll() {
    Promise.all([fetch('/data/categories.json').then(function (r) { return r.json(); }), fetch('/data/exams.json').then(function (r) { return r.json(); }), api('GET', '/api/admin/data')]).then(function (r) {
      cats = r[0].categories; exams = r[1].exams; DATA = r[2];
      var html = '<option value="">General Studies / Practice (no exam)</option>';
      cats.forEach(function (c) {
        var l = exams.filter(function (e) { return e.cat === c.id; }); if (!l.length) return;
        html += '<optgroup label="' + esc(c.name.en) + '">' + l.map(function (e) { return '<option value="' + e.id + '">' + esc(e.n.en) + '</option>'; }).join('') + '</optgroup>';
      });
      $('exam').innerHTML = html; renderLists(); loadBanners();
    }).catch(function (e) { toast(e.message, true); });
  }
  function renderLists() {
    var qs = DATA.tests.reduce(function (a, t) { return a + t.questions; }, 0), mine = DATA.tests.filter(function (t) { return t.custom; }).length;
    $('stats').innerHTML = [[DATA.tests.length, 'Mock tests'], [qs, 'Questions'], [mine, 'Added from admin'], [DATA.posts.length, 'Blog posts']].map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    $('testTable').innerHTML = '<thead><tr><th>Test</th><th>Exam</th><th>Type</th><th>Questions</th><th>Source</th><th>Actions</th></tr></thead><tbody>' + DATA.tests.map(function (t) {
      return '<tr><td><b>' + esc(t.title.en) + '</b><div class="sm">' + esc(t.id) + '</div></td><td>' + esc(t.exam) + '</td><td>' + esc(t.type) + '</td><td>' + t.questions + ' · ' + t.minutes + ' min</td><td><span class="badge ' + (t.custom ? 'custom' : '') + '">' + (t.custom ? 'Admin' : 'Built-in') + '</span></td>' +
        '<td><div class="act"><button data-edit="' + esc(t.id) + '">Edit</button><a href="/exam.html?t=' + encodeURIComponent(t.id) + '" target="_blank" rel="noopener">View</a><button class="del" data-del="' + esc(t.id) + '">Delete</button></div></td></tr>';
    }).join('') + '</tbody>';
    $('postTable').innerHTML = '<thead><tr><th>Post</th><th>Category</th><th>Date</th><th>Source</th><th>Actions</th></tr></thead><tbody>' + (DATA.posts.length ? DATA.posts.map(function (p) {
      return '<tr><td><b>' + esc(p.title.en) + '</b><div class="sm">' + esc(p.id) + '</div></td><td>' + esc(p.cat) + '</td><td>' + esc(p.date) + '</td><td><span class="badge ' + (p.custom ? 'custom' : '') + '">' + (p.custom ? 'Admin' : 'Built-in') + '</span></td>' +
        '<td><div class="act"><button data-pedit="' + esc(p.id) + '">Edit</button><a href="/blog.html?p=' + encodeURIComponent(p.id) + '" target="_blank" rel="noopener">View</a><button class="del" data-pdel="' + esc(p.id) + '">Delete</button></div></td></tr>';
    }).join('') : '<tr><td colspan="5">No posts yet.</td></tr>') + '</tbody>';
  }
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-edit]'))) editTest(b.getAttribute('data-edit'));
    else if ((b = e.target.closest('[data-del]'))) { var id = b.getAttribute('data-del'); if (confirm('Delete this test?\n' + id)) api('DELETE', '/api/admin/test/' + encodeURIComponent(id)).then(function () { toast('Test deleted.'); loadAll(); }).catch(function (er) { toast(er.message, true); }); }
    else if ((b = e.target.closest('[data-pedit]'))) editPost(b.getAttribute('data-pedit'));
    else if ((b = e.target.closest('[data-pdel]'))) { var pid = b.getAttribute('data-pdel'); if (confirm('Delete this post?\n' + pid)) api('DELETE', '/api/admin/post/' + encodeURIComponent(pid)).then(function () { toast('Post deleted.'); loadAll(); }).catch(function (er) { toast(er.message, true); }); }
  });
  document.querySelector('.xtabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (!b) return;
    ['tests', 'blog', 'banners'].forEach(function (t) { $('tab-' + t).hidden = t !== b.getAttribute('data-tab'); });
    [].forEach.call(document.querySelectorAll('.xtabs button'), function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
  });

  /* ---------- test editor ---------- */
  function newQ() { return { qe: '', qh: '', oe: ['', '', '', ''], oh: ['', '', '', ''], a: 0, ee: '', eh: '' }; }
  function newSec() { return { en: '', hi: '', min: '', qs: [newQ()] }; }
  function qHtml(si, qi, q) {
    var o = ['A', 'B', 'C', 'D'].map(function (L, k) {
      return '<label>Option ' + L + ' (English)<input type="text" data-s="' + si + '" data-q="' + qi + '" data-f="oe" data-k="' + k + '" value="' + esc(q.oe[k]) + '"></label><label>Option ' + L + ' (Hindi, optional)<input type="text" data-s="' + si + '" data-q="' + qi + '" data-f="oh" data-k="' + k + '" value="' + esc(q.oh[k]) + '"></label>';
    }).join('');
    var at = 'data-s="' + si + '" data-q="' + qi + '"';
    return '<div class="qbox"><div class="qhead"><span>Question ' + (qi + 1) + '</span><button type="button" class="rm" data-rmq="' + si + ',' + qi + '">Remove</button></div>' +
      '<div class="grid3"><label>Question (English)<textarea rows="2" ' + at + ' data-f="qe">' + esc(q.qe) + '</textarea></label><label>Question (Hindi, optional)<textarea rows="2" ' + at + ' data-f="qh">' + esc(q.qh) + '</textarea></label>' + o + '</div>' +
      '<div class="grid3"><label>Correct answer<select ' + at + ' data-f="a">' + ['A', 'B', 'C', 'D'].map(function (L, k) { return '<option value="' + k + '"' + (q.a === k ? ' selected' : '') + '>' + L + '</option>'; }).join('') + '</select></label><span></span>' +
      '<label>Explanation (English)<textarea rows="2" ' + at + ' data-f="ee">' + esc(q.ee) + '</textarea></label><label>Explanation (Hindi, optional)<textarea rows="2" ' + at + ' data-f="eh">' + esc(q.eh) + '</textarea></label></div></div>';
  }
  function paint() {
    $('secs').innerHTML = S.secs.map(function (s, si) {
      return '<div class="sec"><div class="sec-top"><label>Section name (English)<input type="text" data-s="' + si + '" data-f="en" value="' + esc(s.en) + '" placeholder="Reasoning"></label><label>Section name (Hindi)<input type="text" data-s="' + si + '" data-f="hi" value="' + esc(s.hi) + '" placeholder="तर्कशक्ति"></label><label>Minutes (section-wise only)<input type="number" data-s="' + si + '" data-f="min" value="' + esc(s.min) + '"></label><button type="button" class="rm" data-rms="' + si + '">Remove section</button></div>' +
        s.qs.map(function (q, qi) { return qHtml(si, qi, q); }).join('') + '<button type="button" class="btn small ghost" data-addq="' + si + '">+ Add question</button></div>';
    }).join('');
  }
  function openTestEditor(title) { $('testList').hidden = true; $('testEditor').hidden = false; $('edTitle').textContent = title; say('msg', ''); window.scrollTo(0, 0); }
  $('backTests').onclick = function () { $('testEditor').hidden = true; $('testList').hidden = false; };
  $('newTest').onclick = function () {
    editingId = null; S.secs = [newSec()]; paint();
    ['tte', 'tth', 'tid'].forEach(function (i) { $(i).value = ''; $(i).disabled = false; }); $('tid').dataset.touched = '';
    $('exam').value = ''; $('type').value = 'full'; $('lvl').value = 'Medium'; $('mc').value = 1; $('mw').value = 0.25; $('dur').value = 60; $('sw').checked = false;
    openTestEditor('New mock test');
  };
  function editTest(id) {
    api('GET', '/api/admin/test/' + encodeURIComponent(id)).then(function (t) {
      editingId = id; var m = t.meta || {};
      $('tte').value = t.title.en; $('tth').value = t.title.hi || ''; $('tid').value = id; $('tid').disabled = true;
      $('exam').value = m.examId || ''; $('type').value = m.type || 'full'; $('lvl').value = m.level || 'Medium';
      $('mc').value = (t.marking || {}).correct || 1; $('mw').value = (t.marking || {}).wrong || 0; $('dur').value = t.duration || 60; $('sw').checked = !!t.sectionwise;
      S.secs = t.sections.map(function (s) {
        return { en: s.name.en, hi: s.name.hi || '', min: s.minutes || '', qs: s.questions.map(function (q) {
          var oh = (q.o.hi || ['', '', '', '']).slice(0, 4); while (oh.length < 4) oh.push('');
          var oe = q.o.en.slice(0, 4); while (oe.length < 4) oe.push('');
          return { qe: q.q.en, qh: q.q.hi || '', oe: oe, oh: oh, a: q.a, ee: q.e && q.e.en !== '-' ? q.e.en : '', eh: (q.e && q.e.hi) || '' };
        }) };
      });
      paint(); openTestEditor('Edit: ' + t.title.en);
    }).catch(function (e) { toast(e.message, true); });
  }
  $('addSec').onclick = function () { S.secs.push(newSec()); paint(); };
  $('secs').addEventListener('input', function (e) {
    var t = e.target, si = t.getAttribute('data-s'); if (si == null) return;
    var f = t.getAttribute('data-f'), qi = t.getAttribute('data-q'), v = f === 'a' ? +t.value : t.value;
    if (qi == null) { S.secs[si][f] = v; return; }
    var q = S.secs[si].qs[qi]; if (f === 'oe' || f === 'oh') q[f][+t.getAttribute('data-k')] = v; else q[f] = v;
  });
  $('secs').addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-addq]'))) { S.secs[b.getAttribute('data-addq')].qs.push(newQ()); paint(); }
    else if ((b = e.target.closest('[data-rmq]'))) { var p = b.getAttribute('data-rmq').split(','); S.secs[p[0]].qs.splice(p[1], 1); paint(); }
    else if ((b = e.target.closest('[data-rms]'))) { S.secs.splice(b.getAttribute('data-rms'), 1); if (!S.secs.length) S.secs.push(newSec()); paint(); }
  });
  $('tte').addEventListener('input', function () { if (!editingId && !$('tid').dataset.touched) $('tid').value = slug($('tte').value); });
  $('tid').addEventListener('input', function () { $('tid').dataset.touched = '1'; });

  /* CSV import */
  var HEAD = 'section,question_en,question_hi,option_a,option_b,option_c,option_d,answer,explanation_en,explanation_hi';
  $('csvTpl').onclick = function (e) {
    e.preventDefault(); var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + HEAD + '\nReasoning,"Next number: 2, 4, 8, ?","अगली संख्या: 2, 4, 8, ?",10,12,14,16,B,"Each term doubles, so 16 is next.","हर पद दुगना होता है।"\n'], { type: 'text/csv' }));
    a.download = 'questions-template.csv'; document.body.appendChild(a); a.click(); a.remove();
  };
  function parseCSV(t) {
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.join('').trim(); });
  }
  $('csv').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    var rd = new FileReader(); rd.onload = function () {
      var rows = parseCSV(String(rd.result).replace(/^\uFEFF/, '')); rows.shift();
      var map = {}, secs = [];
      rows.forEach(function (r) {
        var name = (r[0] || 'Section 1').trim(), s = map[name];
        if (!s) { s = map[name] = { en: name, hi: '', min: '', qs: [] }; secs.push(s); }
        var ans = 'ABCD'.indexOf(String(r[7] || 'A').trim().toUpperCase()); if (ans < 0) ans = 0;
        s.qs.push({ qe: r[1] || '', qh: r[2] || '', oe: [r[3] || '', r[4] || '', r[5] || '', r[6] || ''], oh: ['', '', '', ''], a: ans, ee: r[8] || '', eh: r[9] || '' });
      });
      if (secs.length) { S.secs = secs; paint(); say('msg', rows.length + ' questions imported from CSV. Ab Save dabaiye.'); } else say('msg', 'CSV mein koi question nahi mila.', true);
      e.target.value = '';
    }; rd.readAsText(f, 'utf-8');
  });

  /* save test */
  $('saveTest').onclick = function () {
    var title = $('tte').value.trim(), id = editingId || slug($('tid').value || title);
    if (!title || !id) return say('msg', 'Title (English) aur Test ID zaroori hai.', true);
    var sw = $('sw').checked, secs = [];
    for (var i = 0; i < S.secs.length; i++) {
      var s = S.secs[i], qs = [];
      if (!s.en.trim()) return say('msg', 'Section ' + (i + 1) + ' ka English naam likho.', true);
      if (sw && !(+s.min > 0)) return say('msg', 'Section "' + s.en + '" ke liye minutes likho (ya section-wise timer band karo).', true);
      for (var j = 0; j < s.qs.length; j++) {
        var q = s.qs[j], at = 'Section "' + s.en + '", question ' + (j + 1) + ': ';
        if (!q.qe.trim()) return say('msg', at + 'English question khaali hai.', true);
        var oe = q.oe.map(function (x) { return x.trim(); });
        if (oe.some(function (x) { return !x; })) return say('msg', at + 'chaaron options (A to D) bharo.', true);
        var o = { en: oe }, oh = q.oh.map(function (x) { return x.trim(); });
        if (oh.every(Boolean)) o.hi = oh;
        var item = { q: { en: q.qe.trim() }, o: o, a: q.a, e: { en: q.ee.trim() || '-' } };
        if (q.qh.trim()) item.q.hi = q.qh.trim();
        if (q.eh.trim()) item.e.hi = q.eh.trim();
        qs.push(item);
      }
      var sec = { id: slug(s.en) || 'sec' + (i + 1), name: { en: s.en.trim(), hi: s.hi.trim() || s.en.trim() }, questions: qs };
      if (sw) sec.minutes = +s.min;
      secs.push(sec);
    }
    var ex = exams.filter(function (e) { return e.id === $('exam').value; })[0];
    var test = { id: id, title: { en: title, hi: $('tth').value.trim() || title },
      meta: { cat: ex ? ex.cat : 'other', exam: ex ? ex.n.en : 'General Studies', examId: ex ? ex.id : '', type: $('type').value, free: true, level: $('lvl').value.trim() || 'Medium' },
      duration: +$('dur').value || 60, sectionwise: sw, marking: { correct: +$('mc').value || 1, wrong: +$('mw').value || 0 }, sections: secs };
    $('saveTest').disabled = true;
    api('PUT', '/api/admin/test/' + encodeURIComponent(id), test).then(function (r) {
      toast('Saved. ' + r.questions + ' questions live ho gaye.'); $('testEditor').hidden = true; $('testList').hidden = false; loadAll();
    }).catch(function (e) { say('msg', e.message, true); }).then(function () { $('saveTest').disabled = false; });
  };

  /* ---------- blog editor ---------- */
  function openPostEditor(t) { $('blogList').hidden = true; $('blogEditor').hidden = false; $('bedTitle').textContent = t; say('bmsg', ''); window.scrollTo(0, 0); }
  $('backPosts').onclick = function () { $('blogEditor').hidden = true; $('blogList').hidden = false; };
  $('newPost').onclick = function () {
    editingPost = null; ['bte', 'bth', 'bid', 'bxe', 'bxh', 'bbe', 'bbh'].forEach(function (i) { $(i).value = ''; }); $('bid').disabled = false; $('bid').dataset.touched = '';
    $('bcat').value = 'Preparation'; $('bdate').value = new Date().toISOString().slice(0, 10); openPostEditor('New blog post');
  };
  function editPost(id) {
    var p = DATA.posts.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    editingPost = id; $('bte').value = p.title.en; $('bth').value = p.title.hi || ''; $('bid').value = id; $('bid').disabled = true; $('bcat').value = p.cat; $('bdate').value = p.date;
    $('bxe').value = p.excerpt.en; $('bxh').value = p.excerpt.hi || ''; $('bbe').value = p.body.en; $('bbh').value = p.body.hi || ''; openPostEditor('Edit: ' + p.title.en);
  }
  $('bte').addEventListener('input', function () { if (!editingPost && !$('bid').dataset.touched) $('bid').value = slug($('bte').value); });
  $('bid').addEventListener('input', function () { $('bid').dataset.touched = '1'; });
  $('savePost').onclick = function () {
    var te = $('bte').value.trim(), id = editingPost || slug($('bid').value || te), be = $('bbe').value.trim();
    if (!te || !id || !be) return say('bmsg', 'English title, Post ID aur English article zaroori hain.', true);
    var post = { id: id, date: $('bdate').value, cat: $('bcat').value.trim() || 'General', title: { en: te, hi: $('bth').value.trim() || te },
      excerpt: { en: $('bxe').value.trim(), hi: $('bxh').value.trim() || $('bxe').value.trim() }, body: { en: be, hi: $('bbh').value.trim() || be } };
    $('savePost').disabled = true;
    api('PUT', '/api/admin/post/' + encodeURIComponent(id), post).then(function () { toast('Post saved and live.'); $('blogEditor').hidden = true; $('blogList').hidden = false; loadAll(); })
      .catch(function (e) { say('bmsg', e.message, true); }).then(function () { $('savePost').disabled = false; });
  };

  /* ---------- home banners ---------- */
  var B = [];
  function loadBanners() { api('GET', '/api/admin/banners').then(function (d) { B = d.items || []; paintBanners(); }).catch(function () {}); }
  function paintBanners() {
    $('bnList').innerHTML = B.length ? B.map(function (b, i) {
      return '<div class="bn"><img src="' + esc(b.image) + '" alt=""><div class="meta"><label>Link<input type="text" data-bn="' + i + '" data-f="link" value="' + esc(b.link) + '"></label><label>Alt text<input type="text" data-bn="' + i + '" data-f="alt" value="' + esc(b.alt) + '"></label><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" data-bn="' + i + '" data-f="active"' + (b.active !== false ? ' checked' : '') + '> Show on site</label></div>' +
        '<div class="ctl"><button type="button" data-bup="' + i + '"' + (i ? '' : ' disabled') + '>Up</button><button type="button" data-bdn="' + i + '"' + (i < B.length - 1 ? '' : ' disabled') + '>Down</button><button type="button" class="del" data-bdel="' + i + '">Remove</button></div></div>';
    }).join('') : '<p class="hint">Abhi koi banner nahi hai. Neeche se image chunkar Add banner dabayein.</p>';
  }
  $('bnList').addEventListener('input', function (e) { var t = e.target, i = t.getAttribute('data-bn'); if (i == null) return; var f = t.getAttribute('data-f'); B[i][f] = f === 'active' ? t.checked : t.value; });
  $('bnList').addEventListener('click', function (e) {
    var b, i;
    if ((b = e.target.closest('[data-bup]'))) { i = +b.getAttribute('data-bup'); B.splice(i - 1, 0, B.splice(i, 1)[0]); paintBanners(); }
    else if ((b = e.target.closest('[data-bdn]'))) { i = +b.getAttribute('data-bdn'); B.splice(i + 1, 0, B.splice(i, 1)[0]); paintBanners(); }
    else if ((b = e.target.closest('[data-bdel]'))) { B.splice(+b.getAttribute('data-bdel'), 1); paintBanners(); }
  });
  /* shrink the image in the browser (max 1600px wide, JPEG) before upload */
  function shrink(file) {
    return new Promise(function (res, rej) {
      if (file.type === 'image/gif') return res(file);
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var w = Math.min(1600, img.width), h = Math.round(img.height * w / img.width), c = document.createElement('canvas'); c.width = w; c.height = h;
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
        c.toBlob(function (bl) { bl ? res(bl) : rej(new Error('Image could not be processed.')); }, 'image/jpeg', 0.84);
      };
      img.onerror = function () { rej(new Error('This file is not a valid image.')); }; img.src = url;
    });
  }
  $('bnAdd').onclick = function () {
    var f = $('bnFile').files[0], u = $('bnUrl').value.trim(), link = $('bnLink').value.trim(), alt = $('bnAlt').value.trim();
    if (B.length >= 10) return say('bnmsg', 'Maximum 10 banners.', true);
    if (!f && !u) return say('bnmsg', 'Image chuniye ya image ka https link daaliye.', true);
    var done = function (image) { B.push({ image: image, link: link, alt: alt, active: true }); $('bnFile').value = ''; $('bnUrl').value = ''; $('bnLink').value = ''; $('bnAlt').value = ''; say('bnmsg', 'Banner add ho gaya. Ab "Save banners" dabayein.'); paintBanners(); };
    if (!f) return done(u);
    say('bnmsg', 'Image upload ho rahi hai...');
    shrink(f).then(function (blob) {
      return fetch('/api/admin/media', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': blob.type || 'image/jpeg' }, body: blob }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'Upload failed'); return d; }); });
    }).then(function (d) { done(d.url); }).catch(function (e) { say('bnmsg', e.message, true); });
  };
  $('bnSave').onclick = function () {
    $('bnSave').disabled = true;
    api('PUT', '/api/admin/banners', { items: B }).then(function (r) { toast('Banners saved (' + r.count + ').'); say('bnmsg', ''); }).catch(function (e) { say('bnmsg', e.message, true); }).then(function () { $('bnSave').disabled = false; });
  };
})();
