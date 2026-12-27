/* Server-rendered blog / current-affairs page so Google can read the full article, meta tags, FAQ and schema. */
import { getDB, esc, stripTags, withToc, fullPost } from '../_lib.js';

const SITE = 'GS Mock Test';
const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const words = (h) => stripTags(h).split(/\s+/).filter(Boolean).length;
const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };

function page(origin, post, related) {
  const L = (o) => (o.en ? 'en' : 'hi');
  const lang = post.body.en ? 'en' : 'hi';
  const pick = (o, l) => (o && (o[l] || o.en || o.hi)) || '';
  const title = pick(post.title, lang);
  const seo = post.seo || {};
  const metaTitle = pick(seo.title, lang) || title;
  const desc = pick(seo.desc, lang) || pick(post.excerpt, lang) || clip(stripTags(post.body[lang]), 155);
  const url = origin + '/blog/' + encodeURIComponent(post.slug);
  const canonical = seo.canonical || url;
  const img = post.img ? origin + '/api/img/' + post.img : origin + '/assets/img/logo.png';
  const faqs = post.faq[lang] && post.faq[lang].length ? post.faq[lang] : post.faq.en && post.faq.en.length ? post.faq.en : post.faq.hi || [];
  const ld = [
    { '@context': 'https://schema.org', '@type': post.kind === 'ca' ? 'NewsArticle' : 'Article', headline: clip(metaTitle, 110), description: desc, image: [img], datePublished: post.date, dateModified: (post.updated || post.date || '').slice(0, 10), inLanguage: lang, mainEntityOfPage: url, author: { '@type': 'Person', name: post.author || SITE }, publisher: { '@type': 'Organization', name: SITE, logo: { '@type': 'ImageObject', url: origin + '/assets/img/logo.png' } } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: origin + '/' }, { '@type': 'ListItem', position: 2, name: post.kind === 'ca' ? 'Current Affairs' : 'Blog', item: origin + (post.kind === 'ca' ? '/current-affairs.html' : '/blog.html') }, { '@type': 'ListItem', position: 3, name: title, item: url }] }
  ];
  if (faqs.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: stripTags(f.a) } })) });

  const langs = ['en', 'hi'].filter((l) => post.body[l]);
  const blocks = langs.map((l) => {
    const { body, toc } = withToc(post.body[l]);
    const f = post.faq[l] || [];
    const mins = Math.max(1, Math.round(words(post.body[l]) / 200));
    return `<div class="post-lang" data-l="${l}"${l === lang ? '' : ' hidden'} lang="${l}">
<h1 class="post-title">${esc(pick(post.title, l))}</h1>
<p class="post-meta"><time datetime="${esc(post.date)}">${esc(post.date)}</time>${post.author ? ' · ' + esc(post.author) : ''} · ${mins} min read</p>
${post.img ? `<img class="post-hero" src="/api/img/${post.img}" alt="${esc(pick(post.imgAlt, l) || pick(post.title, l))}" width="1200" height="630">` : ''}
${toc.length > 2 ? `<nav class="toc" aria-label="Contents"><b>${l === 'hi' ? 'विषय सूची' : 'In this article'}</b><ol>${toc.map((t) => `<li class="l${t.lvl}"><a href="/blog/${encodeURIComponent(post.slug)}#${esc(t.id)}">${esc(t.label)}</a></li>`).join('')}</ol></nav>` : ''}
<div class="post-body">${body}</div>
${f.length ? `<section class="faq"><h2>${l === 'hi' ? 'अक्सर पूछे जाने वाले प्रश्न' : 'Frequently asked questions'}</h2>${f.map((x, i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(x.q)}</summary><div>${x.a}</div></details>`).join('')}</section>` : ''}
</div>`;
  }).join('\n');

  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><base href="/">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(clip(metaTitle, 70))} | ${SITE}</title>
<meta name="description" content="${esc(clip(desc, 170))}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="${seo.noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(clip(metaTitle, 90))}"><meta property="og:description" content="${esc(clip(desc, 200))}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}"><meta property="og:site_name" content="${SITE}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/img/favicon.png" type="image/png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/site.css"><link rel="stylesheet" href="assets/css/blog.css">
${ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head><body>
<header class="site-header" id="site-header"></header>
<main id="main"><article class="post wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="${post.kind === 'ca' ? 'current-affairs.html' : 'blog.html'}">${post.kind === 'ca' ? 'Current Affairs' : 'Blog'}</a></nav>
${blocks}
${related.length ? `<section class="related"><h2 data-i18n="related_h">More to read</h2><div class="rel-grid">${related.map((r) => `<a href="/blog/${encodeURIComponent(r.slug)}">${r.img ? `<img src="/api/img/${r.img}" alt="" loading="lazy">` : ''}<span>${esc(r.title_en || r.title_hi)}</span></a>`).join('')}</div></section>` : ''}
</article></main>
<footer class="site-footer" id="site-footer"></footer>
<script src="assets/js/common.js"></script>
<script>(function(){var G=window.GS;G.chrome('${post.kind === 'ca' ? 'ca' : 'blog'}');function sync(){var has={};document.querySelectorAll('.post-lang').forEach(function(e){has[e.dataset.l]=1});var l=has[G.lang]?G.lang:Object.keys(has)[0];document.querySelectorAll('.post-lang').forEach(function(e){e.hidden=e.dataset.l!==l});}sync();document.addEventListener('gs:lang',sync);})();</script>
</body></html>`;
}

export async function onRequestGet(ctx) {
  const { env, params, request } = ctx;
  const notFound = () => new Response('<!doctype html><meta charset="utf-8"><title>Not found</title><p>Post not found. <a href="/blog.html">All posts</a>', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  let db; try { db = await getDB(env); } catch (e) { return new Response(String(e.message), { status: 503 }); }
  const slug = decodeURIComponent(params.slug);
  const r = await db.prepare("SELECT * FROM posts WHERE slug=? AND status='published' AND pub_date<=?").bind(slug, today()).first();
  if (!r) return notFound();
  const rel = ((await db.prepare("SELECT slug, img, title_en, title_hi FROM posts WHERE status='published' AND kind=? AND slug<>? AND pub_date<=? ORDER BY pub_date DESC LIMIT 4").bind(r.kind, slug, today()).all()).results) || [];
  const origin = new URL(request.url).origin;
  return new Response(page(origin, fullPost(r), rel), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=120' } });
}
