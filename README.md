# 昇活家 SHO LIFE

Cloudflare Pages + Pages Functions + D1 + R2 + Access。

```
public/            前台（index.html）與後台（admin/）
functions/api/     公開 API：商品、許願池、商品照片
functions/admin/   後台 API（由 _middleware.js 驗證 Cloudflare Access 登入）
lib/util.js        共用工具
schema.sql         資料表
seed.sql           100 件示範商品
```

## 第一次部署

```bash
npm i -g wrangler
wrangler login

# 1. 建立資料庫，把輸出的 database_id 貼到 wrangler.toml
wrangler d1 create sholife

# 2. 建立照片儲存空間
wrangler r2 bucket create sholife-images

# 3. 建資料表、匯入示範商品
wrangler d1 execute sholife --remote --file=schema.sql
wrangler d1 execute sholife --remote --file=seed.sql

# 4. 建立 Pages 專案並部署
wrangler pages project create sholife --production-branch=main
wrangler pages deploy
```

部署完成後，前台在 `https://sholife.pages.dev`。

## 5. 綁定自己的網域（選用）

Cloudflare 後台 → Workers & Pages → sholife → Custom domains。

## 6. 設定後台登入（Cloudflare Access）

沒設定之前，`/admin` 會顯示「後台尚未設定 Cloudflare Access」，任何人都進不去。

1. Cloudflare 後台 → Zero Trust → Access → Applications → Add an application → Self-hosted
2. Application domain 加兩筆：
   - `sholife.pages.dev`，路徑 `admin`
   - `*.sholife.pages.dev`，路徑 `admin`（保護預覽部署）
   - 有自己的網域的話，再加一筆自己的網域
3. Policy：Action 選 Allow，Include → Emails，填可以進後台的 Email
4. 儲存後，在應用程式的 Overview 複製 **Application Audience (AUD) Tag**
5. Zero Trust → Settings → Custom Pages 可看到團隊網域（例如 `sholife.cloudflareaccess.com`）
6. 填進 `wrangler.toml`：

   ```toml
   ACCESS_TEAM_DOMAIN = "sholife.cloudflareaccess.com"
   ACCESS_AUD = "複製的 AUD"
   ```

7. 再部署一次：`wrangler pages deploy`

之後打開 `/admin`，輸入 Email、收驗證碼就能登入。

## 本機開發

```bash
cp .dev.vars.example .dev.vars          # 本機不需要 Access 登入
wrangler d1 execute sholife --local --file=schema.sql
wrangler d1 execute sholife --local --file=seed.sql
wrangler pages dev
```

前台 http://localhost:8788 ，後台 http://localhost:8788/admin

## 上線前要換掉的

- 每件商品的賣場連結：示範資料是各平台的搜尋頁，請在後台換成昇活家賣場的商品頁
- 商品照片：在後台上傳
- 後台「設定」：LINE 官方帳號連結、網站網址
- `seed.sql` 只在第一次匯入使用，之後不要再執行（會清空商品表）

## 第二版新增

- 點擊統計（後台「數據」）、商品獨立網址 `/p/:id` 與 LINE 分享預覽卡、問問這件商品（LINE 官方帳號）
- 包裝 QR code（後台商品編輯畫面下載，掃了開 `/p/:id?from=qr` 大字使用卡）、開站問字級、二十四節氣提醒
- 唸給我聽、我的清單、家人共享清單、情境組合（後台「組合」）、選物故事與示範影片、常見問題、試用紀錄（後台「試用紀錄」）
- AI：用說的找東西、拍照找解法、右下角使用小幫手（需要 `wrangler.toml` 的 `[ai]` 設定）

既有資料庫升級：在 D1 Console 執行 `console/6-update-v2.sql`（只執行一次）。

## API

| 方法 | 路徑 | 說明 |
|---|---|---|
| GET | /api/products | 上架商品與設定 |
| GET | /api/wishes | 公開的願望 |
| POST | /api/wishes | 送出願望（每個來源每小時 5 則） |
| GET | /api/img/:key | 商品照片 |
| POST | /api/track | 匿名點擊統計 |
| GET | /api/trials | 公開的試用紀錄 |
| POST | /api/lists、GET/PUT /api/lists/:id | 家人共享清單 |
| POST | /api/ai/find、/api/ai/photo、/api/ai/help | AI 找物、看照片、使用小幫手 |
| GET | /p/:id | 商品獨立頁（含分享預覽卡） |
| GET/POST | /admin/api/products | 全部商品／新增或更新 |
| PATCH/DELETE | /admin/api/products/:id | 上下架／刪除 |
| GET | /admin/api/wishes | 全部願望 |
| PATCH/DELETE | /admin/api/wishes/:id | 狀態、公開、回覆／刪除 |
| GET/PUT | /admin/api/settings | 網站設定 |
| GET | /admin/api/stats | 點擊統計 |
| GET/POST、DELETE /:id | /admin/api/trials | 試用紀錄 |
| GET/POST、DELETE /:id | /admin/api/bundles | 情境組合 |
| POST | /admin/api/upload | 上傳照片到 R2 |
| GET | /admin/api/export | 匯出商品 CSV |
| POST | /admin/api/import | 匯入商品 CSV |

後台 API 的寫入請求需要 `x-sholife-admin: 1` 標頭（防跨站請求）。
