/* Shared helpers for the Cloudflare Pages Functions backend. */
export class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

/* ---------- database (tables are created automatically on first use) ---------- */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, kind TEXT NOT NULL DEFAULT 'blog', status TEXT NOT NULL DEFAULT 'draft', pub_date TEXT, img INTEGER, cat TEXT DEFAULT '', title_en TEXT DEFAULT '', title_hi TEXT DEFAULT '', excerpt_en TEXT DEFAULT '', excerpt_hi TEXT DEFAULT '', data TEXT NOT NULL DEFAULT '{}', updated TEXT)`,
  `CREATE TABLE IF NOT EXISTS tests (id TEXT PRIMARY KEY, cat TEXT, exam TEXT, type TEXT DEFAULT 'full', year TEXT DEFAULT '', status TEXT DEFAULT 'draft', free INTEGER DEFAULT 1, level TEXT DEFAULT '', title_en TEXT, title_hi TEXT, questions INTEGER DEFAULT 0, minutes INTEGER DEFAULT 0, marks REAL DEFAULT 0, neg REAL DEFAULT 0, sections INTEGER DEFAULT 1, sectionwise INTEGER DEFAULT 0, img INTEGER, data TEXT NOT NULL, updated TEXT)`,
  `CREATE TABLE IF NOT EXISTS images (id INTEGER PRIMARY KEY AUTOINCREMENT, mime TEXT, name TEXT, data TEXT, created TEXT)`,
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS votes (test_id TEXT PRIMARY KEY, likes INTEGER DEFAULT 0, dislikes INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS login_fails (ip TEXT, ts INTEGER)`
];
let ready = false;
export async function getDB(env) {
  if (!env.DB) throw new HttpError(503, 'D1 database binding "DB" is not set. Cloudflare Pages > Settings > Bindings > D1 database (variable name: DB).');
  if (!ready) { await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s))); ready = true; }
  return env.DB;
}

/* ---------- admin session (signed cookie, credentials live in Cloudflare secrets, not in the repo) ---------- */
const enc = new TextEncoder();
const b64u = (bytes) => { let s = ''; bytes.forEach((b) => (s += String.fromCharCode(b))); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); };
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg))));
}
const safeEq = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const secretOf = (env) => env.SESSION_SECRET || 'gs|' + env.ADMIN_USER + '|' + env.ADMIN_PASS;

export async function checkLogin(env, user, pass) {
  if (!env.ADMIN_USER || !env.ADMIN_PASS) throw new HttpError(503, 'ADMIN_USER / ADMIN_PASS secrets are not set in Cloudflare.');
  const k = secretOf(env);
  const a = await hmac(k, 'u:' + user), b = await hmac(k, 'u:' + env.ADMIN_USER);
  const c = await hmac(k, 'p:' + pass), d = await hmac(k, 'p:' + env.ADMIN_PASS);
  return safeEq(a, b) & safeEq(c, d) ? true : false;
}
export async function makeCookie(env, user, secure) {
  const payload = b64u(enc.encode(JSON.stringify({ u: user, exp: Date.now() + 7 * 864e5 })));
  const sig = await hmac(secretOf(env), payload);
  return `gs_admin=${payload}.${sig}; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800${secure ? '; Secure' : ''}`;
}
export const clearCookie = () => 'gs_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0';
export async function isAdmin(req, env) {
  if (!env.ADMIN_USER || !env.ADMIN_PASS) return false;
  const m = /(?:^|;\s*)gs_admin=([^;]+)/.exec(req.headers.get('cookie') || '');
  if (!m) return false;
  const [payload, sig] = m[1].split('.');
  if (!payload || !sig) return false;
  if (!safeEq(sig, await hmac(secretOf(env), payload))) return false;
  try { const p = JSON.parse(unb64u(payload)); return p.exp > Date.now() && p.u === env.ADMIN_USER; } catch (e) { return false; }
}

/* ---------- text helpers ---------- */
export const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slugify = (s) => String(s || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 90);
export const str = (v, max = 500) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, max);

