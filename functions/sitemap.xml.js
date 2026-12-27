import { getDB, esc } from './_lib.js';
export async function onRequestGet({ env, request }) {
  const o = new URL(request.url).origin;
  const pages = ['', 'tests.html', 'blog.html', 'current-affairs.html', 'tests.html?type=pyq'];
  let posts = [];
  try { const db = await getDB(env); const t = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); posts = ((await db.prepare("SELECT slug, pub_date, updated FROM posts WHERE status='published' AND pub_date<=? ORDER BY pub_date DESC LIMIT 2000").bind(t).all()).results) || []; } catch (e) {}
  const xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages.map((p) => `<url><loc>${esc(o + '/' + p)}</loc></url>`).join('') +
    posts.map((p) => `<url><loc>${esc(o + '/blog/' + encodeURIComponent(p.slug))}</loc><lastmod>${esc((p.updated || p.pub_date || '').slice(0, 10))}</lastmod></url>`).join('') + '</urlset>';
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
