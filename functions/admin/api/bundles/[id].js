import { json } from '../../../../lib/util.js';
export async function onRequestDelete({ params, env }) {
  await env.DB.prepare('DELETE FROM bundles WHERE id = ?').bind(params.id).run();
  return json({ ok: true });
}
