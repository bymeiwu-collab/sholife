import { toPublic, isHttps } from '../../lib/util.js';

// GET /p/:id：每件商品的獨立網址。回傳首頁，但換上這件商品的標題與分享預覽卡（og 標籤）
export async function onRequestGet({ params, request, env }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/', url));
  const r = /^[\w-]{1,40}$/.test(params.id) ? await env.DB.prepare('SELECT * FROM products WHERE id = ? AND active = 1').bind(params.id).first() : null;
  if (!r) return page;
  const p = toPublic(r);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const img = p.img ? (isHttps(p.img) ? p.img : url.origin + p.img) : url.origin + '/og.png';
  const title = `${p.n}｜昇活家 SHO LIFE`;
  const desc = p.why || '從中高齡與家人的真實需要出發的選物。';
  const tags = `<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="product"><meta property="og:site_name" content="昇活家 SHO LIFE">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}"><meta property="og:url" content="${esc(url.origin + '/p/' + p.id)}">
<meta name="twitter:card" content="summary_large_image">
<script>window.SHJ_OPEN=${JSON.stringify({ id: p.id, qr: url.searchParams.get('from') === 'qr' }).replace(/</g, '\\u003c')}</script>`;
  return new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title); } })
    .on('meta[property^="og:"], meta[name="description"]', { element(e) { e.remove(); } })
    .on('head', { element(e) { e.append(tags, { html: true }); } })
    .transform(new Response(page.body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } }));
}
