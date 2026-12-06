import { toCSV, PRODUCT_COLS } from '../../../lib/util.js';

// GET /admin/api/export：下載全部商品 CSV（可用 Excel／Google 試算表開啟）
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT * FROM products ORDER BY own DESC, sort ASC').all();
  const d = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  return new Response(toCSV(results, PRODUCT_COLS), {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="sholife-products-${d}.csv"` }
  });
}
