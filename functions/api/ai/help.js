import { json, bad } from '../../../lib/util.js';
import { SAFETY, rateLimit, run } from '../../../lib/ai.js';

const GUIDE = `昇活家網站導覽：
- 情境找物：點「夜裡怕摸黑」等生活情境，或搜尋商品名稱。每件商品有「不適合誰」。
- 商品詳情：點商品看選物理由、適合與不適合、選擇習慣的平台（蝦皮、momo、PChome、Amazon 都是昇活家官方賣場）購買；可以「傳給爸媽」「傳給孩子」、看「大字使用卡」、「唸給我聽」、「問問這件商品」（開 LINE 問我們）、加入「我的清單」。
- 我的清單：收藏商品，可以整份用 LINE 傳，或建立「家人共享清單」，兄弟姊妹一起打勾誰買了。
- 情境組合：浴室安心組、夜間起身組等一整組推薦。
- 逛一間家：點玄關、客廳、臥室、廚房、浴室，看每個空間的選物。
- 拍照找解法：上傳爸媽家的照片，AI 看看哪裡可以更安心；照片不保存。
- 用說的找東西：按麥克風說出困擾，AI 幫你挑商品。
- 安心檢查：7 個是非題，產生專屬清單。
- 送禮清單：選對象、預算、節日，自動配好並寫好卡片文字。
- 真人試用、許願池（寫下困擾，我們幫你找或自己做）、常見問題與退換貨。
- 右上角「字級」可以調整字的大小。`;

// POST /api/ai/help {question, section}：網站使用小幫手
export async function onRequestPost({ request, env }) {
  if (!env.AI) return bad('AI 功能尚未啟用', 503);
  const b = await request.json().catch(() => ({}));
  const q = String(b.question || '').trim().slice(0, 200);
  const section = String(b.section || '').slice(0, 20);
  if (!q) return bad('請輸入問題');
  if (!(await rateLimit(request, env, 'help', 30))) return bad('使用太頻繁了，請稍後再試', 429);
  const sys = `你是「昇活家」網站右下角的小幫手，負責告訴訪客怎麼使用這個網站。
${SAFETY}
- 回答控制在 80 字以內，告訴對方具體要點哪裡、怎麼做。
- 商品推薦請引導對方用「用說的找東西」或「情境找物」。
- 出貨、退換貨、訂單問題，請對方透過 LINE 官方帳號詢問，或到購買的平台訂單頁處理。
- 不知道的事就說不知道，並建議用 LINE 問我們。
${GUIDE}
訪客目前看的區塊：${section || '首頁'}`;
  try {
    const out = await run(env, [{ role: 'system', content: sys }, { role: 'user', content: q }], 300);
    return json({ ok: true, answer: String(out || '').trim().slice(0, 300) });
  } catch {
    return bad('小幫手暫時無法回答，請稍後再試', 502);
  }
}
