import { json, bad } from '../../../lib/util.js';
import { SAFETY, rateLimit, catalog, parseJSON, run, pickItems } from '../../../lib/ai.js';

// POST /api/ai/find {text}：用說的（或打字）描述困擾，AI 從商品庫挑選
export async function onRequestPost({ request, env }) {
  if (!env.AI) return bad('AI 功能尚未啟用', 503);
  const b = await request.json().catch(() => ({}));
  const text = String(b.text || '').trim().slice(0, 300);
  if (text.length < 2) return bad('請多說一點你遇到的狀況');
  if (!(await rateLimit(request, env, 'find', 20))) return bad('使用太頻繁了，請稍後再試', 429);
  const { map, text: list } = await catalog(env);
  const sys = `你是「昇活家」網站的選物小幫手。昇活家從中高齡與家人的真實需要出發，販售挑選與自製的生活用品。
${SAFETY}
根據使用者描述的生活困擾，從商品清單挑出最多 4 件最適合的商品。
只回傳 JSON，不要其他文字：{"reply":"一到兩句貼心的回應","items":[{"id":"商品id","why":"一句話說明為什麼適合"}]}
如果清單裡沒有合適的，items 給空陣列，reply 建議對方到網站的許願池留言。
商品清單（id｜名稱｜情境｜價格｜理由｜不適合）：
${list}`;
  try {
    const out = parseJSON(await run(env, [{ role: 'system', content: sys }, { role: 'user', content: text }]));
    if (!out) return bad('AI 暫時沒有回應，請再試一次', 502);
    return json({ ok: true, reply: String(out.reply || '').slice(0, 200), items: pickItems(out.items, map) });
  } catch (e) {
    return bad('AI 暫時無法使用，請稍後再試', 502);
  }
}
