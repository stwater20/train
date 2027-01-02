# 列車駕駛模擬器協作規則

**使用者交代本專案的網站修改時，就包含推送上線。** 本機驗收通過後直接提交並推送到 `main`，不必再問是否推送。每次推送自動加 Git 版本標籤，大改版才發 GitHub Release。若使用者要求先討論、只做草稿、暫不上線或另開分支，依該次指示處理。

## 開工與上線

1. 先讀 [CHANGELOG.md](CHANGELOG.md)，再看 `git status -sb`。開工與推送前同步遠端。多個 session 共同作業時，只提交自己負責的檔案與必要的產物，保留其他人的工作，禁止強推。
2. 在本機執行相關測試。修改靜態頁來源時，執行 `python3 -B tools/build_pages.py`、`python3 -B tools/test_pages.py`，連同相關輸出一起提交。畫面變更要檢查三語、手機與桌機。
3. 確認變更範圍後，主動完成 commit 和 `git push origin main`。每次推送都會由 GitHub Pages 直接從 `main` 根目錄發布已提交的靜態檔案。平台的內建部署只負責上線，不會代跑本機測試或產生未提交的頁面。
4. 核對 [Pages 部署](https://github.com/stwater20/train/deployments) 的提交及正式網址，確認修改已生效再回報。若推送或部署失敗，查明原因、修正並重試。只有確實無法繼續時才回報具體阻礙。
5. 新增開發檔案或目錄時，檢查 [_config.yml](_config.yml) 的排除清單。不要新增 `.nojekyll`，它會略過排除規則。不得提交金鑰或私人素材。Cloudflare Worker 依其獨立流程部署。

## 日常推送

- [Tag main push](.github/workflows/version-tag.yml) 會替每次推到 `main` 的最後一筆提交加一個 Git 標籤，例 `v3.8.0 → v3.8.1 → v3.8.2`。提交標題不影響版號。它與 Pages 獨立執行，不會改檔案或提交到 `main`。
- 日常不用整理版本說明、建立 `.github/changes/` 檔案或發 Release。推完用 `git fetch origin --tags` 及 `git tag --points-at <本次提交 SHA>` 核對。若加標籤失敗，檢查並重跑該次標籤任務，保留所有既有標籤。勿為補標籤重推網站。
- 資源網址的 `?v=`、內容雜湊、存檔格式和授權條款仍各自維護。

## 大改版

1. 集中推出重要玩法、路線或全站改版時，整理這一批的三語 [更新紀錄](releases.json) 與 [CHANGELOG.md](CHANGELOG.md)，再建置、驗收。歷史紀錄、標籤和 Release 保留。日常版本只在 [Git 標籤](https://github.com/stwater20/train/tags) 查閱。
2. 依更新規模選次版或主版（如 `v3.9.0` 或 `v4.0.0`）。確認遠端尚未使用該版號後，在這次提交建立標籤，用 `git push --atomic origin main refs/tags/v3.9.0` 一起推送，指令中的版號換成實際值。標籤任務看到該提交已有版號就會略過。
3. 確認正式站與標籤對應同一筆提交，再以該標籤發一次正式 GitHub Release，核對連結。也可直接為已上線的版本標籤發 Release，不需再升版。只有確定有對應 Release 的歷史紀錄才標 `githubRelease: true`。
