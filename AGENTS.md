# 列車駕駛模擬器協作規則

**每次正式上線都必須升版、建立對應的 Git 標籤，並發布同版號的 GitHub 正式 Release。** 從 [v3.0.0「山海之間」](https://github.com/stwater20/train/releases/tag/v3.0.0) 開始，全站共用一套版本紀錄。

## 每次開工

- 先讀 [CHANGELOG.md](CHANGELOG.md)，再看 `git status -sb`。開工與推送前同步遠端，留意 Actions 寫回的版本提交。正式站以 [releases.json](https://train.sectools.tw/releases.json) 第一筆為準，並核對 [GitHub Releases](https://github.com/stwater20/train/releases)。
- 駕駛模擬器、即時地圖、導覽、圖鑑和小遊戲共用同一個版號。按功能分組寫紀錄，讓玩家能找到自己關心的變化。
- 資源網址的 `?v=`、內容雜湊、存檔格式、授權條款各有自己的編號。照原有機制維護，勿拿來推算或替換全站版號。

## 完成改動

- 每個功能在 `.github/changes/` 新增一個獨立 JSON，檔名不要重複。參考 [updates.json](.github/changes/updates.json)，填入 `level`、三語 `title` 與 `items`。每個項目有 `area`、三語 `text` 及選填的站內 `url`。區域用 `drive`、`game`、`live`、`guide`、`site`、`fix` 或 `community`。只寫已驗收且可公開的內容，保留已發布的記錄檔。
- 不要手動指定版號、改舊標籤或搶先發 Release。多個 session 只提交各自負責的檔案和發版說明，保留別人的變更。「尚未發布」可放草稿，Actions 不會自動公開草稿。
- 靜態頁來源有變更就跑 `python3 -B tools/build_pages.py` 和 `python3 -B tools/test_pages.py`，連同相關輸出一起提交。網站包只包含 Git 追蹤的公開資產。新增資料檔或檔案類型時檢查 [打包清單](tools/pages_artifact.py)，勿放入金鑰或私人素材。

## 什麼時候升版

- 正式站或正式服務部署新內容就要升版，包含推送到 `main` 後自動上線的變更。即使只修一處手機跑版、調整一張貼圖或改善載入速度，也要發修訂版。
- 純專案文件維護（例如只改 README、AGENTS）、尚未部署的開發提交、預覽環境及相同版本的部署重試不另升版。玩家在正式網站讀到的攻略或介紹頁有更新，仍要升版。
- 按同一批改動中影響最大的一項選擇版號。

| 類型 | 適用範圍 | 範例 |
| --- | --- | --- |
| 修訂版 | 日常小改、錯誤修正、相容性與小幅效能改善 | v3.0.0 → v3.0.1，v3.1.0 → v3.1.1 |
| 次版 | 新路線、新玩法或明顯的場景與功能升級 | v3.0.2 → v3.1.0 |
| 主版 | 跨功能的大改版或不相容變更，可加主題名稱 | v3.1.1 → v4.0.0 |

`level` 用 `patch`、`minor` 或 `major`。一般提交預設為修訂版，提交標題以 `feat:`、`feat(功能):` 或 `[minor]` 開頭會升次版，`feat!:`、`fix(功能)!:` 或 `[major]` 升主版。提交與 JSON 一起取最高級別。漏了 JSON 仍會發版，更新頁只會顯示通用說明及 GitHub 連結。

## 正式上線流程

1. 推送前確認已獲上線授權。推送到 `main` 後，[Website and releases](.github/workflows/production.yml) 序列化執行。它會核對 GitHub Pages 成功部署的提交與前版標籤，從上次上線到本次提交計算差異。一批只發一版，取消或失敗的部署不占版號。
2. 通過升版測試、全站建置與頁面檢查才會部署 Pages。先比對網站包內 `releases.json` 的雜湊，等 Pages 部署成功後才用實際部署 SHA 發布正式 GitHub Release、驗證標籤，再寫回 README、CHANGELOG、版本資料和三語更新頁。自動寫回不會再次發版。若期間有人先推送，下一次執行會按已成功部署的紀錄補齊，並核對尚未過期的 Pages 產物，禁止強推。
3. 查看 [Actions 執行結果](https://github.com/stwater20/train/actions/workflows/production.yml)，檢查正式頁面、版本與 Release，回報連結。若部署成功而發版中斷，先重跑失敗的 job，或在最新 main 執行 Run workflow。遇到標籤衝突，保留原標籤並查明原因。不可把測試、草稿、私人影片當成正式紀錄。
4. 此流程部署 GitHub Pages。獨立的 Cloudflare Worker 仍依服務本身流程部署。若實際更新正式服務，需將核准的服務更新說明與對應公開頁面一起納入同一批發版，並驗證服務。

若補發期間工作流程已更動，GitHub 可能拒絕用內建權杖為舊提交建立標籤。依 [GitHub 發布規則](https://docs.github.com/en/rest/releases/releases#create-a-release)，先比對成功部署的 SHA、網站包和遠端標籤。只有在已獲發布授權、確認缺少標籤時，才用有權限的帳號補上該標籤，再從最新 main 執行 Run workflow。既有標籤會經過遠端驗證後沿用，不要移動它。

## 玩家看到的版本

- 首頁、路線與捷運大廳的版號連到三語 `/updates/`，保留 `/updates/scenery/` 美術專題。新增功能和主版才顯示一次提醒，修訂版安靜更新。
- 問題回報預填網站版本、概略裝置與畫質，允許清除、修改。網站與回報讀同一份 `releases.json`。調整後驗收三語、手機與桌機。
