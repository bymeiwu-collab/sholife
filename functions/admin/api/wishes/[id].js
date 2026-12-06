import { json, bad, WISH_STATUS } from '../../../../lib/util.js';

// PATCH /admin/api/wishes/:id {status?, public?, reply?}
export async function onRequestPatch({ params, request, env }) {
  const b = await request.json().catch(() => ({}));
  const sets = [], vals = [];
  if ('status' in b) { if (!WISH_STATUS.includes(b.status)) return bad('狀態不正確'); sets.push('status = ?'); vals.push(b.status); }
  if ('public' in b) { sets.push('public = ?'); vals.push(b.public ? 1 : 0); }
  if ('reply' in b) { sets.push('reply = ?'); vals.push(String(b.reply || '').trim().slice(0, 300)); }
  if (!sets.length) return bad('沒有要更新的欄位');
  await env.DB.prepare(`UPDATE wishes SET ${sets.join(', ')} WHERE id = ?`).bind(...vals, params.id).run();
  return json({ ok: true });
}

// DELETE /admin/api/wishes/:id
export async function onRequestDelete({ params, env }) {
  await env.DB.prepare('DELETE FROM wishes WHERE id = ?').bind(params.id).run();
  return json({ ok: true });
}
