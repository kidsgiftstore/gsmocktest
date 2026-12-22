/**
 * GS Mock Test Worker
 *  - serves the static site from ./public (Cloudflare static assets)
 *  - /api/login, /api/logout, /api/me         admin session (HttpOnly cookie)
 *  - /api/admin/*                              admin API (needs a valid session)
 *  - /data/index.json, /data/blog.json, /data/tests/*   static data merged with tests and posts saved from the admin (KV)
 *
 * Secrets (set in Cloudflare, never in this repo):  ADMIN_USER, ADMIN_PASS, and optionally SESSION_SECRET
 * KV binding:  DB
 */

const enc = new TextEncoder();
const SESSION_SECONDS = 60 * 60 * 12; // 12 hours
const MAX_BODY = 1024 * 1024 * 2; // 2 MB
const MAX_IMAGE = 1024 * 1024 * 1.5; // 1.5 MB per banner image
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ID_RE = /^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$|^[a-z0-9]$/;

/* ---------- helpers ---------- */
const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}

async function digest(s) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
}

/** Constant-time string comparison (compares SHA-256 hashes so lengths do not leak). */
async function safeEqual(a, b) {
  const x = await digest(String(a)), y = await digest(String(b));
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clean = (s, max) => String(s == null ? '' : s).slice(0, max);

function sessionSecret(env) {
  return env.SESSION_SECRET || `gsmt|${env.ADMIN_USER}|${env.ADMIN_PASS}`;
}

function getCookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

async function makeSession(env) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  return `${exp}.${await hmac(sessionSecret(env), 'v1.' + exp)}`;
}

async function isAuthed(request, env) {
  if (!env.ADMIN_USER || !env.ADMIN_PASS) return false;
  const tok = getCookie(request, 'gs_admin');
  const dot = tok.indexOf('.');
  if (dot < 1) return false;
  const exp = Number(tok.slice(0, dot));
  if (!exp || exp < Date.now() / 1000) return false;
  return safeEqual(tok.slice(dot + 1), await hmac(sessionSecret(env), 'v1.' + exp));
}

