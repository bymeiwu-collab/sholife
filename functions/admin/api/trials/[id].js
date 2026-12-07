import { json } from '../../../../lib/util.js';
export async function onRequestDelete({ params, env }) {
  await env.DB.prepare('DELETE FROM trials WHERE id = ?').bind(params.id).run();
  return json({ ok: true });
}
