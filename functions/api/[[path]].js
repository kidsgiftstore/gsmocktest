/* One catch-all router for /api/*. D1 = database, AI = Workers AI (translation). */
import { postMeta, fullPost, HttpError, json, getDB, checkLogin, makeCookie, clearCookie, isAdmin, cleanHtml, slugify, str, stripTags } from '../_lib.js';

const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const now = () => new Date().toISOString();
const num = (v, d = 0) => { if (v == null || v === '') return d; v = Number(v); return Number.isFinite(v) ? v : d; };

export async function onRequest(ctx) {
  const { request: req, env } = ctx;
  const url = new URL(req.url);
  const parts = (ctx.params.path || []).map(String);
  const route = parts.join('/');
  try {
    const res = await handle(req, env, url, parts, route);
    return res;
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    return json({ error: 'Server error: ' + (e && e.message || e) }, 500);
  }
}

async function handle(req, env, url, parts, route) {
  const M = req.method, db = await getDB(env);
  const secure = url.protocol === 'https:';

  /* ---------- auth ---------- */
  if (route === 'login' && M === 'POST') {
    const ip = req.headers.get('cf-connecting-ip') || 'x';
    const recent = await db.prepare('SELECT COUNT(*) c FROM login_fails WHERE ip=? AND ts>?').bind(ip, Date.now() - 15 * 60e3).first();
    if (recent && recent.c >= 8) throw new HttpError(429, 'Too many wrong attempts. Please try again after 15 minutes.');
    const b = await req.json().catch(() => ({}));
    if (!(await checkLogin(env, str(b.user, 100), str(b.pass, 200)))) {
      await db.prepare('INSERT INTO login_fails (ip, ts) VALUES (?, ?)').bind(ip, Date.now()).run();
      await new Promise((r) => setTimeout(r, 500));
      throw new HttpError(401, 'Wrong username or password.');
    }
    await db.prepare('DELETE FROM login_fails WHERE ip=?').bind(ip).run();
    return json({ ok: true }, 200, { 'set-cookie': await makeCookie(env, env.ADMIN_USER, secure) });
  }
  if (route === 'logout' && M === 'POST') return json({ ok: true }, 200, { 'set-cookie': clearCookie() });

  /* ---------- admin area ---------- */
  if (parts[0] === 'admin') {
    if (!(await isAdmin(req, env))) throw new HttpError(401, 'Login required.');
    if (M !== 'GET' && req.headers.get('x-requested-with') !== 'gsadmin') throw new HttpError(403, 'Bad request.');
    return admin(req, env, db, url, parts.slice(1), M);
  }

  /* ---------- public ---------- */
  if (M === 'GET') return pub(req, env, db, url, parts, route);
  if (route === 'vote' && M === 'POST') {
    const b = await req.json().catch(() => ({}));
    const id = str(b.id, 120), v = b.v === 'like' ? 'likes' : b.v === 'dislike' ? 'dislikes' : null;
    const prev = b.prev === 'like' ? 'likes' : b.prev === 'dislike' ? 'dislikes' : null;
    if (!id) throw new HttpError(400, 'id missing');
    await db.prepare('INSERT OR IGNORE INTO votes (test_id) VALUES (?)').bind(id).run();
    if (prev && prev !== v) await db.prepare(`UPDATE votes SET ${prev}=MAX(0,${prev}-1) WHERE test_id=?`).bind(id).run();
    if (v && v !== prev) await db.prepare(`UPDATE votes SET ${v}=${v}+1 WHERE test_id=?`).bind(id).run();
    const r = await db.prepare('SELECT likes l, dislikes d FROM votes WHERE test_id=?').bind(id).first();
    return json(r || { l: 0, d: 0 });
  }
  throw new HttpError(404, 'Not found');
}

/* ======================== public GET ======================== */
const testMeta = (r) => ({ id: r.id, cat: r.cat, exam: r.exam, type: r.type, year: r.year, free: !!r.free, level: r.level, title: { en: r.title_en, hi: r.title_hi }, questions: r.questions, minutes: r.minutes, marks: r.marks, neg: r.neg, sections: r.sections, sectionwise: !!r.sectionwise, img: r.img, src: 'api' });