function cookieHeader(value, url, maxAge) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `gs_admin=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

async function readJSON(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY) throw new Error('Request too large');
  const text = await request.text();
  if (text.length > MAX_BODY) throw new Error('Request too large');
  return JSON.parse(text);
}

/* ---------- KV data ---------- */
async function kvGet(env, key, fallback) {
  const v = await env.DB.get(key, 'json');
  return v == null ? fallback : v;
}
const kvPut = (env, key, value) => env.DB.put(key, JSON.stringify(value));

async function staticJSON(env, request, path) {
  const res = await env.ASSETS.fetch(new Request(new URL(path, request.url).toString()));
  return res.ok ? res.json() : null;
}

/* ---------- validation ---------- */
function validateTest(t, id) {
  const bad = (m) => ({ error: m });
  if (!t || typeof t !== 'object') return bad('Invalid test data');
  if (!ID_RE.test(id)) return bad('Test ID can have only small letters, numbers and hyphens');
  if (!t.title || !clean(t.title.en, 200).trim()) return bad('English title is required');
  if (!Array.isArray(t.sections) || !t.sections.length || t.sections.length > 30) return bad('Add at least one section');
  const marking = t.marking || {};
  const correct = Number(marking.correct), wrong = Number(marking.wrong || 0);
  if (!(correct > 0) || !(wrong >= 0)) return bad('Marking is invalid');
  const sectionwise = !!t.sectionwise;
  let total = 0, mins = 0;
  const sections = [];
  for (const s of t.sections) {
    if (!s || !s.name || !clean(s.name.en, 120).trim()) return bad('Every section needs an English name');
    if (!Array.isArray(s.questions) || !s.questions.length || s.questions.length > 500) return bad(`Section "${s.name.en}" needs questions`);
    const qs = [];
    for (const q of s.questions) {
      const oe = q && q.o && q.o.en;
      if (!q || !q.q || !clean(q.q.en, 2000).trim()) return bad('A question text is empty');
      if (!Array.isArray(oe) || oe.length < 2 || oe.length > 6 || oe.some((x) => !clean(x, 500).trim())) return bad('Every question needs filled options');
      if (!Number.isInteger(q.a) || q.a < 0 || q.a >= oe.length) return bad('A correct answer is invalid');
      const item = { q: { en: clean(q.q.en, 2000) }, o: { en: oe.map((x) => clean(x, 500)) }, a: q.a, e: { en: clean(q.e && q.e.en, 4000) || '-' } };
      if (q.q.hi) item.q.hi = clean(q.q.hi, 2000);
      if (Array.isArray(q.o.hi) && q.o.hi.length === oe.length && q.o.hi.every(Boolean)) item.o.hi = q.o.hi.map((x) => clean(x, 500));
      if (q.e && q.e.hi) item.e.hi = clean(q.e.hi, 4000);
      qs.push(item);
    }
    const sec = { id: clean(s.id, 60) || 'section', name: { en: clean(s.name.en, 120), hi: clean(s.name.hi, 120) || clean(s.name.en, 120) }, questions: qs };
    if (sectionwise) {
      const m = Number(s.minutes);
      if (!(m > 0)) return bad(`Section "${s.name.en}" needs minutes`);
      sec.minutes = m;
      mins += m;
    }
    total += qs.length;
    sections.push(sec);
  }
  const duration = sectionwise ? mins : Number(t.duration) || 60;
  const meta = t.meta || {};
  const cleanMeta = {
    cat: clean(meta.cat, 40) || 'other', exam: clean(meta.exam, 100) || 'General Studies', examId: clean(meta.examId, 80),
    type: ['full', 'sectional', 'practice'].includes(meta.type) ? meta.type : 'full', free: true, level: clean(meta.level, 40) || 'Medium',
  };
  const title = { en: clean(t.title.en, 200), hi: clean(t.title.hi, 200) || clean(t.title.en, 200) };
  const test = { id, title, meta: cleanMeta, duration, sectionwise, marking: { correct, wrong }, sections };
  const entry = {
    id, file: `data/tests/${id}.json`, title, cat: cleanMeta.cat, exam: cleanMeta.exam, examId: cleanMeta.examId, type: cleanMeta.type,
    free: true, level: cleanMeta.level, questions: total, minutes: duration, marks: Math.round(total * correct * 100) / 100, wrong,
    sections: sections.length, sectionwise,
  };
  return { test, entry };
}

function validatePost(p, id) {
  const bad = (m) => ({ error: m });
  if (!p || typeof p !== 'object') return bad('Invalid post data');
  if (!ID_RE.test(id)) return bad('Post ID can have only small letters, numbers and hyphens');
  if (!p.title || !clean(p.title.en, 200).trim()) return bad('English title is required');
  if (!p.body || !clean(p.body.en, 60000).trim()) return bad('English article is required');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : new Date().toISOString().slice(0, 10);
  const pair = (o, max) => ({ en: clean(o && o.en, max), hi: clean(o && o.hi, max) || clean(o && o.en, max) });
  return { post: { id, date, cat: clean(p.cat, 40) || 'General', title: pair(p.title, 200), excerpt: pair(p.excerpt, 400), body: pair(p.body, 60000) } };
}

function validateBanners(body) {
  const items = body && body.items;
  if (!Array.isArray(items) || items.length > 10) return { error: 'You can keep up to 10 banners.' };
  const out = [];
  for (const b of items) {
    const image = clean(b && b.image, 500);
    if (!/^\/media\/[a-z0-9]{8,40}$/.test(image) && !/^https:\/\/[^\s"'<>]+$/.test(image)) return { error: 'A banner has an invalid image.' };
    const link = clean(b && b.link, 500).trim();
    if (link && !/^\/(?!\/)[^\s"'<>]*$/.test(link) && !/^https:\/\/[^\s"'<>]+$/.test(link)) return { error: 'Banner link must start with https:// or /' };
    out.push({ image, link, alt: clean(b && b.alt, 160), active: b.active !== false });
  }
  return { items: out };
}

/* ---------- public data (static + admin additions) ---------- */
async function serveData(request, env, url) {
  const path = url.pathname;
  const noCache = { 'cache-control': 'no-cache' };
  if (path.startsWith('/media/')) {
    const id = path.slice(7);
    if (!/^[a-z0-9]{8,40}$/.test(id)) return new Response('Not found', { status: 404 });
    const { value, metadata } = await env.DB.getWithMetadata('media:' + id, 'arrayBuffer');
    if (!value) return new Response('Not found', { status: 404 });
    return new Response(value, { headers: { 'content-type': (metadata && metadata.type) || 'image/jpeg', 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' } });
  }
  if (path === '/data/banners.json') {
    const b = await kvGet(env, 'banners', { items: [] });
    return json({ items: b.items.filter((x) => x.active !== false).map(({ image, link, alt }) => ({ image, link, alt })) }, 200, noCache);
  }
  if (path === '/data/index.json') {
    const base = (await staticJSON(env, request, '/data/index.json')) || { tests: [] };
    const idx = await kvGet(env, 'idx', { entries: [], hidden: [] });
    const own = new Set(idx.entries.map((e) => e.id));
    const hide = new Set(idx.hidden);
    base.tests = idx.entries.concat(base.tests.filter((t) => !own.has(t.id) && !hide.has(t.id)));
    return json(base, 200, noCache);
  }
  if (path === '/data/blog.json') {
    const base = (await staticJSON(env, request, '/data/blog.json')) || { posts: [] };
    const blog = await kvGet(env, 'blog', { posts: [], hidden: [] });
    const own = new Set(blog.posts.map((p) => p.id));
    const hide = new Set(blog.hidden);
    base.posts = blog.posts.concat(base.posts.filter((p) => !own.has(p.id) && !hide.has(p.id)));
    base.posts.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return json(base, 200, noCache);
  }
  const m = path.match(/^\/data\/tests\/([^/]+)\.json$/);
  if (m) {
    const id = m[1];
    if (id.startsWith('_')) return env.ASSETS.fetch(request);
    const idx = await kvGet(env, 'idx', { entries: [], hidden: [] });
    const custom = await env.DB.get('test:' + id, 'json');
    if (custom) return json(custom, 200, noCache);
    if (idx.hidden.includes(id)) return new Response('Not found', { status: 404 });
  }
  return env.ASSETS.fetch(request);
}

/* ---------- admin API ---------- */
async function adminApi(request, env, url) {
  const path = url.pathname.replace('/api/admin', '');
  const method = request.method;

  if (path === '/data' && method === 'GET') {
    const [baseIdx, baseBlog, idx, blog] = await Promise.all([
      staticJSON(env, request, '/data/index.json'), staticJSON(env, request, '/data/blog.json'),
      kvGet(env, 'idx', { entries: [], hidden: [] }), kvGet(env, 'blog', { posts: [], hidden: [] }),
    ]);
    const own = new Set(idx.entries.map((e) => e.id)), hide = new Set(idx.hidden);
    const tests = idx.entries.map((e) => ({ ...e, custom: true }))
      .concat(((baseIdx && baseIdx.tests) || []).filter((t) => !own.has(t.id) && !hide.has(t.id)).map((t) => ({ ...t, custom: false })));
    const ownP = new Set(blog.posts.map((p) => p.id)), hideP = new Set(blog.hidden);
    const posts = blog.posts.map((p) => ({ ...p, custom: true }))
      .concat(((baseBlog && baseBlog.posts) || []).filter((p) => !ownP.has(p.id) && !hideP.has(p.id)).map((p) => ({ ...p, custom: false })));
    return json({ tests, posts });
  }

  if (path === '/banners') {
    if (method === 'GET') return json(await kvGet(env, 'banners', { items: [] }));
    if (method === 'PUT') {
      const v = validateBanners(await readJSON(request));
      if (v.error) return json({ error: v.error }, 400);
      const old = await kvGet(env, 'banners', { items: [] });
      const keep = new Set(v.items.map((x) => x.image));
      for (const o of old.items) if (!keep.has(o.image) && o.image.startsWith('/media/')) await env.DB.delete('media:' + o.image.slice(7));
      await kvPut(env, 'banners', { items: v.items });
      return json({ ok: true, count: v.items.length });
    }
  }
  if (path === '/media' && method === 'POST') {
    const type = (request.headers.get('content-type') || '').split(';')[0].trim();
    if (!IMAGE_TYPES.includes(type)) return json({ error: 'Only JPG, PNG, WebP or GIF images are allowed.' }, 400);
    const buf = await request.arrayBuffer();
    if (buf.byteLength > MAX_IMAGE) return json({ error: 'Image is too large (max 1.5 MB).' }, 413);
    if (buf.byteLength < 100) return json({ error: 'Image is empty.' }, 400);
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    await env.DB.put('media:' + id, buf, { metadata: { type } });
    return json({ ok: true, url: '/media/' + id });
  }

  let m = path.match(/^\/test\/([^/]+)$/);
  if (m) {
    const id = decodeURIComponent(m[1]);
    if (method === 'GET') {
      const custom = await env.DB.get('test:' + id, 'json');
      if (custom) return json(custom);
      const res = await env.ASSETS.fetch(new Request(new URL(`/data/tests/${id}.json`, request.url)));
      return res.ok ? new Response(res.body, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }) : json({ error: 'Not found' }, 404);
    }
    if (method === 'PUT') {
      const v = validateTest(await readJSON(request), id);
      if (v.error) return json({ error: v.error }, 400);
      const idx = await kvGet(env, 'idx', { entries: [], hidden: [] });
      idx.entries = [v.entry].concat(idx.entries.filter((e) => e.id !== id));
      idx.hidden = idx.hidden.filter((x) => x !== id);
      await env.DB.put('test:' + id, JSON.stringify(v.test));
      await kvPut(env, 'idx', idx);
      return json({ ok: true, id, questions: v.entry.questions });
    }
    if (method === 'DELETE') {
      const idx = await kvGet(env, 'idx', { entries: [], hidden: [] });
      idx.entries = idx.entries.filter((e) => e.id !== id);
      const baseIdx = (await staticJSON(env, request, '/data/index.json')) || { tests: [] };
      if (baseIdx.tests.some((t) => t.id === id) && !idx.hidden.includes(id)) idx.hidden.push(id);
      await env.DB.delete('test:' + id);
      await kvPut(env, 'idx', idx);
      return json({ ok: true });
    }
  }

  m = path.match(/^\/post\/([^/]+)$/);
  if (m) {
    const id = decodeURIComponent(m[1]);
    if (method === 'PUT') {
      const v = validatePost(await readJSON(request), id);
      if (v.error) return json({ error: v.error }, 400);
      const blog = await kvGet(env, 'blog', { posts: [], hidden: [] });
      blog.posts = [v.post].concat(blog.posts.filter((p) => p.id !== id));
      blog.hidden = blog.hidden.filter((x) => x !== id);
      await kvPut(env, 'blog', blog);
      return json({ ok: true, id });
    }
    if (method === 'DELETE') {
      const blog = await kvGet(env, 'blog', { posts: [], hidden: [] });
      blog.posts = blog.posts.filter((p) => p.id !== id);
      const baseBlog = (await staticJSON(env, request, '/data/blog.json')) || { posts: [] };
      if (baseBlog.posts.some((p) => p.id === id) && !blog.hidden.includes(id)) blog.hidden.push(id);
      await kvPut(env, 'blog', blog);
      return json({ ok: true });
    }
  }
  return json({ error: 'Not found' }, 404);
}

/* ---------- entry ---------- */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (!path.startsWith('/api/')) {
      if (!env.DB) return env.ASSETS.fetch(request); // KV not ready: serve the plain static files
      return serveData(request, env, url);
    }

    try {
      if (!env.DB) return json({ error: 'Storage (KV binding "DB") is not set up yet.' }, 503);
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        const origin = request.headers.get('origin');
        if (!origin || new URL(origin).host !== url.host) return json({ error: 'Blocked (origin check)' }, 403);
      }

      if (path === '/api/me') return json({ ok: await isAuthed(request, env), configured: !!(env.ADMIN_USER && env.ADMIN_PASS) });

      if (path === '/api/login' && request.method === 'POST') {
        if (!env.ADMIN_USER || !env.ADMIN_PASS) return json({ error: 'Admin login is not configured. Add the ADMIN_USER and ADMIN_PASS secrets in Cloudflare.' }, 503);
        const ip = request.headers.get('cf-connecting-ip') || 'unknown';
        const rlKey = 'rl:' + ip;
        const tries = Number((await env.DB.get(rlKey)) || 0);
        if (tries >= 5) return json({ error: 'Too many wrong attempts. Try again after 15 minutes.' }, 429);
        let body;
        try { body = await readJSON(request); } catch (e) { return json({ error: 'Bad request' }, 400); }
        const okUser = await safeEqual(clean(body.user, 200), env.ADMIN_USER);
        const okPass = await safeEqual(clean(body.pass, 200), env.ADMIN_PASS);
        if (!(okUser && okPass)) {
          await env.DB.put(rlKey, String(tries + 1), { expirationTtl: 900 });
          await sleep(500);
          return json({ error: 'Wrong username or password.' }, 401);
        }
        await env.DB.delete(rlKey);
        return json({ ok: true }, 200, { 'set-cookie': cookieHeader(await makeSession(env), url, SESSION_SECONDS) });
      }

      if (path === '/api/logout' && request.method === 'POST') return json({ ok: true }, 200, { 'set-cookie': cookieHeader('', url, 0) });

      if (path.startsWith('/api/admin/')) {
        if (!(await isAuthed(request, env))) return json({ error: 'Please log in.' }, 401);
        return await adminApi(request, env, url);
      }
      return json({ error: 'Not found' }, 404);
    } catch (e) {
      return json({ error: 'Server error: ' + (e && e.message ? e.message : 'unknown') }, 500);
    }
  },
};
