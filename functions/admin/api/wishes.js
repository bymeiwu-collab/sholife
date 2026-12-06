import { json } from '../../../lib/util.js';

// GET /admin/api/wishes：全部願望
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    "SELECT id, text, name, status, public, reply, strftime('%Y/%m/%d %H:%M', created_at, '+8 hours') AS date FROM wishes ORDER BY created_at DESC LIMIT 500"
  ).all();
  return json({ wishes: results });
}