async function pub(req, env, db, url, parts, route) {
  if (route === 'home') {
    const heroRow = await db.prepare("SELECT v FROM settings WHERE k='hero'").first();
    const posts = (await db.prepare("SELECT * FROM posts WHERE status='published' AND pub_date<=? ORDER BY pub_date DESC, id DESC LIMIT 60").bind(today()).all()).results || [];
    const blog = posts.filter((p) => p.kind === 'blog').slice(0, 6).map(postMeta);
    const ca = posts.filter((p) => p.kind === 'ca').slice(0, 10).map(postMeta);
    return json({ hero: heroRow ? JSON.parse(heroRow.v) : [], blog, ca }, 200, { 'cache-control': 'public, max-age=60' });
  }
  if (route === 'categories') {
    const r = await db.prepare("SELECT v FROM settings WHERE k='categories'").first();
    return json({ categories: r ? JSON.parse(r.v) : [] }, 200, { 'cache-control': 'public, max-age=60' });
  }
  if (route === 'tests') {
    const rows = (await db.prepare("SELECT * FROM tests WHERE status='published' ORDER BY updated DESC").all()).results || [];
    return json({ tests: rows.map(testMeta) }, 200, { 'cache-control': 'public, max-age=60' });
  }
  if (parts[0] === 'test' && parts[1]) {
    const r = await db.prepare("SELECT data FROM tests WHERE id=? AND status='published'").bind(parts[1]).first();
    if (!r) throw new HttpError(404, 'Test not found');
    return new Response(r.data, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60' } });
  }
  if (route === 'votes') {
    const ids = (url.searchParams.get('ids') || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 80);
    const out = {};
    if (ids.length) {
      const rows = (await db.prepare(`SELECT test_id, likes, dislikes FROM votes WHERE test_id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results || [];
      rows.forEach((r) => (out[r.test_id] = { l: r.likes, d: r.dislikes }));
    }
    return json(out, 200, { 'cache-control': 'public, max-age=20' });
  }
  if (route === 'posts') {
    const kind = url.searchParams.get('kind'), q = (url.searchParams.get('q') || '').trim();
    const limit = Math.min(60, num(url.searchParams.get('limit'), 12)), off = Math.max(0, num(url.searchParams.get('offset'), 0));
    const w = ["status='published'", 'pub_date<=?'], a = [today()];
    if (kind === 'blog' || kind === 'ca') { w.push('kind=?'); a.push(kind); }
    if (q) { w.push('(title_en LIKE ? OR title_hi LIKE ? OR excerpt_en LIKE ? OR excerpt_hi LIKE ?)'); a.push(...Array(4).fill('%' + q + '%')); }
    const rows = (await db.prepare(`SELECT * FROM posts WHERE ${w.join(' AND ')} ORDER BY pub_date DESC, id DESC LIMIT ? OFFSET ?`).bind(...a, limit, off).all()).results || [];
    return json({ posts: rows.map(postMeta) }, 200, { 'cache-control': 'public, max-age=60' });
  }
  if (parts[0] === 'post' && parts[1]) {
    const r = await db.prepare("SELECT * FROM posts WHERE slug=? AND status='published' AND pub_date<=?").bind(decodeURIComponent(parts[1]), today()).first();
    if (!r) throw new HttpError(404, 'Post not found');
    return json(fullPost(r), 200, { 'cache-control': 'public, max-age=60' });
  }
  if (parts[0] === 'img' && parts[1]) {
    const r = await db.prepare('SELECT mime, data FROM images WHERE id=?').bind(num(parts[1])).first();
    if (!r) throw new HttpError(404, 'Image not found');
    const bin = Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0));
    return new Response(bin, { headers: { 'content-type': r.mime, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  }
  throw new HttpError(404, 'Not found');
}
/* ======================== admin ======================== */
function cleanFaq(list) {
  return (Array.isArray(list) ? list : []).slice(0, 40).map((f) => ({ q: str(stripTags(f && f.q), 400), a: cleanHtml(str(f && f.a, 6000)) })).filter((f) => f.q && f.a);
}
function cleanQuestion(q, i) {
  const bi = (o, n) => ({ en: str(o && o.en, n), hi: str(o && o.hi, n) });
  const opts = (o) => ({ en: (o && Array.isArray(o.en) ? o.en : []).slice(0, 6).map((x) => str(x, 400)), hi: (o && Array.isArray(o.hi) ? o.hi : []).slice(0, 6).map((x) => str(x, 400)) });
  const out = { q: bi(q.q, 3000), o: opts(q.o), a: Math.trunc(num(q.a, 0)) };
  if (!out.q.en && !out.q.hi) throw new HttpError(400, `Question ${i + 1}: question text is empty.`);
  const n = Math.max(out.o.en.length, out.o.hi.length);
  if (n < 2) throw new HttpError(400, `Question ${i + 1}: at least 2 options are needed.`);
  if (out.a < 0 || out.a >= n) throw new HttpError(400, `Question ${i + 1}: correct answer is out of range.`);
  const e = bi(q.e, 4000); if (e.en || e.hi) out.e = e;
  return out;
}
function buildTest(b) {
  const id = slugify(b.id || (b.title && (b.title.en || b.title.hi)));
  if (!id) throw new HttpError(400, 'Test id/title is needed.');
  const title = { en: str(b.title && b.title.en, 200), hi: str(b.title && b.title.hi, 200) };
  if (!title.en && !title.hi) throw new HttpError(400, 'Title is needed.');
  const meta = b.meta || {};
  const type = ['full', 'sectional', 'practice', 'pyq'].includes(meta.type) ? meta.type : 'full';
  const marking = { correct: num(b.marking && b.marking.correct, 1), wrong: Math.max(0, num(b.marking && b.marking.wrong, 0)) };
  const sections = (Array.isArray(b.sections) ? b.sections : []).slice(0, 12).map((s, si) => {
    const sec = { id: slugify(s.id || (s.name && s.name.en) || 'section-' + (si + 1)) || 'section-' + (si + 1), name: { en: str(s.name && s.name.en, 120), hi: str(s.name && s.name.hi, 120) }, questions: (Array.isArray(s.questions) ? s.questions : []).slice(0, 300).map(cleanQuestion) };
    if (s.marking) sec.marking = { correct: num(s.marking.correct, marking.correct), wrong: Math.max(0, num(s.marking.wrong, 0)) };
    if (b.sectionwise && s.minutes) sec.minutes = Math.max(1, Math.trunc(num(s.minutes, 10)));
    return sec;
  }).filter((s) => s.questions.length);
  if (!sections.length) throw new HttpError(400, 'At least one section with questions is needed.');
  const duration = Math.max(1, Math.trunc(num(b.duration, 30)));
  let qn = 0, marks = 0, neg = 0;
  sections.forEach((s) => { const m = s.marking || marking; qn += s.questions.length; marks += s.questions.length * m.correct; neg = Math.max(neg, m.wrong); });
  const test = { id, title, meta: { cat: str(meta.cat, 40) || 'other', exam: str(meta.exam, 80), type, free: meta.free !== false, level: str(meta.level, 40), year: str(meta.year, 10) }, duration, sectionwise: !!b.sectionwise, marking, sections };
  if (b.sectionwise) test.sections.forEach((s, i) => { if (!s.minutes) s.minutes = Math.max(1, Math.round(duration / test.sections.length)); });
  return { test, id, row: { cat: test.meta.cat, exam: test.meta.exam, type, year: test.meta.year, free: test.meta.free ? 1 : 0, level: test.meta.level, title_en: title.en, title_hi: title.hi, questions: qn, minutes: duration, marks: Math.round(marks * 100) / 100, neg, sections: sections.length, sectionwise: test.sectionwise ? 1 : 0 } };
}

async function admin(req, env, db, url, p, M) {
  const route = p.join('/');
  if (route === 'me') return json({ ok: true, user: env.ADMIN_USER, ai: !!env.AI });

  /* ----- posts (blog + daily current affairs) ----- */
  if (route === 'posts' && M === 'GET') {
    const kind = url.searchParams.get('kind');
    const rows = (await db.prepare(`SELECT * FROM posts ${kind ? 'WHERE kind=?' : ''} ORDER BY pub_date DESC, id DESC LIMIT 300`).bind(...(kind ? [kind] : [])).all()).results || [];
    return json({ posts: rows.map((r) => ({ ...postMeta(r), status: r.status })) });
  }
  if (p[0] === 'post' && p[1] && M === 'GET') {
    const r = await db.prepare('SELECT * FROM posts WHERE id=?').bind(num(p[1])).first();
    if (!r) throw new HttpError(404, 'Not found');
    return json(fullPost(r));
  }
  if (route === 'post' && M === 'PUT') {
    const b = await req.json().catch(() => ({}));
    const kind = b.kind === 'ca' ? 'ca' : 'blog';
    const title = { en: str(b.title && b.title.en, 250), hi: str(b.title && b.title.hi, 250) };
    if (!title.en && !title.hi) throw new HttpError(400, 'Title is needed.');
    const slug = slugify(b.slug || title.en || title.hi) || 'post-' + Date.now();
    const bd = b.body || {}, faq = b.faq || {}, seo = b.seo || {};
    const data = {
      body_en: cleanHtml(str(bd.en, 400000)), body_hi: cleanHtml(str(bd.hi, 400000)),
      faq_en: cleanFaq(faq.en), faq_hi: cleanFaq(faq.hi),
      seo: { title: { en: str(seo.title && seo.title.en, 120), hi: str(seo.title && seo.title.hi, 120) }, desc: { en: str(seo.desc && seo.desc.en, 320), hi: str(seo.desc && seo.desc.hi, 320) }, kw: str(seo.kw, 120), canonical: str(seo.canonical, 300), noindex: !!seo.noindex },
      tags: (Array.isArray(b.tags) ? b.tags : []).slice(0, 15).map((t) => str(t, 40)).filter(Boolean),
      imgAlt: { en: str(b.imgAlt && b.imgAlt.en, 200), hi: str(b.imgAlt && b.imgAlt.hi, 200) },
      author: str(b.author, 80)
    };
    const status = b.status === 'published' ? 'published' : 'draft';
    const vals = [slug, kind, status, str(b.date, 10) || today(), b.img ? num(b.img) : null, str(b.cat, 40), title.en, title.hi, str(b.excerpt && b.excerpt.en, 500), str(b.excerpt && b.excerpt.hi, 500), JSON.stringify(data), now()];
    try {
      if (b.id) {
        await db.prepare('UPDATE posts SET slug=?, kind=?, status=?, pub_date=?, img=?, cat=?, title_en=?, title_hi=?, excerpt_en=?, excerpt_hi=?, data=?, updated=? WHERE id=?').bind(...vals, num(b.id)).run();
        return json({ ok: true, id: num(b.id), slug });
      }
      const r = await db.prepare('INSERT INTO posts (slug, kind, status, pub_date, img, cat, title_en, title_hi, excerpt_en, excerpt_hi, data, updated) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').bind(...vals).run();
      return json({ ok: true, id: r.meta.last_row_id, slug });
    } catch (e) {
      if (/UNIQUE/i.test(String(e && e.message))) throw new HttpError(409, 'This slug is already used. Please change the slug.');
      throw e;
    }
  }
  if (p[0] === 'post' && p[1] && M === 'DELETE') { await db.prepare('DELETE FROM posts WHERE id=?').bind(num(p[1])).run(); return json({ ok: true }); }

  /* ----- model papers ----- */
  if (route === 'tests' && M === 'GET') {
    const rows = (await db.prepare('SELECT * FROM tests ORDER BY updated DESC LIMIT 500').all()).results || [];
    return json({ tests: rows.map((r) => ({ ...({ id: r.id, cat: r.cat, exam: r.exam, type: r.type, year: r.year, questions: r.questions, minutes: r.minutes, marks: r.marks, title: { en: r.title_en, hi: r.title_hi } }), status: r.status })) });
  }
  if (p[0] === 'test' && p[1] && M === 'GET') {
    const r = await db.prepare('SELECT * FROM tests WHERE id=?').bind(p[1]).first();
    if (!r) throw new HttpError(404, 'Not found');
    return json({ test: JSON.parse(r.data), status: r.status, img: r.img });
  }
  if (route === 'test' && M === 'PUT') {
    const b = await req.json().catch(() => ({}));
    const { test, id, row } = buildTest(b.test || {});
    const status = b.status === 'published' ? 'published' : 'draft';
    const exists = await db.prepare('SELECT id FROM tests WHERE id=?').bind(id).first();
    if (exists && b.isNew) throw new HttpError(409, 'This test id already exists. Change the id/title.');
    const cols = ['cat', 'exam', 'type', 'year', 'free', 'level', 'title_en', 'title_hi', 'questions', 'minutes', 'marks', 'neg', 'sections', 'sectionwise'];
    const img = b.img ? num(b.img) : null;
    if (exists) await db.prepare(`UPDATE tests SET ${cols.map((c) => c + '=?').join(', ')}, status=?, img=?, data=?, updated=? WHERE id=?`).bind(...cols.map((c) => row[c]), status, img, JSON.stringify(test), now(), id).run();
    else await db.prepare(`INSERT INTO tests (id, ${cols.join(', ')}, status, img, data, updated) VALUES (?, ${cols.map(() => '?').join(', ')}, ?, ?, ?, ?)`).bind(id, ...cols.map((c) => row[c]), status, img, JSON.stringify(test), now()).run();
    return json({ ok: true, id });
  }
  if (p[0] === 'test' && p[1] && M === 'DELETE') { await db.prepare('DELETE FROM tests WHERE id=?').bind(p[1]).run(); return json({ ok: true }); }

  /* ----- exam categories (menu, hero covers, filters). Empty = use data/categories.json ----- */
  if (route === 'categories' && M === 'GET') { const r = await db.prepare("SELECT v FROM settings WHERE k='categories'").first(); return json({ categories: r ? JSON.parse(r.v) : [] }); }
  if (route === 'categories' && M === 'PUT') {
    const b = await req.json().catch(() => ({}));
    const bi = (o, n) => ({ en: str(o && o.en, n), hi: str(o && o.hi, n) });
    const seen = {};
    const categories = (Array.isArray(b.categories) ? b.categories : []).slice(0, 40).map((k) => {
      const id = slugify(k.id || (k.name && k.name.en)); if (!id || seen[id]) return null; seen[id] = 1;
      const col = /^#[0-9a-fA-F]{6}$/.test(k.color || '') ? k.color : '#4d5560';
      return { id, icon: str(k.icon, 8) || id.slice(0, 4).toUpperCase(), color: col, name: bi(k.name, 60), exams: (String(k.exams || '').split(/\s*[·,\n]\s*/).map((x) => str(x, 40).trim()).filter(Boolean).slice(0, 40)).join(' · '), desc: bi(k.desc, 160) };
    }).filter((k) => k && (k.name.en || k.name.hi));
    await db.prepare("INSERT INTO settings (k, v) VALUES ('categories', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(JSON.stringify(categories)).run();
    return json({ ok: true, count: categories.length });
  }

  /* ----- hero slides ----- */
  if (route === 'hero' && M === 'GET') { const r = await db.prepare("SELECT v FROM settings WHERE k='hero'").first(); return json({ hero: r ? JSON.parse(r.v) : [] }); }
  if (route === 'hero' && M === 'PUT') {
    const b = await req.json().catch(() => ({}));
    const bi = (o, n) => ({ en: str(o && o.en, n), hi: str(o && o.hi, n) });
    const hero = (Array.isArray(b.hero) ? b.hero : []).slice(0, 12).map((s) => ({ img: num(s.img) || null, title: bi(s.title, 120), sub: bi(s.sub, 200), btn: bi(s.btn, 40), link: str(s.link, 300) })).filter((s) => s.img);
    await db.prepare("INSERT INTO settings (k, v) VALUES ('hero', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(JSON.stringify(hero)).run();
    return json({ ok: true });
  }

  /* ----- images (client compresses first; stored as base64 text in D1) ----- */
  if (route === 'upload' && M === 'POST') {
    const b = await req.json().catch(() => ({}));
    const mime = ['image/jpeg', 'image/png', 'image/webp'].includes(b.mime) ? b.mime : null;
    const data = str(b.data, 1900000);
    if (!mime || !/^[A-Za-z0-9+/=]+$/.test(data)) throw new HttpError(400, 'Only JPG, PNG or WebP images are allowed.');
    if (data.length > 1500000) throw new HttpError(413, 'Image is too large (max ~1 MB after compression).');
    const r = await db.prepare('INSERT INTO images (mime, name, data, created) VALUES (?,?,?,?)').bind(mime, str(b.name, 120), data, now()).run();
    return json({ ok: true, id: r.meta.last_row_id, url: '/api/img/' + r.meta.last_row_id });
  }
  if (route === 'images' && M === 'GET') {
    const rows = (await db.prepare('SELECT id, name, created FROM images ORDER BY id DESC LIMIT 60').all()).results || [];
    return json({ images: rows });
  }

  /* ----- auto translation Hindi <-> English (Cloudflare Workers AI, model m2m100) ----- */
  if (route === 'translate' && M === 'POST') {
    if (!env.AI) throw new HttpError(503, 'Workers AI binding "AI" is not set. Cloudflare Pages > Settings > Bindings > Workers AI (variable name: AI).');
    const b = await req.json().catch(() => ({}));
    const to = b.to === 'hi' ? 'hindi' : 'english', from = b.to === 'hi' ? 'english' : 'hindi';
    const texts = (Array.isArray(b.texts) ? b.texts : []).slice(0, 40).map((t) => str(t, 1500));
    const out = new Array(texts.length).fill('');
    let next = 0;
    const worker = async () => {
      while (next < texts.length) {
        const i = next++; const t = texts[i];
        if (!t.trim() || !/[\p{L}]/u.test(t)) { out[i] = t; continue; }
        try { const r = await env.AI.run('@cf/meta/m2m100-1.2b', { text: t, source_lang: from, target_lang: to }); out[i] = (r && r.translated_text) || t; } catch (e) { out[i] = t; }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    return json({ out });
  }
  throw new HttpError(404, 'Not found');
}
