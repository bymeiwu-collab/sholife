import { json, bad, randomId } from '../../lib/util.js';

// POST /api/lists {title, items:[商品id]}：建立家人共享清單，回傳 id
export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => ({}));
  const title = String(b.title || '爸媽家要補的東西').trim().slice(0, 40);
  const ids = [...new Set((Array.isArray(b.items) ? b.items : []).map(String).filter(i => /^[\w-]{1,40}$/.test(i)))].slice(0, 60);
  const items = ids.map(id => ({ id, done: false, by: '' }));
  const id = randomId(12);
  await env.DB.prepare('INSERT INTO lists (id, title, items) VALUES (?, ?, ?)').bind(id, title, JSON.stringify(items)).run();
  return json({ ok: true, id });
}
