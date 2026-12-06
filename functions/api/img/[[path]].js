// GET /api/img/<key>：讀取 R2 裡的商品照片
export async function onRequestGet({ params, env }) {
  if (!env.IMAGES) return new Response('Not found', { status: 404 });
  const key = (params.path || []).join('/');
  if (!/^[\w\-./]+$/.test(key) || key.includes('..')) return new Response('Not found', { status: 404 });
  const obj = await env.IMAGES.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  const h = new Headers();
  obj.writeHttpMetadata(h);
  h.set('etag', obj.httpEtag);
  h.set('cache-control', 'public, max-age=31536000, immutable');
  return new Response(obj.body, { headers: h });
}
