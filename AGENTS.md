# 列車駕駛模擬器協作規則

**使用者交代本專案的網站修改時，就包含推送上線。** 本機驗收通過後直接提交並推送到 `main`，不必再問是否推送。版號由維護者手動決定，跟網站部署分開。若使用者要求先討論、只做草稿、暫不上線或另開分支，依該次指示處理。

## 開工與上線

1. 先讀 [CHANGELOG.md](CHANGELOG.md)，再看 `git status -sb`。開工與推送前同步遠端。多個 session 共同作業時，只提交自己負責的檔案與必要的產物，保留其他人的工作，禁止強推。
2. 在本機執行相關測試。修改靜態頁來源時，執行 `python3 -B tools/build_pages.py`、`python3 -B tools/test_pages.py`，連同相關輸出一起提交。畫面變更要檢查三語、手機與桌機。
3. 確認變更範圍後，主動完成 commit 和 `git push origin main`。每次推送都會由 GitHub Pages 直接從 `main` 根目錄發布已提交的靜態檔案。平台的內建部署只負責上線，不會代跑本機測試或產生未提交的頁面。
4. 核對 [Pages 部署](https://github.com/stwater20/train/deployments) 的提交及正式網址，確認修改已生效再回報。若推送或部署失敗，查明原因、修正並重試。只有確實無法繼續時才回報具體阻礙。
5. 新增開發檔案或目錄時，檢查 [_config.yml](_config.yml) 的排除清單。不要新增 `.nojekyll`，它會略過排除規則。不得提交金鑰或私人素材。Cloudflare Worker 依其獨立流程部署。

## 手動版本紀錄

- 一般改動不升版、不新增 `.github/changes/`、不建標籤、不發 GitHub Release，也不用等湊齊一版才推送。過去的更新紀錄、標籤與 Release 保留。
- 只有維護者指定要標記版本和版號時，才在 [releases.json](releases.json) 首筆加入該版的 `version`、`date`、`level`、三語 `title` 和 `items`，並整理 [CHANGELOG.md](CHANGELOG.md)。可參考既有資料，省略 `sha` 與 `githubRelease`。重新建置並驗收三語 [更新紀錄](https://train.sectools.tw/updates/)。
- Git 標籤或 GitHub Release 另依維護者明確指示處理。只有已確認存在的正式 Release 才設定 `githubRelease` 為 `true`。
- 資源網址的 `?v=`、內容雜湊、存檔格式和授權條款仍各自維護。
