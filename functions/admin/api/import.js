import { json, bad, parseCSV, cleanProduct, upsertProduct } from '../../../lib/util.js';

// POST /admin/api/import（內容為 CSV 文字）：依 id 新增或更新；不會刪除 CSV 裡沒有的商品
export async function onRequestPost({ request, env }) {
  const text = await request.text();
  if (text.length > 3 * 1024 * 1024) return bad('檔案太大');
  const rows = parseCSV(text);
  if (!rows.length) return bad('CSV 裡沒有資料');
  const errors = [], stmts = [];
  for (const [i, r] of rows.entries()) {
    r.active = r.active === '1' || /^true$/i.test(r.active);
    r.own = r.own === '1' || /^true$/i.test(r.own);
    const p = cleanProduct(r);
    if (typeof p === 'string') { errors.push(`第 ${i + 2} 列：${p}`); continue; }
    stmts.push(await upsertProduct(env.DB, p));
  }
  if (errors.length) return bad('有資料需要修正，沒有匯入任何商品：\n' + errors.slice(0, 10).join('\n'));
  for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
  return json({ ok: true, count: stmts.length });
}
