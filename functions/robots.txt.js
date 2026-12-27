export async function onRequestGet({ request }) {
  const o = new URL(request.url).origin;
  return new Response(`User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /api/\nSitemap: ${o}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
