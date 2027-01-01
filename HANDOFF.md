# 列車即時地圖中繼站

## 2027-01-01 新增的 TDX 用量預估、班表備援與誤點統計

前端和 Worker 各自發布。2027-01-01 已更新 `rail-live`，沿用原有的 `TDX_GATE`、`RAIL_STATUS` 和金鑰，沒有新增 migration。部署後確認健康檢查通過，當月用量保留，誤點歷史端點回傳前 30 天的日期範圍，首日尚無已結算樣本。

- `/status` 的 `usage.forecast` 按台灣時間，以本月記錄的日均點數推估月底用量。若本月尚未完整記錄，計算從開始統計時算起，不足一天按一天計。這個估計只涵蓋本站，TDX 會員中心才有帳戶實際餘額。
- 可以把分配給本站的每月點數設為 Worker 一般環境變數 `TDX_MONTHLY_BUDGET`。只接受有限正數，設定值和估計餘額都會公開。留空、非正數或無效值不指定預算。未設定時，可在「網站服務 → TDX 查詢用量」輸入點數試算，輸入內容只保留在當前分頁，不會改動站台。舊的 `TDX_MONTHLY_POINTS` 不會生效。
- 達到預算的 80%，或本月至少有一天的統計且推估會超支時，延長部分 TDX 共用快取。即使沒設預算，上游傳回 429 時也會先遵守冷卻時間，恢復後再節流 30 分鐘。北捷進站與 TDX 公車快取延長至 120 秒，營運公告至 30 分鐘。臺鐵車次動態仍用 60 秒快取，每分鐘 5 次的最後一筆保留給它。達到試算預算不會停止查詢。
- 取得當天第一份有效臺鐵或高鐵班表時，另外將它寫入 `RAIL_STATUS`，台灣時間午夜過期，通常一天寫兩次。共用物件故障或回傳過期班表時，邊緣節點可用同日備份，首次恢復的回應會標示 `X-Cache: BACKUP`。沒有新班表就沒有當日備份。更新前已存進共用快取的班表會在下次向 TDX 取得新資料時才建立備份。
- `GET /history/delay` 回傳前 30 個完整台灣日期的臺鐵車次摘要，起訖日為 `from`、`to`。每個 `runs[車次]` 有取樣日數 `days`、誤點不到三分鐘的天數 `onTime`、含準點日在內的平均誤點分鐘 `avg`。共用物件利用既有查詢，按日期和車次保留當日最後一筆有效回報。採 31 個輪替儲存格，包含尚未結算的今天。沒人查詢、抓取失敗或沒有回報就不列入。這是歷史觀測，不能代表正式抵達紀錄。全站共用同一份摘要，無需上傳訪客查詢或收藏，也不會定時加查 TDX。

部署後檢查 `https://rail-api.sectools.tw/status` 是否有 `usage.forecast`，再查 `https://rail-api.sectools.tw/history/delay` 是否有正確的起訖日期。第一天的 `runs` 可以是空物件，隔日才會納入今天的取樣。前端若尚未收到新版回應，會沿用現有用量資料，不顯示試算。

## 2026-12-29 國道路況備援

更新於 2026-12-29。GitHub Pages 與 Cloudflare 的 `rail-live` 已套用國道路況備援。現有綁定與 TDX 用量紀錄均保留。部署後每隔約一分鐘檢查一次，四次各有 464 筆。第三次回傳標示為暫存的上次資料，第四次恢復新資料。這是短期抽測，仍要觀察長期的上游連線情形。

## 日後更新中繼站的步驟

需要 Node.js 22.19 以上、Wrangler，以及能管理 `sectools.tw` 的 Cloudflare 帳號。登入要由帳號本人操作。

1. 取得最新程式後，先跑五個 Worker 離線測試。有安裝 Playwright 和 Chrome 的環境也能執行三語用量頁的模擬測試。

   ```bash
   for t in freeway_worker live_worker tdx_gate tdx_resilience status_worker; do node tools/test_$t.mjs || break; done
   node tools/test_status_usage.cjs
   node tools/test_live_quota.cjs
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

- 僅更新國道資料處理時不需要新增綁定，**不要改 `migrations` 裡的 tag**。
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
- 2026-12-29 使用隔離的 Chrome 設定檔重測 `tools/test_express_ui.cjs` 與 `tools/test_runbook.cjs`，兩項均通過。前者使用模擬播放器，後者需要可載入 Three.js。
- 只用 Chrome 測過，Safari、Firefox 和實體手機還沒測。

## 繼續開發時要知道的

- 改了即時地圖的 JS 或 CSS，要把 `tools/live_page.py` 引用該檔的版本號（`VERSION`、`MAP_VERSION` 或 `TRACKER_VERSION`）更新，再執行 `python3 -B tools/build_pages.py`，不然訪客會讀到舊檔。
- 瀏覽器測試需要 Playwright 和 Chrome，同時最多跑 2 到 3 個，太多會誤判逾時。
- 原本那台電腦上沒有需要另外搬過來的程式，要用的都在 `main`。
