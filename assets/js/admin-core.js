/* Admin panel core: helpers, API, translation, image upload, paste cleaning, rich editor. */
(function () {
  'use strict';
  var A = window.A = { auto: localStorage.getItem('gs_auto') !== '0', ai: true, cats: [] };

  /* ---------- tiny DOM helper ---------- */
  A.h = function (tag, props) {
    var e = document.createElement(tag), kids = Array.prototype.slice.call(arguments, 2);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'value') e.value = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
    });
    (function add(list) { list.forEach(function (c) { if (c == null || c === false) return; if (Array.isArray(c)) add(c); else e.appendChild(c.nodeType ? c : document.createTextNode(c)); }); })(kids);
    return e;
  };
  var h = A.h;
  A.esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  A.debounce = function (fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; };
  A.isHi = function (s) { return /[\u0900-\u097F]/.test(s || ''); };
  A.slug = function (s) { return String(s || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 90); };
  A.today = function () { return new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); };
  A.text = function (html) { var d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); };

  /* ---------- toast ---------- */
  A.toast = function (msg, bad) {
    var t = h('div', { class: 'toast' + (bad ? ' bad' : ''), role: 'status' }, msg); document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, bad ? 6000 : 2600);
  };

  /* ---------- API ---------- */
  A.api = function (method, path, body) {
    return fetch('api/' + path, { method: method, credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-requested-with': 'gsadmin' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return { error: 'Server returned an unexpected response (' + r.status + '). Is the Cloudflare backend set up?' }; }).then(function (j) {
          if (r.status === 401 && path !== 'login') { if (A.onLogout) A.onLogout(); }
          if (!r.ok) throw new Error(j.error || 'Error ' + r.status);
          return j;
        });
      });
  };

  /* ---------- machine translation (Hindi <-> English) through the backend ---------- */
  function chunks(t, max) {
    var parts = t.split(/(?<=[\u0964.?!])\s+/), out = [], cur = '';
    parts.forEach(function (p) { if ((cur + ' ' + p).length > max && cur) { out.push(cur); cur = p; } else cur = cur ? cur + ' ' + p : p; });
    if (cur) out.push(cur);
    return out.length ? out : [t];
  }
  A.translate = function (texts, to) {
    var flat = [], map = [];
    texts.forEach(function (t, i) { t = t || ''; if (!t.trim()) { map.push([]); return; } var c = chunks(t, 380); map.push(c.map(function (x) { flat.push(x); return flat.length - 1; })); });
    var res = new Array(flat.length), jobs = [];
    for (var s = 0; s < flat.length; s += 30) (function (s) { jobs.push(A.api('POST', 'admin/translate', { to: to, texts: flat.slice(s, s + 30) }).then(function (r) { r.out.forEach(function (x, k) { res[s + k] = x; }); })); })(s);
    return Promise.all(jobs).then(function () { return texts.map(function (t, i) { return map[i].length ? map[i].map(function (k) { return res[k]; }).join(' ') : (t || ''); }); });
  };
  A.translateHtml = function (html, to) {
    var box = document.createElement('div'); box.innerHTML = html || '';
    var nodes = [], w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.nodeValue.trim()) nodes.push(w.currentNode);
    return A.translate(nodes.map(function (n) { return n.nodeValue.trim(); }), to).then(function (out) {
      nodes.forEach(function (n, i) { var m = /^(\s*)[\s\S]*?(\s*)$/.exec(n.nodeValue); n.nodeValue = m[1] + out[i] + m[2]; });
      box.querySelectorAll('img').forEach(function () {});
      return box.innerHTML;
    });
  };
  A.other = function (l) { return l === 'en' ? 'hi' : 'en'; };

  /* ---------- bilingual text pair: type in one language, the other fills in automatically ---------- */
  A.pair = function (o) {
    var mk = function (l) { return h(o.area ? 'textarea' : 'input', { class: 'inp', lang: l, placeholder: l === 'en' ? 'English' : 'हिन्दी', rows: o.area ? (o.rows || 3) : null, maxlength: o.max || null, type: o.area ? null : 'text' }); };
    var en = mk('en'), hi = mk('hi'), busy = h('span', { class: 'busy', hidden: true }, 'translating\u2026');
    var el = h('div', { class: 'pair' }, o.label ? h('label', { class: 'lbl' }, o.label, busy) : busy, h('div', { class: 'two' }, en, hi));
    var auto = function (from, to) {
      if (!A.auto || !from.value.trim() || to.value.trim()) return;
      busy.hidden = false;
      A.translate([from.value], from.lang === 'en' ? 'hi' : 'en').then(function (r) { if (!to.value.trim()) { to.value = r[0]; to.dispatchEvent(new Event('input')); } }).catch(function (e) { A.toast(e.message, true); }).then(function () { busy.hidden = true; });
    };
    en.addEventListener('blur', function () { auto(en, hi); }); hi.addEventListener('blur', function () { auto(hi, en); });
    [en, hi].forEach(function (x) { x.addEventListener('input', function () { if (o.onInput) o.onInput(); }); });
    return { el: el, en: en, hi: hi, get: function () { return { en: en.value.trim(), hi: hi.value.trim() }; }, set: function (v) { en.value = (v && v.en) || ''; hi.value = (v && v.hi) || ''; } };
  };
  /* fill every empty side of a {en,hi} string pair */
  A.fillPair = function (v) {
    v = v || { en: '', hi: '' };
    var from = v.en ? 'en' : v.hi ? 'hi' : null; if (!from || (v.en && v.hi)) return Promise.resolve(v);
    return A.translate([v[from]], A.other(from)).then(function (r) { var o = { en: v.en, hi: v.hi }; o[A.other(from)] = r[0]; return o; });
  };

  /* ---------- images: compress in the browser, store in the database ---------- */
  A.compress = function (file, maxW) {
    return createImageBitmap(file).then(function (bmp) {
      var w = Math.min(bmp.width, maxW || 1600), ratio = w / bmp.width, c = document.createElement('canvas'); c.width = w; c.height = Math.round(bmp.height * ratio);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      var q = .84, tryIt = function () { return new Promise(function (res) { c.toBlob(res, 'image/webp', q); }).then(function (b) { if (b && b.size > 1100000 && q > .5) { q -= .12; return tryIt(); } return b; }); };
      return tryIt();
    });
  };
  A.upload = function (file, maxW) {
    return A.compress(file, maxW).then(function (blob) {
      if (!blob) throw new Error('This image could not be read.');
      return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.onerror = rej; r.readAsDataURL(blob); });
    }).then(function (b64) { return A.api('POST', 'admin/upload', { mime: 'image/webp', name: file.name, data: b64 }); });
  };
  A.imageField = function (o) {
    var id = null, img = h('img', { class: 'thumb', alt: '', hidden: true }), file = h('input', { type: 'file', accept: 'image/*', hidden: true });
    var btn = h('button', { type: 'button', class: 'btn' }, o.label || 'Upload image'), clr = h('button', { type: 'button', class: 'btn ghost', hidden: true }, 'Remove'), lib = h('button', { type: 'button', class: 'btn ghost' }, 'Library');
    var set = function (v) { id = v || null; img.hidden = !id; clr.hidden = !id; if (id) img.src = 'api/img/' + id; if (o.onChange) o.onChange(id); };
    btn.onclick = function () { file.click(); };
    file.onchange = function () { if (!file.files[0]) return; btn.disabled = true; btn.textContent = 'Uploading\u2026'; A.upload(file.files[0], o.maxW).then(function (r) { set(r.id); }).catch(function (e) { A.toast(e.message, true); }).then(function () { btn.disabled = false; btn.textContent = o.label || 'Upload image'; file.value = ''; }); };
    clr.onclick = function () { set(null); };
    lib.onclick = function () { A.library().then(function (x) { if (x) set(x); }); };
    return { el: h('div', { class: 'imgf' }, img, h('div', { class: 'row' }, btn, lib, clr), file), get: function () { return id; }, set: set };
  };
  A.library = function () {
    return A.api('GET', 'admin/images').then(function (r) {
      return new Promise(function (res) {
        var m = h('div', { class: 'modal' }), close = function (v) { m.remove(); res(v); };
        m.appendChild(h('div', { class: 'modal-box' }, h('div', { class: 'row between' }, h('b', null, 'Image library'), h('button', { class: 'btn ghost', type: 'button', onclick: function () { close(null); } }, 'Close')),
          h('div', { class: 'lib' }, r.images.length ? r.images.map(function (i) { return h('button', { type: 'button', class: 'lib-i', onclick: function () { close(i.id); } }, h('img', { src: 'api/img/' + i.id, alt: i.name || '', loading: 'lazy' })); }) : h('p', { class: 'muted' }, 'No images uploaded yet.'))));
        document.body.appendChild(m);
      });
    });
  };

  /* ---------- paste cleaning: any AI tool / Google Docs / Word -> clean headings, lists, links, tables ---------- */
  var BLOCK = { h1: 'h2', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h4', h6: 'h4', p: 'p', ul: 'ul', ol: 'ol', li: 'li', blockquote: 'blockquote', table: 'table', thead: 'thead', tbody: 'tbody', tr: 'tr', th: 'th', td: 'td', hr: 'hr', pre: 'pre' };
  var INLINE = { strong: 'strong', b: 'strong', em: 'em', i: 'em', code: 'code', br: 'br' };
  var safeHref = function (u) { u = (u || '').trim(); return /^(https?:|mailto:|tel:|\/(?!\/)|#)/i.test(u) ? u : ''; };
  function walk(n) {
    if (n.nodeType === 3) return A.esc(n.nodeValue.replace(/\u00a0/g, ' '));
    if (n.nodeType !== 1) return '';
    var t = n.tagName.toLowerCase();
    if (/^(script|style|meta|link|head|title|svg|iframe|button|input|form|noscript)$/.test(t)) return '';
    var inner = Array.prototype.map.call(n.childNodes, walk).join('');
    if (t === 'b' && /^docs-internal-guid/.test(n.id || '')) return inner;
    if (t === 'span' || t === 'font') {
      var st = (n.getAttribute('style') || '').toLowerCase(), bold = /font-weight:\s*(bold|[6-9]00)/.test(st), it = /font-style:\s*italic/.test(st);
      if (inner.trim()) { if (bold) inner = '<strong>' + inner + '</strong>'; if (it) inner = '<em>' + inner + '</em>'; }
      return inner;
    }
    if (t === 'a') { var href = safeHref(n.getAttribute('href')); return href && inner.trim() ? '<a href="' + A.esc(href) + '">' + inner + '</a>' : inner; }
    if (t === 'img') { var s = n.getAttribute('src') || ''; return /^(https?:|\/api\/img\/)/.test(s) ? '<img src="' + A.esc(s) + '" alt="' + A.esc(n.getAttribute('alt') || '') + '">' : ''; }
    if (t === 'br') return '<br>';
    if (INLINE[t]) return inner.trim() ? '<' + INLINE[t] + '>' + inner + '</' + INLINE[t] + '>' : inner;
    if (t === 'hr') return '<hr>';
    if (BLOCK[t]) {
      var b = BLOCK[t];
      if (/^h[2-4]$/.test(b)) inner = inner.replace(/<\/?(strong|em)>/g, '').replace(/<br>/g, ' ');
      if (b === 'pre') return '<p><code>' + A.esc(n.textContent) + '</code></p>';
      if ((b === 'td' || b === 'th') && n.getAttribute('colspan')) return '<' + b + ' colspan="' + parseInt(n.getAttribute('colspan'), 10) + '">' + inner + '</' + b + '>';
      return '<' + b + '>' + inner + '</' + b + '>';
    }
    return /^(div|section|article|main|header|footer|aside|figure|figcaption|center|dl|dt|dd)$/.test(t) ? '\u0001' + inner + '\u0001' : inner;
  }
  function normalize(html) {
    var box = document.createElement('div');
    box.innerHTML = html.split('\u0001').join('<!--brk-->');
    var out = [], buf = '';
    var flush = function () { if (buf.replace(/<br>|\s|&nbsp;/g, '')) out.push('<p>' + buf.trim() + '</p>'); buf = ''; };
    Array.prototype.forEach.call(box.childNodes, function (c) {
      if (c.nodeType === 8) { flush(); return; }
      if (c.nodeType === 3) { buf += A.esc(c.nodeValue); return; }
      if (/^(P|H2|H3|H4|UL|OL|BLOCKQUOTE|TABLE|HR)$/.test(c.tagName)) { flush(); out.push(c.outerHTML); } else buf += c.outerHTML;
    });
    flush();
    return out.join('').replace(/<p>(\s|<br>|&nbsp;)*<\/p>/g, '').replace(/<li>\s*<p>([\s\S]*?)<\/p>\s*<\/li>/g, '<li>$1</li>');
  }
  A.cleanHtml = function (html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    return normalize(walk(doc.body));
  };

  /* markdown (what most AI tools give as plain text) -> html */
  function inline(s) {
    s = A.esc(s);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) { u = u.replace(/&amp;/g, '&'); return safeHref(u) ? '<a href="' + A.esc(u) + '">' + t + '</a>' : t; });
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2">$2</a>');
    s = s.replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, function (m, a, b) { return '<strong>' + (a || b) + '</strong>'; });
    s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
    return s;
  }
  A.looksMarkdown = function (t) { return /^\s{0,3}(#{1,6}\s|[-*+\u2022]\s|\d+[.)]\s|>\s|\|.+\|)/m.test(t) || /\*\*[^*]+\*\*/.test(t) || /\[[^\]]+\]\(https?:/.test(t); };
  A.md2html = function (text) {
    var lines = String(text).replace(/\r/g, '').split('\n'), out = [], i = 0, para = [], hasBlank = /\n\s*\n/.test(text);
    var flush = function () { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
    var li = /^(\s*)([-*+\u2022]|\d+[.)])\s+(.*)$/;
    while (i < lines.length) {
      var l = lines[i], m;
      if (/^\s*$/.test(l)) { flush(); i++; continue; }
      if (/^```/.test(l)) { flush(); var code = []; i++; while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]); i++; out.push('<p><code>' + A.esc(code.join(' ')) + '</code></p>'); continue; }
      if ((m = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l))) { flush(); var lv = m[1].length; out.push('<h' + (lv <= 2 ? 2 : lv === 3 ? 3 : 4) + '>' + inline(m[2].replace(/\*\*|__/g, '')) + '</h' + (lv <= 2 ? 2 : lv === 3 ? 3 : 4) + '>'); i++; continue; }
      if (/^\s*([-*_])\1{2,}\s*$/.test(l)) { flush(); out.push('<hr>'); i++; continue; }
      if ((m = /^\s*(\*\*|__)(.{2,90}?)\1\s*:?\s*$/.exec(l)) && (i + 1 >= lines.length || /^\s*$/.test(lines[i + 1]) || /^\s*[-*\d]/.test(lines[i + 1]) || /[?\uff1f]\s*(\*\*|__)?\s*:?$/.test(l) || /^\s*(\*\*|__)\s*(q|प्रश्न)\s*\d*\s*[.:)\-]/i.test(l))) { flush(); out.push('<h3>' + inline(m[2]) + '</h3>'); i++; continue; }
      if (/^\s*>/.test(l)) { flush(); var q = []; while (i < lines.length && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, '')); out.push('<blockquote><p>' + inline(q.join(' ')) + '</p></blockquote>'); continue; }
      if (/^\s*\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
        flush(); var rows = [l]; i += 2; while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++]);
        var cells = function (r) { return r.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return inline(c.trim()); }); };
        out.push('<table><thead><tr>' + cells(rows[0]).map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.slice(1).map(function (r) { return '<tr>' + cells(r).map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>');
        continue;
      }
      if (li.test(l)) {
        flush(); var stack = [], html = '';
        while (i < lines.length && (li.test(lines[i]) || (/^\s+\S/.test(lines[i]) && stack.length))) {
          var mm = li.exec(lines[i]);
          if (!mm) { html = html.replace(/<\/li>$/, ' ' + inline(lines[i].trim()) + '</li>'); i++; continue; }
          var ind = mm[1].replace(/\t/g, '  ').length, tag = /\d/.test(mm[2]) ? 'ol' : 'ul';
          while (stack.length && stack[stack.length - 1].ind > ind) { html += '</li></' + stack.pop().tag + '>'; }
          if (stack.length && stack[stack.length - 1].ind === ind) html += '</li>';
          else { html += '<' + tag + '>'; stack.push({ ind: ind, tag: tag }); }
          html += '<li>' + inline(mm[3]); i++;
        }
        while (stack.length) html += '</li></' + stack.pop().tag + '>';
        out.push(html.replace(/<li>(<(?:ul|ol)>)/g, '<li>$1')); continue;
      }
      if (hasBlank) para.push(l.trim()); else { out.push('<p>' + inline(l.trim()) + '</p>'); }
      i++;
    }
    flush();
    return out.join('');
  };

  /* FAQ section inside pasted content -> separate question/answer list (used for the FAQ schema for Google) */
  var FAQ_H = /faq|frequently asked|अक्सर पूछे|सामान्य प्रश्न|प्रश्नोत्तर|पूछे जाने वाले/i;
  var QPAT = /^(q(uestion)?\s*\d*\s*[.:)\-\u2013]|प्र(श्न)?\s*\d*\s*[.:)\-\u2013]|\d+\s*[.)])\s*/i;
  var APAT = /^(a(ns(wer)?)?\s*[.:)\-\u2013]|उ(त्तर)?\s*[.:)\-\u2013])\s*/i;
  A.extractFaq = function (html) {
    var box = document.createElement('div'); box.innerHTML = html || '';
    var kids = Array.prototype.slice.call(box.children), start = -1;
    for (var i = 0; i < kids.length; i++) if (/^H[23]$/.test(kids[i].tagName) && FAQ_H.test(kids[i].textContent)) { start = i; break; }
    if (start < 0) return { html: html, faq: [] };
    var lvl = kids[start].tagName, end = kids.length;
    for (var j = start + 1; j < kids.length; j++) if (kids[j].tagName === 'H2' || (lvl === 'H3' && kids[j].tagName === 'H3' && !/\?|^q/i.test(kids[j].textContent.trim()))) { end = j; break; }
    var sect = kids.slice(start + 1, end), faq = [], cur = null;
    var isQ = function (n) {
      var tx = n.textContent.trim(); if (!tx || tx.length > 260) return false;
      if (/^H[34]$/.test(n.tagName)) return true;
      if (n.tagName === 'P') { var only = n.children.length === 1 && n.firstElementChild.tagName === 'STRONG' && n.firstElementChild.textContent.trim() === tx; return only || (QPAT.test(tx) && /[?\uff1f]$/.test(tx)) || (/^q\s*\d*[.:)]/i.test(tx) && tx.length < 200 && !/\sa\s*[.:)]/i.test(tx)); }
      return false;
    };
    sect.forEach(function (n) {
      if (n.tagName === 'P' && /^q\s*\d*\s*[.:)]/i.test(n.textContent.trim()) && /\s(a|ans|answer)\s*[.:)]\s/i.test(n.textContent)) {
        var mm = /^(.*?)\s(?:a|ans|answer)\s*[.:)]\s*(.*)$/i.exec(n.textContent.trim()); if (mm) { faq.push({ q: mm[1].replace(QPAT, '').trim(), a: '<p>' + A.esc(mm[2]) + '</p>' }); cur = null; return; }
      }
      var st = n.tagName === 'P' && n.firstElementChild && n.firstElementChild.tagName === 'STRONG' ? n.firstElementChild : null;
      if (st && n.textContent.trim().length > st.textContent.trim().length + 3 && (/[?\uff1f]\s*$/.test(st.textContent.trim()) || QPAT.test(st.textContent.trim())) && n.firstChild === st) {
        cur = { q: st.textContent.trim().replace(QPAT, '').trim(), a: '' }; faq.push(cur);
        var restHtml = n.innerHTML.slice(n.innerHTML.indexOf('</strong>') + 9).replace(/^\s*(a(ns(wer)?)?|उत्तर)\s*[.:)\-\u2013]\s*/i, '').trim();
        if (restHtml) cur.a += '<p>' + restHtml + '</p>';
        return;
      }
      if (isQ(n)) { cur = { q: n.textContent.trim().replace(QPAT, '').trim(), a: '' }; faq.push(cur); }
      else if (cur) { var c = n.outerHTML.replace(/^(<p>)(<strong>)?\s*(a(ns(wer)?)?|उत्तर)\s*[.:)\-\u2013]\s*(<\/strong>)?/i, '$1'); cur.a += c; }
    });
    faq = faq.filter(function (f) { return f.q && f.a.replace(/<[^>]+>/g, '').trim(); });
    if (!faq.length) return { html: html, faq: [] };
    sect.concat([kids[start]]).forEach(function (n) { n.remove(); });
    return { html: box.innerHTML, faq: faq };
  };

  /* ---------- rich text editor ---------- */
  A.rich = function (o) {
    var area = h('div', { class: 'rte', contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': o.label || 'Content', lang: o.lang || '' });
    var src = h('textarea', { class: 'rte-src inp', hidden: true, spellcheck: 'false' }), srcOn = false;
    var change = function () { if (o.onChange) o.onChange(); };
    var cmd = function (c, v) { area.focus(); document.execCommand(c, false, v || null); change(); };
    var blockBtn = function (label, tag, title) { return h('button', { type: 'button', class: 'tb', title: title || label, onclick: function () { cmd('formatBlock', '<' + tag + '>'); } }, label); };
    var bar = h('div', { class: 'toolbar' },
      blockBtn('H2', 'h2', 'Heading 2'), blockBtn('H3', 'h3', 'Heading 3'), blockBtn('P', 'p', 'Paragraph'),
      h('button', { type: 'button', class: 'tb', title: 'Bold', onclick: function () { cmd('bold'); } }, h('b', null, 'B')),
      h('button', { type: 'button', class: 'tb', title: 'Italic', onclick: function () { cmd('italic'); } }, h('i', null, 'I')),
      h('button', { type: 'button', class: 'tb', title: 'Bullet list', onclick: function () { cmd('insertUnorderedList'); } }, '\u2022 List'),
      h('button', { type: 'button', class: 'tb', title: 'Numbered list', onclick: function () { cmd('insertOrderedList'); } }, '1. List'),
      blockBtn('\u275D', 'blockquote', 'Quote'),
      h('button', { type: 'button', class: 'tb', title: 'Add link', onclick: function () { var sel = getSelection(); var u = prompt('Link URL (https://...)'); if (u && safeHref(u)) cmd('createLink', u); } }, 'Link'),
      h('button', { type: 'button', class: 'tb', title: 'Remove link', onclick: function () { cmd('unlink'); } }, 'Unlink'),
      h('button', { type: 'button', class: 'tb', title: 'Table', onclick: function () { var r = parseInt(prompt('Rows (including header)', '4'), 10), c = parseInt(prompt('Columns', '3'), 10); if (!(r > 0 && c > 0)) return; var t = '<table><thead><tr>' + '<th>Heading</th>'.repeat(c) + '</tr></thead><tbody>' + ('<tr>' + '<td>Text</td>'.repeat(c) + '</tr>').repeat(r - 1) + '</tbody></table><p></p>'; cmd('insertHTML', t); } }, 'Table'),
      h('button', { type: 'button', class: 'tb', title: 'Insert image', onclick: function () { var f = h('input', { type: 'file', accept: 'image/*' }); f.onchange = function () { A.upload(f.files[0], 1000).then(function (r) { cmd('insertHTML', '<img src="/api/img/' + r.id + '" alt="">'); }).catch(function (e) { A.toast(e.message, true); }); }; f.click(); } }, 'Image'),
      h('button', { type: 'button', class: 'tb', title: 'Divider', onclick: function () { cmd('insertHorizontalRule'); } }, '\u2015'),
      h('button', { type: 'button', class: 'tb', title: 'Clean up formatting', onclick: function () { area.innerHTML = normalize(walk(area)); change(); } }, 'Clean'),
      h('button', { type: 'button', class: 'tb', title: 'Edit HTML', onclick: function () { srcOn = !srcOn; if (srcOn) { src.value = area.innerHTML; } else { area.innerHTML = A.cleanHtml(src.value); change(); } src.hidden = !srcOn; area.hidden = srcOn; } }, '</>'));
    area.addEventListener('paste', function (e) {
      e.preventDefault();
      var cd = e.clipboardData, html = cd.getData('text/html'), text = cd.getData('text/plain'), out;
      var structured = /<(h[1-6]|ul|ol|table|strong|b)\b/i.test(html);
      if (html && (structured || !A.looksMarkdown(text))) out = A.cleanHtml(html); else out = A.md2html(text);
      document.execCommand('insertHTML', false, out); change(); if (o.onPaste) setTimeout(o.onPaste, 0);
    });
    area.addEventListener('input', change);
    if (o.mini) Array.prototype.slice.call(bar.children).forEach(function (b) { if (['Bold', 'Italic', 'Bullet list', 'Add link', 'Unlink'].indexOf(b.title) < 0) b.remove(); });
    var wrap = h('div', { class: 'rich' + (o.mini ? ' mini' : '') }, bar, area, src);
    return {
      el: wrap, area: area,
      get: function () { return A.cleanHtml(srcOn ? src.value : area.innerHTML); },
      set: function (v) { area.innerHTML = v || ''; src.value = v || ''; }
    };
  };
})();
