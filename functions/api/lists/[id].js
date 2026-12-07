import { json, bad } from '../../../lib/util.js';

const valid = (id) => /^[a-z0-9]{12}$/.test(id);

// GET /api/lists/:id：讀取共享清單（有連結的人都能看）
export async function onRequestGet({ params, env }) {
  if (!valid(params.id)) return bad('找不到清單', 404);
  const r = await env.DB.prepare('SELECT id, title, items, updated_at FROM lists WHERE id = ?').bind(params.id).first();
  if (!r) return bad('找不到清單', 404);
  return json({ ok: true, list: { id: r.id, title: r.title, items: JSON.parse(r.items || '[]'), updated: r.updated_at } }, 200, { 'cache-control': 'no-store' });
}

// PUT /api/lists/:id {title?, items:[{id, done, by}]}：有連結的人都能更新
export async function onRequestPut({ params, request, env }) {
  if (!valid(params.id)) return bad('找不到清單', 404);
  const b = await request.json().catch(() => ({}));
  const exists = await env.DB.prepare('SELECT id FROM lists WHERE id = ?').bind(params.id).first();
  if (!exists) return bad('找不到清單', 404);
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 60)
    .filter(x => x && /^[\w-]{1,40}$/.test(String(x.id)))
    .map(x => ({ id: String(x.id), done: !!x.done, by: String(x.by || '').trim().slice(0, 12) }));
  const title = String(b.title || '').trim().slice(0, 40);
  await env.DB.prepare("UPDATE lists SET items = ?, title = COALESCE(NULLIF(?, ''), title), updated_at = datetime('now') WHERE id = ?")
    .bind(JSON.stringify(items), title, params.id).run();
  return json({ ok: true });
}
