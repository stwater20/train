# 三語列車模型館

從台灣或日本圖鑑進入 `/trains/models/`。分享連結的 `train` 參數使用遊戲車型代碼。例如 `?train=emu800` 會顯示台鐵 EMU800，`?train=e300` 會顯示江之電 300 形。進入模擬器時沿用原有車型解鎖規則。

## 車輛與收藏

- `tools/model_stock.py` 將車型連到圖鑑和駕駛路線，提供中英日辨識提示。長度、目的地與輛數取自遊戲設定。模型僅展示先頭車，細節與比例有簡化。
- 台灣專頁和日本車型沿用原圖鑑的瀏覽器收藏。京葉線與中央線快速的 E233 外觀各自展示，收藏同一個車系時兩款都會標記。台灣 EMU500 和 EMU800 另存於 `rail-models-display`，實車連結直接開啟來源相簿。
- `js/model-car.js` 透過 `firstOnly` 只建構一節車。三款高速列車使用 `js/n700st.js`，其餘車型使用 `js/picture-train.js`。駕駛模式預設仍建立完整編組。
- `js/model-stage.js` 負責軌道底座、車窗照明、背景與互動鏡位。換車會釋放舊幾何、材質與貼圖。沒有 WebGL 時顯示同一份模型輸出的 WebP，仍可選車、收藏及進入駕駛。

## 重新出圖與驗收

變更車體、車型清單或鏡位後，在專案根目錄執行 `python3 -B tools/build_pages.py`。以本機靜態伺服器開啟網站，以下命令假設使用 8161 埠，瀏覽器測試需要 Playwright 和 Chrome。

```sh
node tools/render_models.cjs http://127.0.0.1:8161
node tools/test_model_stock.cjs
node tools/test_model_shelf.cjs http://127.0.0.1:8161
python3 -B tools/test_pages.py
```

渲染器只讀取本機模型，更新 `art/models/` 和 `og/models.jpg`。變更公開資源時記得更新 `tools/model_shelf.py` 的版本號並重新產生頁面。
