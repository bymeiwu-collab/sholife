import { json, bad } from '../../lib/util.js';

// GET /api/wishes：審核公開的願望
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    "SELECT text, name, reply, status, strftime('%Y/%m/%d', created_at, '+8 hours') AS date FROM wishes WHERE public = 1 ORDER BY created_at DESC LIMIT 30"
  ).all();
  return json({ wishes: results }, 200, { 'cache-control': 'public, max-age=60' });
}

// POST /api/wishes {text, name, website}：送出願望（預設不公開，等後台審核）
export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return bad('格式錯誤'); }
  if (b.website) return json({ ok: true });                    // 防機器人欄位
  const text = String(b.text || '').trim().slice(0, 200);
  const name = String(b.name || '').trim().slice(0, 20);
  if (!text) return bad('請寫下你的困擾');

  // 同一個來源每小時最多 5 則
  const ip = request.headers.get('cf-connecting-ip') || '';
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + (env.ACCESS_AUD || 'sholife'))))]
    .slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
  const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM wishes WHERE ip_hash = ? AND created_at > datetime('now','-1 hour')").bind(hash).first();
  if (n >= 5) return bad('送出太多次了，請稍後再試', 429);

  await env.DB.prepare('INSERT INTO wishes (id, text, name, ip_hash) VALUES (?, ?, ?, ?)')
    .bind('w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, name, hash).run();
  return json({ ok: true });
}
