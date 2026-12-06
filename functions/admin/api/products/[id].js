import { json, bad } from '../../../../lib/util.js';

// PATCH /admin/api/products/:id {active}：上架／下架
export async function onRequestPatch({ params, request, env }) {
  const b = await request.json().catch(() => ({}));
  if (!('active' in b)) return bad('缺少 active');
  await env.DB.prepare("UPDATE products SET active = ?, updated_at = datetime('now') WHERE id = ?").bind(b.active ? 1 : 0, params.id).run();
  return json({ ok: true });
}

// DELETE /admin/api/products/:id
export async function onRequestDelete({ params, env }) {
  await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(params.id).run();
  return json({ ok: true });
}