/* Whitelist HTML sanitizer (server side guard; the editor also cleans pasted content). */
const OK = new Set(['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'a', 'strong', 'b', 'em', 'i', 'u', 'br', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'img', 'hr', 'figure', 'figcaption', 'code', 'pre']);
const VOID = new Set(['br', 'img', 'hr']);
const safeUrl = (u, img) => {
  u = String(u || '').trim().replace(/[\u0000-\u001f\s]+/g, '');
  if (/^(https?:|mailto:|tel:)/i.test(u) && !img) return u;
  if (img && /^https?:/i.test(u)) return u;
  if (/^(\/(?!\/)|#|[a-z0-9_.-]+(\/|\.html|\?|#|$))/i.test(u) && !/^[a-z][a-z0-9+.-]*:/i.test(u)) return u;
  return '';
};
export function cleanHtml(html) {
  html = String(html || '').replace(/<(script|style|iframe|object|embed|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  let out = '', last = 0, m; const stack = [];
  const text = (t) => t.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  while ((m = re.exec(html))) {
    out += text(html.slice(last, m.index)); last = re.lastIndex;
    let tag = m[2].toLowerCase(); const close = !!m[1];
    if (tag === 'b') tag = 'strong'; if (tag === 'i') tag = 'em';
    if (!OK.has(tag)) continue;
    if (close) { const at = stack.lastIndexOf(tag); if (at < 0) continue; while (stack.length > at) out += '</' + stack.pop() + '>'; continue; }
    let attrs = '';
    const get = (n) => { const r = new RegExp('(?:^|\\s)' + n + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(m[3]); return r ? (r[1] ?? r[2] ?? r[3] ?? '') : ''; };
    if (tag === 'a') {
      const href = safeUrl(get('href').replace(/&amp;/g, '&'), false);
      if (href) { attrs = ' href="' + esc(href) + '"'; if (/^https?:/i.test(href)) attrs += ' target="_blank" rel="noopener"'; }
    } else if (tag === 'img') {
      const src = safeUrl(get('src').replace(/&amp;/g, '&'), true); if (!src) continue;
      attrs = ' src="' + esc(src) + '" alt="' + esc(get('alt')) + '" loading="lazy"';
    } else if ((tag === 'td' || tag === 'th')) {
      const cs = parseInt(get('colspan'), 10); if (cs > 1 && cs < 20) attrs = ' colspan="' + cs + '"';
    }
    out += '<' + tag + attrs + '>';
    if (!VOID.has(tag)) stack.push(tag);
  }
  out += text(html.slice(last));
  while (stack.length) out += '</' + stack.pop() + '>';
  return out.trim();
}
export const stripTags = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

/* h2/h3 get ids and a table of contents is built from them. */
export function withToc(html) {
  const toc = []; const used = {};
  const body = html.replace(/<(h[23])>([\s\S]*?)<\/\1>/g, (all, t, inner) => {
    const label = stripTags(inner); let id = slugify(label) || 'section'; used[id] = (used[id] || 0) + 1; if (used[id] > 1) id += '-' + used[id];
    toc.push({ id, label, lvl: t === 'h2' ? 2 : 3 });
    return `<${t} id="${esc(id)}">${inner}</${t}>`;
  });
  return { body, toc };
}

/* ---------- post row -> API shape ---------- */
export const postMeta = (r) => ({ id: r.id, slug: r.slug, kind: r.kind, date: r.pub_date, img: r.img, cat: r.cat, title: { en: r.title_en, hi: r.title_hi }, excerpt: { en: r.excerpt_en, hi: r.excerpt_hi } });
export function fullPost(r) {
  let d = {}; try { d = JSON.parse(r.data || '{}'); } catch (e) {}
  return { ...postMeta(r), body: { en: d.body_en || '', hi: d.body_hi || '' }, faq: { en: d.faq_en || [], hi: d.faq_hi || [] }, seo: d.seo || {}, tags: d.tags || [], imgAlt: d.imgAlt || { en: '', hi: '' }, author: d.author || '', status: r.status, updated: r.updated };
}

