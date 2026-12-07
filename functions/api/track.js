import { twDay } from '../../lib/util.js';

const TYPES = ['view', 'buy', 'sit', 'share', 'ask', 'quiz', 'gift', 'qr', 'list', 'ai', 'bundle', 'room'];

// POST /api/track {t, id, x}：匿名點擊統計（只記每日次數，不記個人）
export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return new Response(null, { status: 204 }); }
  const t = String(b.t || ''), id = String(b.id || '').slice(0, 40), x = String(b.x || '').slice(0, 20);
  if (!TYPES.includes(t) || !/^[\w-]*$/.test(id) || !/^[\w-]*$/.test(x)) return new Response(null, { status: 204 });
  await env.DB.prepare('INSERT INTO events (day, type, item, extra, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT(day, type, item, extra) DO UPDATE SET n = n + 1')
    .bind(twDay(), t, id, x).run();
  return new Response(null, { status: 204 });
}
