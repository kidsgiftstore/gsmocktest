/* Admin: model papers (mock tests, sectional tests, PYQ) editor. */
(function () {
  'use strict';
  var A = window.A, h = A.h;
  var F = function (label, el, hint) { return h('div', { class: 'f' }, h('label', { class: 'lbl' }, label), el, hint ? h('p', { class: 'hint' }, hint) : null); };
  var LET = 'ABCDEF';

  A.testList = function (root) {
    root.innerHTML = '';
    var tbody = h('tbody', null);
    root.appendChild(h('div', { class: 'row between' }, h('h1', null, 'Model papers'), h('a', { class: 'btn', href: '#/test/new' }, '+ New paper')));
    root.appendChild(h('p', { class: 'muted' }, 'Papers made here appear on the website next to the built-in sample papers. Publish a paper to make it live.'));
    root.appendChild(h('div', { class: 'card' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, 'Paper'), h('th', null, 'Exam'), h('th', null, 'Type'), h('th', null, 'Q'), h('th', null, 'Min'), h('th', null, 'Status'), h('th', null, ''))), tbody)));
    A.api('GET', 'admin/tests').then(function (r) {
      if (!r.tests.length) { tbody.appendChild(h('tr', null, h('td', { colspan: 7, class: 'muted' }, 'No papers yet. Click "New paper".'))); return; }
      r.tests.forEach(function (t) {
        tbody.appendChild(h('tr', null, h('td', null, h('a', { href: '#/test/' + encodeURIComponent(t.id) }, t.title.en || t.title.hi)), h('td', null, t.exam || t.cat), h('td', null, t.type + (t.year ? ' ' + t.year : '')), h('td', null, t.questions), h('td', null, t.minutes),
          h('td', null, h('span', { class: 'pill ' + t.status }, t.status)),
          h('td', { class: 'acts' }, t.status === 'published' ? h('a', { href: 'exam.html?t=' + encodeURIComponent(t.id), target: '_blank', rel: 'noopener' }, 'Open') : null,
            h('button', { class: 'lnk danger', type: 'button', onclick: function () { if (confirm('Delete this paper?')) A.api('DELETE', 'admin/test/' + encodeURIComponent(t.id)).then(function () { A.testList(root); }).catch(function (e) { A.toast(e.message, true); }); } }, 'Delete'))));
      });
    }).catch(function (e) { A.toast(e.message, true); });
  };

  /* ---------- paste parser: "Q. ... A) ... B) ... Ans: B Exp: ..." from any AI tool ---------- */
  A.parseQuestions = function (text) {
    var out = [], cur = null, mode = '';
    var OPT = /^\(?([A-Fa-f\u0915\u0916\u0917\u0918])\)?\s*[.):\-]\s*(.+)$/, ANS = /^(?:ans(?:wer)?|correct(?:\s+answer)?|उत्तर|सही\s+उत्तर)\s*[:.\-)]?\s*\(?\s*([A-Fa-f\u0915\u0916\u0917\u0918]|[1-6])(?=[\s.)\]:,]|$)/i;
    var EXP = /^(?:exp(?:lanation)?|solution|व्याख्या|स्पष्टीकरण|हल)\s*[:.\-)]\s*(.*)$/i, QS = /^(?:(?:q(?:uestion)?|प्रश्न)\s*)?(\d+)\s*[.):\-]\s*(.+)$/i, QS2 = /^(?:q(?:uestion)?|प्रश्न)\s*[:.)\-]\s*(.+)$/i;
    var flush = function () { if (cur && cur.q && cur.o.length >= 2) out.push(cur); cur = null; mode = ''; };
    text.replace(/\r/g, '').split('\n').forEach(function (raw) {
      var l = raw.trim().replace(/^\*\*|\*\*$/g, '').replace(/\*\*/g, ''); if (!l) return;
      var m;
      if ((m = ANS.exec(l)) && cur) { var k = m[1]; cur.a = /\d/.test(k) ? +k - 1 : 'ABCDEFabcdef'.indexOf(k) >= 0 ? 'abcdef'.indexOf(k.toLowerCase()) : '\u0915\u0916\u0917\u0918'.indexOf(k); mode = ''; var rest = l.slice(m[0].length).replace(/^[\s.)\-:]+/, ''); if (/^(exp|व्याख्या)/i.test(rest)) { cur.e = rest.replace(EXP, '$1'); mode = 'e'; } return; }
      if ((m = EXP.exec(l)) && cur) { cur.e = m[1]; mode = 'e'; return; }
      if ((m = QS.exec(l) || QS2.exec(l))) { flush(); cur = { q: m[m.length - 1], o: [], a: 0, e: '' }; mode = 'q'; return; }
      if ((m = OPT.exec(l)) && cur) { cur.o.push(m[2]); mode = 'o'; return; }
      if (!cur) { cur = { q: l, o: [], a: 0, e: '' }; mode = 'q'; return; }
      if (mode === 'e') cur.e += ' ' + l; else if (mode === 'o' && cur.o.length) cur.o[cur.o.length - 1] += ' ' + l; else cur.q += ' ' + l;
    });
    flush();
    return out.map(function (x) {
      var L = A.isHi(x.q + ' ' + x.o.join(' ')) ? 'hi' : 'en', o = { en: [], hi: [] }, qq = { en: '', hi: '' }, ee = { en: '', hi: '' };
      qq[L] = x.q; o[L] = x.o; ee[L] = x.e;
      return { q: qq, o: o, a: Math.max(0, Math.min(x.a, x.o.length - 1)), e: ee };
    });
  };

  /* ---------- editor ---------- */
  A.testEditor = function (root, idOrNew) {
    var isNew = idOrNew === 'new', id = isNew ? null : decodeURIComponent(idOrNew), T = { sections: [] };
    root.innerHTML = '';
    var title = A.pair({ label: 'Paper title', max: 200 });
    var cat = h('select', { class: 'inp', onchange: function () { fillExams(); } }, A.cats.map(function (k) { return h('option', { value: k.id }, (k.name && (k.name.en || k.name.hi)) || k.id); }));
    var exam = h('input', { class: 'inp', type: 'text', list: 'examList', placeholder: 'e.g. SSC CGL' }), examList = h('datalist', { id: 'examList' });
    var type = h('select', { class: 'inp', onchange: function () { yearF.hidden = type.value !== 'pyq'; } }, [['full', 'Full mock test'], ['sectional', 'Sectional test'], ['practice', 'Practice set'], ['pyq', 'Previous year paper (PYQ)']].map(function (x) { return h('option', { value: x[0] }, x[1]); }));
    var year = h('input', { class: 'inp', type: 'text', placeholder: '2023', maxlength: 10 }), yearF = F('Year', year); yearF.hidden = true;
    var level = h('input', { class: 'inp', type: 'text', placeholder: 'Easy / Medium / Hard', maxlength: 40 });
    var dur = h('input', { class: 'inp', type: 'number', min: 1, value: 60 });
    var mc = h('input', { class: 'inp', type: 'number', step: '0.25', value: 1 }), mw = h('input', { class: 'inp', type: 'number', step: '0.25', min: 0, value: 0.25 });
    var secw = h('input', { type: 'checkbox', onchange: renderSections }), free = h('input', { type: 'checkbox', checked: true });
    var status = h('select', { class: 'inp' }, h('option', { value: 'draft' }, 'Draft'), h('option', { value: 'published' }, 'Published'));
    var img = A.imageField({ label: 'Upload card image (optional)', maxW: 800 });
    var secBox = h('div', { class: 'sections' }), summary = h('p', { class: 'muted' });
    var saveBtn = h('button', { class: 'btn ghost', type: 'button' }, 'Save draft'), pubBtn = h('button', { class: 'btn', type: 'button' }, 'Publish');
    var autoCb = h('input', { type: 'checkbox', checked: A.auto || null, onchange: function () { A.auto = autoCb.checked; localStorage.setItem('gs_auto', A.auto ? '1' : '0'); } });

    function fillExams() { var k = A.cats.filter(function (c) { return c.id === cat.value; })[0]; examList.innerHTML = ''; (k ? k.exams.split(' \u00b7 ') : []).forEach(function (x) { examList.appendChild(h('option', { value: x.trim() })); }); }
    var newQ = function () { return { q: { en: '', hi: '' }, o: { en: ['', '', '', ''], hi: ['', '', '', ''] }, a: 0, e: { en: '', hi: '' } }; };
    var nOpts = function (q) { return Math.max(q.o.en.length, q.o.hi.length, 2); };
    var pad = function (q) { var n = nOpts(q); ['en', 'hi'].forEach(function (l) { while (q.o[l].length < n) q.o[l].push(''); }); };
    function count() { var n = 0, m = 0, c = +mc.value || 0; T.sections.forEach(function (s) { n += s.questions.length; }); m = n * c; summary.textContent = n + ' questions \u00b7 ' + (Math.round(m * 100) / 100) + ' marks \u00b7 ' + (+mw.value > 0 ? 'negative marking \u2212' + mw.value : 'no negative marking'); }

    function qCard(s, si, qi) {
      var q = s.questions[qi]; pad(q);
      var bind = function (el, obj, key) { el.addEventListener('input', function () { obj[key] = el.value; }); };
      var auto = function (from, to, get, set) { from.addEventListener('blur', function () { if (A.auto && from.value.trim() && !to.value.trim()) A.translate([from.value], from.lang === 'en' ? 'hi' : 'en').then(function (r) { if (!to.value.trim()) { to.value = r[0]; set(r[0]); } }).catch(function () {}); }); };
      var mk = function (l, area, val, ph) { return h(area ? 'textarea' : 'input', { class: 'inp', lang: l, rows: area ? 2 : null, placeholder: ph, value: val, type: area ? null : 'text' }); };
      var qe = mk('en', true, q.q.en, 'Question (English)'), qh = mk('hi', true, q.q.hi, 'प्रश्न (हिन्दी)');
      bind(qe, q.q, 'en'); bind(qh, q.q, 'hi'); auto(qe, qh, 0, function (v) { q.q.hi = v; }); auto(qh, qe, 0, function (v) { q.q.en = v; });
      var opts = h('div', { class: 'opts' });
      for (var i = 0; i < nOpts(q); i++) (function (i) {
        var oe = mk('en', false, q.o.en[i], 'Option ' + LET[i] + ' (English)'), oh = mk('hi', false, q.o.hi[i], 'विकल्प ' + LET[i] + ' (हिन्दी)');
        oe.addEventListener('input', function () { q.o.en[i] = oe.value; }); oh.addEventListener('input', function () { q.o.hi[i] = oh.value; });
        auto(oe, oh, 0, function (v) { q.o.hi[i] = v; }); auto(oh, oe, 0, function (v) { q.o.en[i] = v; });
        opts.appendChild(h('div', { class: 'opt' }, h('label', { class: 'rad', title: 'Correct answer' }, h('input', { type: 'radio', name: 'ans-' + si + '-' + qi, checked: q.a === i || null, onchange: function () { q.a = i; } }), LET[i]), oe, oh));
      })(i);
      var ee = mk('en', true, q.e.en, 'Explanation (optional)'), eh = mk('hi', true, q.e.hi, 'व्याख्या (वैकल्पिक)');
      bind(ee, q.e, 'en'); bind(eh, q.e, 'hi'); auto(ee, eh, 0, function (v) { q.e.hi = v; }); auto(eh, ee, 0, function (v) { q.e.en = v; });
      var move = function (d) { var j = qi + d; if (j < 0 || j >= s.questions.length) return; var t = s.questions[qi]; s.questions[qi] = s.questions[j]; s.questions[j] = t; renderSections(); };
      return h('div', { class: 'qcard' },
        h('div', { class: 'row between' }, h('b', null, 'Q' + (qi + 1)), h('div', { class: 'row' },
          h('button', { class: 'lnk', type: 'button', onclick: function () { move(-1); } }, '\u2191'), h('button', { class: 'lnk', type: 'button', onclick: function () { move(1); } }, '\u2193'),
          h('button', { class: 'lnk', type: 'button', onclick: function () { if (nOpts(q) < 6) { q.o.en.push(''); q.o.hi.push(''); renderSections(); } } }, '+ option'),
          h('button', { class: 'lnk', type: 'button', onclick: function () { if (nOpts(q) > 2) { q.o.en.pop(); q.o.hi.pop(); if (q.a >= nOpts(q)) q.a = 0; renderSections(); } } }, '\u2212 option'),
          h('button', { class: 'lnk', type: 'button', onclick: function () { s.questions.splice(qi + 1, 0, JSON.parse(JSON.stringify(q))); renderSections(); } }, 'Duplicate'),
          h('button', { class: 'lnk danger', type: 'button', onclick: function () { s.questions.splice(qi, 1); renderSections(); } }, 'Delete'))),
        h('div', { class: 'two' }, qe, qh), opts, h('div', { class: 'two' }, ee, eh));
    }
    function renderSections() {
      secBox.innerHTML = '';
      T.sections.forEach(function (s, si) {
        var nm = A.pair({ label: 'Section name', max: 120 }); nm.set(s.name); nm.en.addEventListener('input', function () { s.name.en = nm.en.value; }); nm.hi.addEventListener('input', function () { s.name.hi = nm.hi.value; });
        var mins = h('input', { class: 'inp', type: 'number', min: 1, value: s.minutes || '', placeholder: 'minutes', oninput: function () { s.minutes = +mins.value || 0; } });
        var qs = h('div', { class: 'qs' }, s.questions.map(function (q, qi) { return qCard(s, si, qi); }));
        secBox.appendChild(h('div', { class: 'card sec' },
          h('div', { class: 'row between' }, h('h3', null, 'Section ' + (si + 1)), T.sections.length > 1 ? h('button', { class: 'lnk danger', type: 'button', onclick: function () { if (confirm('Remove this section and its questions?')) { T.sections.splice(si, 1); renderSections(); } } }, 'Remove section') : null),
          nm.el, secw.checked ? F('Time for this section (minutes)', mins) : null, qs,
          h('div', { class: 'row' }, h('button', { class: 'btn ghost small', type: 'button', onclick: function () { s.questions.push(newQ()); renderSections(); } }, '+ Add question'), h('button', { class: 'btn ghost small', type: 'button', onclick: function () { pasteBox(s); } }, 'Paste questions'))));
      });
      count();
    }
    function pasteBox(s) {
      var ta = h('textarea', { class: 'inp', rows: 14, placeholder: 'Paste questions from ChatGPT, Word or any tool. Example:\n\n1. Who was the first President of India?\nA) Nehru\nB) Rajendra Prasad\nC) Patel\nD) Azad\nAns: B\nExplanation: Dr. Rajendra Prasad served 1950-1962.\n\nHindi works too: option labels A/B/C/D or क/ख/ग/घ, and "उत्तर:".' });
      var m = h('div', { class: 'modal' }), close = function () { m.remove(); };
      m.appendChild(h('div', { class: 'modal-box' }, h('div', { class: 'row between' }, h('b', null, 'Paste questions'), h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'Close')), ta,
        h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: function () {
          var txt = ta.value.trim(), list = [];
          if (/^[\[{]/.test(txt)) { try { var j = JSON.parse(txt); list = (Array.isArray(j) ? j : j.questions || []).filter(function (x) { return x && x.q; }); } catch (e) { A.toast('That JSON could not be read.', true); return; } } else list = A.parseQuestions(txt);
          if (!list.length) { A.toast('No questions found. Check the format: question, options A) B) C) D), then "Ans: B".', true); return; }
          list.forEach(function (q) { q.e = q.e || { en: '', hi: '' }; s.questions.push(q); }); close(); renderSections(); A.toast(list.length + ' questions added. Check the correct answers once.');
        } }, 'Add questions'))));
      document.body.appendChild(m); ta.focus();
    }

    /* fill every empty language side in one batch */
    function fillMissing() {
      if (!A.auto) return Promise.resolve();
      var jobs = { en: [], hi: [] };   // key = target language
      var want = function (from, to, setter) { if (from && from.trim()) jobs[to].push({ t: from, set: setter }); };
      var side = function (obj, key) { var v = obj[key]; if (!v) return; };
      var P = function (obj) { if (obj.en && !obj.hi) want(obj.en, 'hi', function (x) { obj.hi = x; }); else if (obj.hi && !obj.en) want(obj.hi, 'en', function (x) { obj.en = x; }); };
      T.sections.forEach(function (s) {
        P(s.name);
        s.questions.forEach(function (q) {
          pad(q); P(q.q); P(q.e);
          var n = nOpts(q), hasEn = q.o.en.some(Boolean), hasHi = q.o.hi.some(Boolean);
          for (var i = 0; i < n; i++) (function (i) {
            if (q.o.en[i] && !q.o.hi[i] && (hasEn)) want(q.o.en[i], 'hi', function (x) { q.o.hi[i] = x; });
            else if (q.o.hi[i] && !q.o.en[i]) want(q.o.hi[i], 'en', function (x) { q.o.en[i] = x; });
          })(i);
        });
      });
      var run = function (to) { var list = jobs[to]; if (!list.length) return Promise.resolve(); return A.translate(list.map(function (j) { return j.t; }), to).then(function (r) { r.forEach(function (x, i) { list[i].set(x); }); }); };
      return Promise.all([run('en'), run('hi')]);
    }
    function build() {
      var n = 0; T.sections.forEach(function (s) { s.questions.forEach(function (q) { n++; }); });
      return {
        id: id || '', title: title.get(), duration: +dur.value || 30, sectionwise: secw.checked, marking: { correct: +mc.value || 1, wrong: +mw.value || 0 },
        meta: { cat: cat.value, exam: exam.value.trim(), type: type.value, year: year.value.trim(), level: level.value.trim(), free: free.checked },
        sections: T.sections.map(function (s, i) {
          return { id: 'sec-' + (i + 1), name: s.name, minutes: s.minutes || 0, questions: s.questions.map(function (q) {
            var n = nOpts(q), o = { en: q.o.en.slice(0, n), hi: q.o.hi.slice(0, n) };
            if (!o.en.some(Boolean)) o.en = []; if (!o.hi.some(Boolean)) o.hi = [];
            if (o.en.length && o.en.some(function (x) { return !x; })) o.en = o.en.map(function (x, i) { return x || '\u2014'; });
            if (o.hi.length && o.hi.some(function (x) { return !x; })) o.hi = o.hi.map(function (x, i) { return x || '\u2014'; });
            var r = { q: q.q, o: o, a: q.a }; if (q.e.en || q.e.hi) r.e = q.e; return r; }) };
        })
      };
    }
    function save(st) {
      var btns = [saveBtn, pubBtn]; btns.forEach(function (b) { b.disabled = true; }); var lbl = pubBtn.textContent; pubBtn.textContent = 'Saving\u2026';
      A.fillPair(title.get()).then(function (t) { title.set(t); return fillMissing(); }).then(function () {
        if (!T.sections.some(function (s) { return s.questions.length; })) throw new Error('Add at least one question.');
        return A.api('PUT', 'admin/test', { test: build(), status: st, img: img.get(), isNew: isNew && !id });
      }).then(function (r) {
        id = r.id; isNew = false; status.value = st; A.toast(st === 'published' ? 'Published' : 'Draft saved'); pubBtn.textContent = 'Update'; renderSections();
        if (location.hash === '#/test/new') history.replaceState(null, '', '#/test/' + encodeURIComponent(id));
      }).catch(function (e) { A.toast(e.message, true); pubBtn.textContent = lbl; }).then(function () { btns.forEach(function (b) { b.disabled = false; }); });
    }
    saveBtn.onclick = function () { save('draft'); }; pubBtn.onclick = function () { save('published'); };
    [mc, mw].forEach(function (x) { x.addEventListener('input', count); });

    root.appendChild(h('div', { class: 'row between' }, h('h1', null, id ? 'Edit paper' : 'New model paper'), h('a', { class: 'lnk', href: '#/tests' }, '\u2190 Back to list')));
    root.appendChild(h('div', { class: 'editor' },
      h('div', { class: 'main' },
        h('div', { class: 'card' }, title.el, h('div', { class: 'grid3' }, F('Category', cat), F('Exam', exam, 'Pick from the list or type a new exam name.'), F('Type', type)), examList, h('div', { class: 'grid3' }, yearF, F('Level', level), F('Duration (minutes)', dur))),
        h('div', { class: 'card' }, h('h3', null, 'Marking'), h('div', { class: 'grid3' }, F('Marks for each correct answer', mc), F('Negative marks for each wrong answer', mw, '0 = no negative marking'), h('div', { class: 'f' }, h('label', { class: 'chk' }, secw, ' Section-wise timing'), h('label', { class: 'chk' }, free, ' Free for everyone'))), summary),
        secBox,
        h('button', { class: 'btn ghost', type: 'button', onclick: function () { T.sections.push({ name: { en: 'Section ' + (T.sections.length + 1), hi: 'खंड ' + (T.sections.length + 1) }, minutes: 0, questions: [newQ()] }); renderSections(); } }, '+ Add section')),
      h('div', { class: 'side' },
        h('div', { class: 'card' }, h('div', { class: 'row' }, saveBtn, pubBtn), F('Status', status), h('label', { class: 'chk' }, autoCb, ' Auto-translate Hindi \u2194 English'), h('p', { class: 'hint' }, 'Type questions in one language only. The other language is filled in automatically when you save.')),
        h('div', { class: 'card' }, h('h3', null, 'Card image'), img.el))));
    fillExams();
    if (id) {
      A.api('GET', 'admin/test/' + encodeURIComponent(id)).then(function (r) {
        var t = r.test; title.set(t.title); cat.value = t.meta.cat; fillExams(); exam.value = t.meta.exam || ''; type.value = t.meta.type || 'full'; year.value = t.meta.year || ''; yearF.hidden = type.value !== 'pyq'; level.value = t.meta.level || '';
        dur.value = t.duration; mc.value = t.marking.correct; mw.value = t.marking.wrong; secw.checked = !!t.sectionwise; free.checked = t.meta.free !== false; status.value = r.status; img.set(r.img);
        pubBtn.textContent = r.status === 'published' ? 'Update' : 'Publish';
        T.sections = t.sections.map(function (s) { return { name: s.name, minutes: s.minutes || 0, questions: s.questions.map(function (q) { var x = { q: q.q, o: { en: q.o.en || [], hi: q.o.hi || [] }, a: q.a, e: q.e || { en: '', hi: '' } }; pad(x); return x; }) }; });
        renderSections();
      }).catch(function (e) { A.toast(e.message, true); });
    } else { T.sections = [{ name: { en: 'General', hi: 'सामान्य' }, minutes: 0, questions: [newQ()] }]; renderSections(); }
  };
})();
