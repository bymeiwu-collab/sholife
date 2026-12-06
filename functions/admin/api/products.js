import { json, bad, cleanProduct, upsertProduct } from '../../../lib/util.js';

// GET /admin/api/products：全部商品（含下架）
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT * FROM products ORDER BY own DESC, sort ASC, name ASC').all();
  return json({ products: results });
}

// POST /admin/api/products：新增或更新商品
export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return bad('格式錯誤'); }
  const p = cleanProduct(b);
  if (typeof p === 'string') return bad(p);
  await (await upsertProduct(env.DB, p)).run();
  const row = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(p.id).first();
  return json({ ok: true, product: row });
}
