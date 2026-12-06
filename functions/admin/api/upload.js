import { json, bad } from '../../../lib/util.js';

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// POST /admin/api/upload（multipart，欄位名稱 file）：上傳商品照片到 R2
export async function onRequestPost({ request, env }) {
  if (!env.IMAGES) return bad('還沒有啟用 R2 照片空間，請改用「貼上照片網址」');
  const form = await request.formData().catch(() => null);
  const file = form && form.get('file');
  if (!file || typeof file === 'string') return bad('沒有收到檔案');
  const ext = TYPES[file.type];
  if (!ext) return bad('只接受 JPG、PNG、WebP');
  if (file.size > 5 * 1024 * 1024) return bad('照片請小於 5 MB');
  const key = `products/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  await env.IMAGES.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
  return json({ ok: true, url: '/api/img/' + key });
}
