import { json } from '../../lib/util.js';

// GET /api/trials?product=id：公開的真人試用紀錄（不帶 product 則回最新 6 筆）
export async function onRequestGet({ request, env }) {
  const pid = new URL(request.url).searchParams.get('product');
  const cols = "t.id, t.product_id, p.name AS product_name, t.tester, t.tried_on, t.grip, t.readable, t.keep_using, t.not_fit, t.note";
  const q = pid
    ? env.DB.prepare(`SELECT ${cols} FROM trials t LEFT JOIN products p ON p.id = t.product_id WHERE t.public = 1 AND t.product_id = ? ORDER BY t.created_at DESC LIMIT 10`).bind(pid)
    : env.DB.prepare(`SELECT ${cols} FROM trials t LEFT JOIN products p ON p.id = t.product_id WHERE t.public = 1 ORDER BY t.created_at DESC LIMIT 6`);
  const { results } = await q.all();
  return json({ trials: results }, 200, { 'cache-control': 'public, max-age=60' });
}
