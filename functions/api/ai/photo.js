import { json, bad } from '../../../lib/util.js';
import { SAFETY, MODEL, rateLimit, catalog, parseJSON, run, pickItems } from '../../../lib/ai.js';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// POST /api/ai/photo（multipart：file, room）：看家裡的照片，指出可以更安心的地方並推薦商品。照片不保存。
export async function onRequestPost({ request, env }) {
  if (!env.AI) return bad('AI 功能尚未啟用', 503);
  const form = await request.formData().catch(() => null);
  const file = form && form.get('file');
  if (!file || typeof file === 'string') return bad('沒有收到照片');
  if (!TYPES.includes(file.type)) return bad('只接受 JPG、PNG、WebP');
  if (file.size > 2 * 1024 * 1024) return bad('照片太大，請重新選擇');
  if (!(await rateLimit(request, env, 'photo', 10))) return bad('使用太頻繁了，請稍後再試', 429);
  const room = String(form.get('room') || '').slice(0, 10);
  const bytes = new Uint8Array(await file.arrayBuffer());
  let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const dataUrl = `data:${file.type};base64,${btoa(bin)}`;
  const { map, text: list } = await catalog(env);
  const sys = `你是「昇活家」網站的居家小幫手，幫子女看看爸媽家裡哪些地方可以更方便、更安心。
${SAFETY}
- 只看空間與擺設（地面、照明、扶手、收納、高度、走道），照片裡如果有人，不要描述或評論任何人。
- 觀察要具體、溫和，不要嚇人，不要說「危險」「會跌倒」。
看完照片，列出最多 3 點觀察，並從商品清單挑出最多 4 件可能有幫助的商品。
只回傳 JSON：{"observations":["一句觀察"],"items":[{"id":"商品id","why":"對應哪個觀察"}]}
如果看不出是室內空間，observations 寫「這張照片看不太出室內空間，換一張浴室、玄關或臥室的照片試試」，items 給空陣列。
商品清單：
${list}`;
  try {
    const ask = `這是爸媽家的${room || '室內'}照片，請幫我看看。`;
    let raw;
    try {
      // 寫法一：OpenAI 相容的圖片訊息
      raw = await run(env, [{ role: 'system', content: sys }, { role: 'user', content: [{ type: 'text', text: ask }, { type: 'image_url', image_url: { url: dataUrl } }] }], 800);
    } catch {
      // 寫法二：Workers AI 的 image 欄位
      const r = await env.AI.run(MODEL, { messages: [{ role: 'system', content: sys }, { role: 'user', content: ask }], image: dataUrl, max_tokens: 800 });
      raw = r && (r.response ?? r);
    }
    const out = parseJSON(raw);
    if (!out) return bad('AI 暫時沒有回應，請再試一次', 502);
    const obs = (Array.isArray(out.observations) ? out.observations : []).map(s => String(s).slice(0, 80)).slice(0, 3);
    return json({ ok: true, observations: obs, items: pickItems(out.items, map) });
  } catch (e) {
    return bad('AI 暫時無法使用，請稍後再試', 502);
  }
}
