-- 昇活家資料表
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  active INTEGER NOT NULL DEFAULT 1,      -- 1 上架 / 0 下架
  sort INTEGER NOT NULL DEFAULT 999,      -- 數字小排前面
  own INTEGER NOT NULL DEFAULT 0,         -- 1 昇活家自製
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'box',       -- 沒有照片時使用的插圖
  palette INTEGER NOT NULL DEFAULT 0,     -- 插圖底色 0-7，-1 = 依商品預設
  situations TEXT NOT NULL DEFAULT '',    -- 生活情境，逗號分隔
  room TEXT NOT NULL DEFAULT 'living',
  price INTEGER NOT NULL DEFAULT 0,
  why TEXT NOT NULL DEFAULT '',
  fit TEXT NOT NULL DEFAULT '',
  not_fit TEXT NOT NULL DEFAULT '',
  steps TEXT NOT NULL DEFAULT '',         -- 使用步驟，一行一個
  warn TEXT NOT NULL DEFAULT '',
  keyword TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  link_shopee TEXT NOT NULL DEFAULT '',
  link_momo TEXT NOT NULL DEFAULT '',
  link_pchome TEXT NOT NULL DEFAULT '',
  link_amazon TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(active, sort);

CREATE TABLE IF NOT EXISTS wishes (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  text TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '新願望',  -- 新願望 / 研究中 / 已做成商品 / 暫不處理
  public INTEGER NOT NULL DEFAULT 0,      -- 審核後才公開
  reply TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_wishes_public ON wishes(public, created_at);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

-- 第二版新增
ALTER TABLE products ADD COLUMN story TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN video TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS events (
  day TEXT NOT NULL, type TEXT NOT NULL, item TEXT NOT NULL DEFAULT '', extra TEXT NOT NULL DEFAULT '',
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, type, item, extra)
);

CREATE TABLE IF NOT EXISTS trials (
  id TEXT PRIMARY KEY, product_id TEXT NOT NULL, tester TEXT NOT NULL DEFAULT '', tried_on TEXT NOT NULL DEFAULT '',
  grip TEXT NOT NULL DEFAULT '', readable TEXT NOT NULL DEFAULT '', keep_using TEXT NOT NULL DEFAULT '', not_fit TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '', public INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_trials_product ON trials(product_id, public);

CREATE TABLE IF NOT EXISTS bundles (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, intro TEXT NOT NULL DEFAULT '', items TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 999, active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS lists (
  id TEXT PRIMARY KEY, title TEXT NOT NULL DEFAULT '', items TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_log (ip_hash TEXT NOT NULL, kind TEXT NOT NULL, at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_ai_log ON ai_log(ip_hash, at);
