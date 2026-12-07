import { json, bad, randomId } from '../../../lib/util.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare("SELECT t.*, p.name AS product_name FROM trials t LEFT JOIN products p ON p.id = t.product_id ORDER BY t.created_at DESC LIMIT 500").all();
  return json({ trials: results });
}

// POST /admin/api/trials：新增或更新試用紀錄
export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => ({}));
  const t = { id: String(b.id || '').trim() || 't' + randomId(10) };
  t.product_id = String(b.product_id || '').trim();
  if (!t.product_id) return bad('請選擇商品');
  for (const k of ['tester', 'tried_on', 'grip', 'readable', 'keep_using', 'not_fit', 'note']) t[k] = String(b[k] || '').trim().slice(0, 500);
  t.public = b.public ? 1 : 0;
  await env.DB.prepare(`INSERT INTO trials (id, product_id, tester, tried_on, grip, readable, keep_using, not_fit, note, public) VALUES (?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET product_id=excluded.product_id, tester=excluded.tester, tried_on=excluded.tried_on, grip=excluded.grip, readable=excluded.readable, keep_using=excluded.keep_using, not_fit=excluded.not_fit, note=excluded.note, public=excluded.public`)
    .bind(t.id, t.product_id, t.tester, t.tried_on, t.grip, t.readable, t.keep_using, t.not_fit, t.note, t.public).run();
  const row = await env.DB.prepare('SELECT t.*, p.name AS product_name FROM trials t LEFT JOIN products p ON p.id = t.product_id WHERE t.id = ?').bind(t.id).first();
  return json({ ok: true, trial: row });
}
