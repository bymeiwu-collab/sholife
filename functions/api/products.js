import { json, toPublic, readSettings } from '../../lib/util.js';

// GET /api/products：前台讀取上架商品、情境組合與設定
export async function onRequestGet({ env }) {
  const [p, b, s] = await Promise.all([
    env.DB.prepare('SELECT * FROM products WHERE active = 1 ORDER BY own DESC, sort ASC, name ASC').all(),
    env.DB.prepare('SELECT id, name, intro, items FROM bundles WHERE active = 1 ORDER BY sort ASC').all().catch(() => ({ results: [] })),
    readSettings(env.DB)
  ]);
  const ids = new Set(p.results.map(r => r.id));
  const bundles = b.results.map(x => ({ id: x.id, name: x.name, intro: x.intro, items: String(x.items).split(',').map(s => s.trim()).filter(i => ids.has(i)) })).filter(x => x.items.length);
  return json({ products: p.results.map(toPublic), bundles, settings: { line_oa: s.line_oa || '', site_url: s.site_url || '' }, ai: !!env.AI },
    200, { 'cache-control': 'public, max-age=60' });
}
