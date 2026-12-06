// /admin 與 /admin/api 一律需要 Cloudflare Access 登入，並在這裡再驗證一次 Access 的 JWT
export async function onRequest(ctx) {
  const { request, env } = ctx;
  // 防跨站請求：後台 API 的寫入必須帶這個標頭（後台頁面會自動加上）
  if (request.method !== 'GET' && request.method !== 'HEAD' && request.headers.get('x-sholife-admin') !== '1') return deny('缺少後台請求標頭');
  if (env.DEV_NO_AUTH === '1') { ctx.data.user = 'local-dev'; return ctx.next(); }
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return deny('後台尚未設定 Cloudflare Access（見 README 第 6 步）');
  if (!token) return deny('請先登入');
  try {
    const p = await verify(token, env);
    ctx.data.user = p.email || '';
    return ctx.next();
  } catch {
    return deny('登入驗證失敗，請重新登入');
  }
}

const deny = (msg) => new Response(msg, { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } });

const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));

let certCache = { at: 0, keys: [] };
async function verify(token, env) {
  const [h, p, s] = token.split('.');
  const header = JSON.parse(new TextDecoder().decode(b64(h)));
  const payload = JSON.parse(new TextDecoder().decode(b64(p)));
  if (Date.now() - certCache.at > 3600e3) {
    const r = await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
    certCache = { at: Date.now(), keys: (await r.json()).keys || [] };
  }
  const jwk = certCache.keys.find(k => k.kid === header.kid);
  if (!jwk) throw new Error('kid');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(s), new TextEncoder().encode(h + '.' + p));
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!ok || !aud.includes(env.ACCESS_AUD) || payload.exp * 1000 < Date.now() || payload.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) throw new Error('invalid');
  return payload;
}
