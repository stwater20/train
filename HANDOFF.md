# 接手紀錄：部署國道路況的中繼站

更新：2026-12-26。做完後請更新或刪除這份檔案。

## 現在的狀況

即時地圖的「國道路況」時好時壞。修正已寫好並推上 `main`（`b99ece75c`），但只生效一半：

| 部分 | 在哪裡 | 狀態 |
| --- | --- | --- |
| 網頁（顯示「暫用上次資料」和資料時間） | GitHub Pages，推送後自動發布 | 已上線 |
| 中繼站 `rail-live`（實際去抓資料的程式） | Cloudflare Worker，要手動部署 | **還沒部署，線上仍是舊版** |

**剩下要做的事：把 `workers/rail-live/` 部署到 Cloudflare，再檢查路況是否比較不會消失。**
網頁和新舊中繼站都相容，所以不急，晚點部署也不會壞掉。

## 部署步驟

需要 Node.js 22.19 以上、Wrangler，以及能管理 `sectools.tw` 的 Cloudflare 帳號。登入要由帳號本人操作。

1. 取得最新程式，先跑離線測試。四個都要通過，不會連到外部服務：

   ```bash
   git pull
   for t in freeway_worker live_worker tdx_gate status_worker; do node tools/test_$t.mjs || break; done
   ```

2. 登入，並記下目前線上的版本 ID，萬一要退回時會用到：

   ```bash
   cd workers/rail-live
   npx wrangler login
   npx wrangler deployments list --name rail-live
   ```

3. 準備 `wrangler.jsonc`。這台電腦以前部署過、檔案還在的話直接沿用。沒有的話複製範本，再把 `REPLACE_WITH_EXISTING_TRAIN_SERVICE_STATUS_ID` 換成 `train-service-status` 的 ID：

   ```bash
   cp -n wrangler.example.jsonc wrangler.jsonc
   npx wrangler kv namespace list
   ```

4. 試跑。這一步不會動到線上，確認輸出有列出 `RAIL_STATUS` 和 `TDX_GATE`：

   ```bash
   npx wrangler deploy --dry-run
   ```

5. 正式部署：

   ```bash
   npx wrangler deploy
   ```

注意：

- 這次沒有新的綁定或 migration，**不要改 `migrations` 裡的 tag**。
- TDX 金鑰已經存在 Cloudflare，部署不會刪掉，不用重新輸入，也不要寫進檔案。
- `wrangler.jsonc` 已列在 `.gitignore`，不要提交。

## 部署後檢查

1. `https://rail-api.sectools.tw/health` 要回 `{"ok":true,"configured":true,"shared":true}`。
2. `https://rail-api.sectools.tw/status` 的 `usage` 還在，本月次數沒有歸零。
3. 打開 <https://train.sectools.tw/live/>，臺鐵列車正常；在「圖層」打開國道路況，有路段和資料時間。
4. 量成功率，約 10 分鐘。這個來源不使用 TDX 額度：

   ```bash
   for i in $(seq 10); do curl -s -m 25 -o /tmp/fw.json -w '%{http_code} %{time_total}s ' https://rail-api.sectools.tw/layers/freeway; grep -o '"stale":true' /tmp/fw.json || echo; sleep 62; done
   ```

   `200` 是正常，`200 … "stale":true` 是暫用上一份，`503` 是抓不到。

有問題就退回步驟 2 記下的版本：

```bash
npx wrangler rollback <版本 ID> --name rail-live
```

## 部署後會變怎樣

- **會改善的**：抓不到時多半還有上一份可以顯示，不會整個圖層消失。
- **不一定會改善的**：抓取本身的成功率。香港節點也常逾時，指定亞太區未必有用。如果經常看到「暫用上次資料」，就是來源還是很難連上。

## 為什麼會抓不到

舊版從訪客附近的 Cloudflare 節點去抓高公局（台灣）的資料，等 10.5 秒沒回應就算失敗，失敗結果再保留 60 秒。從開發用的電腦直接連來源一直很快（約 0.3 秒），所以問題在 Cloudflare 到來源之間。離台灣很近的香港節點也一樣會逾時，真正的原因還沒找到。

部署前量到的結果，可以拿來跟部署後比較：

| 2026-12-26 | 經過的節點 | 成功 | 失敗 |
| --- | --- | --- | --- |
| 09:25–09:31 | 聖荷西（SJC） | 5 | 2 |
| 20:37–20:47 | 香港（HKG） | 2 | 7 |

失敗的那幾次大多卡了約 11 秒才回 503。晚上那次同時直接連來源，9 次全部成功，最慢 0.7 秒。

新版的做法（`workers/rail-live/freeway.js`）：

- 由一個指定在亞太區的共用物件統一抓取，5 秒沒回應就再試一次。
- 還是抓不到就回上一份並加上 `stale: true`，資料超過 15 分鐘才回 503。
- 失敗後只休息 30 秒。

## 如果部署後還是常常 503

前兩項都還沒試過：

- 改由台灣的主機定時抓資料，再交給中繼站。直接連線一直很穩，這個方向最有機會。
- 換地區：Cloudflare 只在物件**第一次建立時**採用地區設定。要改成 `apac-ne`，必須同時把 `worker.js` 的 `freewayFeed()` 裡的物件名稱 `freeway` 換成新名字，只改地區不會生效。
- 讓瀏覽器直接讀來源這條路走不通：高公局沒有開放跨站讀取（2026-12-26 確認）。

## 其他還沒處理的事

- **臺鐵誤點可能有類似問題**：2026-12-26 的 `/status` 紀錄，56 次取樣有 46 次正常，最近一次失敗原因是 `upstream`。它用的是另一個沒有指定地區的共用物件（`tdx.js`），原因還沒查。
- 英文、日文版的圖層面板還有幾處中文，例如「查看所選路段」、「鐵路」和道路名稱。
- `tools/test_express_ui.cjs` 和 `tools/test_runbook.cjs` 在這次修改之前就會失敗，還沒查。
- 只用 Chrome 測過，Safari、Firefox 和實體手機還沒測。

## 繼續開發時要知道的

- 改了即時地圖的 JS 或 CSS，要把 `tools/live_page.py` 的 `VERSION`、`MAP_VERSION` 換成沒用過的號碼（目前已發布 `2026122605`），再執行 `python3 -B tools/build_pages.py`，不然訪客會讀到舊檔。
- 瀏覽器測試需要 Playwright 和 Chrome，同時最多跑 2 到 3 個，太多會誤判逾時。
- 原本那台電腦上沒有需要另外搬過來的程式，要用的都在 `main`。
