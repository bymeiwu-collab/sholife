import { json, bad, randomId } from '../../../lib/util.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT * FROM bundles ORDER BY sort ASC').all();
  return json({ bundles: results });
}

// POST /admin/api/bundles：新增或更新情境組合
export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => ({}));
  const x = { id: String(b.id || '').trim() || 'b' + randomId(8) };
  x.name = String(b.name || '').trim().slice(0, 30);
  if (!x.name) return bad('請填寫組合名稱');
  x.intro = String(b.intro || '').trim().slice(0, 200);
  x.items = String(b.items || '').split(',').map(s => s.trim()).filter(s => /^[\w-]{1,40}$/.test(s)).slice(0, 8).join(',');
  x.sort = Math.round(+b.sort || 999);
  x.active = b.active ? 1 : 0;
  await env.DB.prepare(`INSERT INTO bundles (id, name, intro, items, sort, active) VALUES (?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, intro=excluded.intro, items=excluded.items, sort=excluded.sort, active=excluded.active`)
    .bind(x.id, x.name, x.intro, x.items, x.sort, x.active).run();
  return json({ ok: true, bundle: x });
}
