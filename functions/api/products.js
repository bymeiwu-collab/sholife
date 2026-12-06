import { json, toPublic, readSettings } from '../../lib/util.js';

// GET /api/products：前台讀取上架商品與設定
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT * FROM products WHERE active = 1 ORDER BY own DESC, sort ASC, name ASC').all();
  const s = await readSettings(env.DB);
  return json({ products: results.map(toPublic), settings: { line_oa: s.line_oa || '', site_url: s.site_url || '' } },
    200, { 'cache-control': 'public, max-age=60' });
}
