import { json, bad, readSettings, isHttps } from '../../../lib/util.js';

export async function onRequestGet({ env, data }) {
  return json({ settings: await readSettings(env.DB), user: data.user || '' });
}

// PUT /admin/api/settings {line_oa, site_url}
export async function onRequestPut({ request, env }) {
  const b = await request.json().catch(() => ({}));
  const keys = ['line_oa', 'site_url'];
  for (const k of keys) if (b[k] && !isHttps(b[k])) return bad('網址要以 https:// 開頭');
  await env.DB.batch(keys.filter(k => k in b).map(k =>
    env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(k, String(b[k] || '').trim())));
  return json({ ok: true });
}
