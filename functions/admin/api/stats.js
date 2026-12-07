import { json, SITUATIONS } from '../../../lib/util.js';

// GET /admin/api/stats?days=30：點擊統計
export async function onRequestGet({ request, env }) {
  const days = Math.min(365, Math.max(1, +new URL(request.url).searchParams.get('days') || 30));
  const since = new Date(Date.now() + 8 * 3600e3 - (days - 1) * 864e5).toISOString().slice(0, 10);
  const q = (sql, ...b) => env.DB.prepare(sql).bind(since, ...b).all().then(r => r.results);
  const [totals, views, buys, plats, sits, daily, shares] = await Promise.all([
    q('SELECT type, SUM(n) AS n FROM events WHERE day >= ? GROUP BY type'),
    q("SELECT e.item AS id, p.name, SUM(e.n) AS n FROM events e LEFT JOIN products p ON p.id = e.item WHERE e.day >= ? AND e.type = 'view' GROUP BY e.item ORDER BY n DESC LIMIT 10"),
    q("SELECT e.item AS id, p.name, SUM(e.n) AS n FROM events e LEFT JOIN products p ON p.id = e.item WHERE e.day >= ? AND e.type = 'buy' GROUP BY e.item ORDER BY n DESC LIMIT 10"),
    q("SELECT extra AS platform, SUM(n) AS n FROM events WHERE day >= ? AND type = 'buy' GROUP BY extra ORDER BY n DESC"),
    q("SELECT item AS sit, SUM(n) AS n FROM events WHERE day >= ? AND type = 'sit' GROUP BY item ORDER BY n DESC"),
    q("SELECT day, SUM(CASE WHEN type='view' THEN n ELSE 0 END) AS views, SUM(CASE WHEN type='buy' THEN n ELSE 0 END) AS buys FROM events WHERE day >= ? GROUP BY day ORDER BY day"),
    q("SELECT extra AS kind, SUM(n) AS n FROM events WHERE day >= ? AND type = 'share' GROUP BY extra ORDER BY n DESC")
  ]);
  return json({ days, since, totals: Object.fromEntries(totals.map(t => [t.type, t.n])), views, buys, plats, sits: sits.map(s => ({ ...s, name: SITUATIONS[s.sit] || s.sit })), daily, shares });
}
