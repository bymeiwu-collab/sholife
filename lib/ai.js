// Workers AI 共用：模型、頻率限制、商品清單、JSON 解析
import { ipHash, SITUATIONS } from './util.js';

export const MODEL = '@cf/meta/llama-4-scout-17b-16e-instruct';

export const SAFETY = `安全規則：
- 你只介紹生活用品的用途，不做任何醫療診斷、不提供復健或治療建議、不評估病情。
- 對方提到疼痛、受傷、跌倒、頭暈、病名或用藥時，先溫和建議請教醫師或治療師，再介紹可能有幫助的生活用品。
- 不保證效果，不說「治療」「改善病情」「預防跌倒」這類療效字眼。
- 只能推薦清單裡的商品，不可以編造商品、價格或連結。
- 一律用台灣繁體中文，語氣溫暖、簡短、像朋友。`;

// 每個來源每小時次數上限
export async function rateLimit(request, env, kind, max) {
  const h = await ipHash(request, 'ai');
  const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM ai_log WHERE ip_hash = ? AND kind = ? AND at > datetime('now','-1 hour')").bind(h, kind).first();
  if (n >= max) return false;
  await env.DB.prepare('INSERT INTO ai_log (ip_hash, kind) VALUES (?, ?)').bind(h, kind).run();
  // 順手清掉一天前的紀錄
  if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM ai_log WHERE at < datetime('now','-1 day')").run();
  return true;
}

export async function catalog(env) {
  const { results } = await env.DB.prepare('SELECT id, name, situations, room, price, why, not_fit, own FROM products WHERE active = 1 ORDER BY own DESC, sort ASC').all();
  const map = new Map(results.map(r => [r.id, r]));
  const text = results.map(r => `${r.id}｜${r.name}${r.own ? '（昇活家自製）' : ''}｜情境:${String(r.situations).split(',').map(s => SITUATIONS[s] || s).join('、')}｜NT$${r.price}｜${String(r.why).slice(0, 40)}｜不適合:${String(r.not_fit).slice(0, 30)}`).join('\n');
  return { map, text };
}

export function parseJSON(out) {
  if (out && typeof out === 'object' && !Array.isArray(out)) return out;
  const s = String(out || '');
  const m = s.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

export async function run(env, messages, maxTokens = 700) {
  const r = await env.AI.run(MODEL, { messages, max_tokens: maxTokens, temperature: 0.3 });
  return r && (r.response ?? r.result ?? r);
}

// 只保留真的存在的商品，最多 n 件
export function pickItems(items, map, n = 4) {
  const seen = new Set();
  return (Array.isArray(items) ? items : []).map(x => ({ id: String(x && x.id || ''), why: String(x && x.why || '').slice(0, 80) }))
    .filter(x => map.has(x.id) && !seen.has(x.id) && seen.add(x.id)).slice(0, n);
}
