// 共用工具
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });

export const bad = (msg, status = 400) => json({ ok: false, error: msg }, status);

export const PLATFORMS = ['shopee', 'momo', 'pchome', 'amazon'];
export const ROOMS = ['door', 'living', 'bed', 'kitchen', 'bath'];
export const ICONS = ['light', 'shoe', 'box', 'grab', 'lens', 'ball', 'roll', 'cup', 'blanket', 'opener', 'clock', 'bag', 'pillow', 'mat'];
export const WISH_STATUS = ['新願望', '研究中', '已做成商品', '暫不處理'];

export const isHttps = (u) => /^https:\/\/[^\s]+$/.test(String(u || ''));
// 允許本站上傳的圖片路徑
export const isImage = (u) => isHttps(u) || /^\/api\/img\/[\w\-./]+$/.test(String(u || ''));

// 資料庫列 → 前台格式
export function toPublic(r) {
  const links = {};
  for (const k of PLATFORMS) if (isHttps(r['link_' + k])) links[k] = r['link_' + k];
  return {
    id: r.id, n: r.name, ic: r.icon, pl: r.palette, own: !!r.own,
    sit: String(r.situations || '').split(',').map(s => s.trim()).filter(Boolean),
    room: r.room, p: r.price, why: r.why, fit: r.fit, nf: r.not_fit,
    use: String(r.steps || '').split('\n').map(s => s.trim()).filter(Boolean),
    warn: r.warn, kw: r.keyword || r.name, img: isImage(r.image) ? r.image : '',
    story: r.story || '', video: isHttps(r.video) ? r.video : '',
    links, on: Object.keys(links)
  };
}

export async function readSettings(db) {
  const { results } = await db.prepare('SELECT key, value FROM settings').all();
  return Object.fromEntries(results.map(r => [r.key, r.value]));
}

const COLS = ['id', 'active', 'sort', 'own', 'name', 'icon', 'palette', 'situations', 'room', 'price', 'why', 'fit', 'not_fit', 'steps', 'warn', 'keyword', 'image', 'link_shopee', 'link_momo', 'link_pchome', 'link_amazon', 'story', 'video'];
export const PRODUCT_COLS = COLS;

// 清理後台送來的商品資料；有問題回傳錯誤訊息字串
export function cleanProduct(b) {
  const p = {};
  p.id = String(b.id || '').trim() || 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  if (!/^[\w-]{1,40}$/.test(p.id)) return 'id 只能用英數字、底線、連字號';
  p.name = String(b.name || '').trim().slice(0, 80);
  if (!p.name) return '請填寫名稱';
  p.active = b.active ? 1 : 0;
  p.own = b.own ? 1 : 0;
  p.sort = Number.isFinite(+b.sort) && String(b.sort).trim() !== '' ? Math.round(+b.sort) : 999;
  p.icon = ICONS.includes(b.icon) ? b.icon : 'box';
  p.palette = Math.max(-1, Math.min(7, Math.round(+b.palette || 0)));
  p.situations = String(b.situations || '').split(',').map(s => s.trim()).filter(s => /^[a-z]+$/.test(s)).join(',');
  p.room = ROOMS.includes(b.room) ? b.room : 'living';
  p.price = Math.max(0, Math.round(+b.price || 0));
  for (const k of ['why', 'fit', 'not_fit', 'steps', 'warn', 'keyword', 'story']) p[k] = String(b[k] || '').trim().slice(0, 2000);
  p.video = String(b.video || '').trim();
  if (p.video && !isHttps(p.video)) return '示範影片網址要以 https:// 開頭';
  p.image = String(b.image || '').trim();
  if (p.image && !isImage(p.image)) return '商品照片網址要以 https:// 開頭';
  for (const k of PLATFORMS) {
    const v = String(b['link_' + k] || '').trim();
    if (v && !isHttps(v)) return `${k} 連結要以 https:// 開頭`;
    p['link_' + k] = v;
  }
  return p;
}

export async function upsertProduct(db, p) {
  const sql = `INSERT INTO products (${COLS.join(',')},updated_at) VALUES (${COLS.map(() => '?').join(',')},datetime('now'))
    ON CONFLICT(id) DO UPDATE SET ${COLS.filter(c => c !== 'id').map(c => `${c}=excluded.${c}`).join(',')},updated_at=datetime('now')`;
  return db.prepare(sql).bind(...COLS.map(c => p[c]));
}

// CSV
export function toCSV(rows, cols) {
  const cell = v => { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '﻿' + [cols.join(','), ...rows.map(r => cols.map(c => cell(r[c])).join(','))].join('\r\n');
}
export function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift() || [];
  return rows.filter(r => r.some(v => v !== '')).map(r => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ''])));
}

// 來源雜湊（不存原始 IP）
export async function ipHash(request, salt = 'sholife') {
  const ip = request.headers.get('cf-connecting-ip') || '';
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + salt));
  return [...new Uint8Array(d)].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
}

export const randomId = (n = 12) => {
  const a = crypto.getRandomValues(new Uint8Array(n));
  return [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
};

export const twDay = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

export const SITUATIONS = { night: '夜裡怕摸黑', slip: '地板容易滑', bend: '彎腰拿東西吃力', read: '字太小看不清', grip: '手沒力打不開', stiff: '久坐肩頸僵', cold: '天冷手腳冰', forget: '東西常常忘', sleep: '想睡得更好', out: '出門散步', bath: '洗澡不方便', eat: '吃飯喝水' };
