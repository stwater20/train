# 三語列車模型館

從台灣或日本圖鑑進入 `/trains/models/`。分享連結的 `train` 參數使用遊戲車型代碼。例如 `?train=emu800` 會顯示台鐵 EMU800，`?train=e300` 會顯示江之電 300 形。進入模擬器時沿用原有車型解鎖規則。

## 展館操作

- 3D 展示台可選棚拍、晴天、夕照或夜間。2.5D 風景館提供夏日縱谷、夕照海灣、極光雪夜。在風景館按「行駛」，鏡頭會跟著列車，橋面、電桿和植被會依序通過。
- 「戰鬥模式」是列車能力檔案。可用左右方向鍵、在插圖上左右滑動或按箭頭換車。搜尋也接受稱號及專屬天賦，例如輸入「斬風長鋒」可找到 700T。分享連結使用 `?train=t700&view=battle`。
- 按「看車頭」後，左右拖曳會以車頭為中心轉動。再按一次回到整車。雙擊或用加減鍵放大，放大後拖曳可以移動近景。方向鍵調整角度，Home 回到預設鏡位。
- 頭燈和車廂燈可各自開關。切換光線時，白天預設關燈，夕照和夜間預設開燈。相機按鈕會輸出目前鏡位的 PNG，包含背景、列車、光暈及天氣。
- 分享及切換語言時保留車型、展館、光線和燈光設定。`view=hd` 代表風景館，`light=sun|dusk|moon` 選擇場景，`lamps` 的兩位數依序代表頭燈與車廂燈。例如 `?train=emu900&view=hd&light=moon&lamps=01` 只會亮車廂燈。

## 戰鬥模式的數據

`tools/model_profiles.py` 按車型代碼指定實車資料和參考連結。製作頁面時會和 `tools/model_talents.py` 的三語稱號、天賦與原理說明一同寫入模型清單。這些資料只用於展示，不參與駕駛計算。圖卡使用專案繪製的模型圖和星盤，瀏覽時不會向資料來源網站請求圖片。

- 速度欄註明引用的是營運、設計、車輛、路線或試車資料。山線區間採用範圍值。請以遊戲行駛當下的路線速限為準。
- 座位數只算座席，定員可以包含站位。欄名會標明適用於單輛、兩輛一組或整列。捷運估算載客量、林鐵客車範例及資料連結可在「數據說明與來源」查看。
- 京急 2100、600 和 800 形按兩輛先頭車和其餘中間車的定員加總。新 1000 形依不鏽鋼車批次列出中間車定員範圍。遊戲編組的車數、長度與目的地另列。

## 車輛與收藏

- 三種展示模式共用 `tools/model_stock.py` 的 39 款清單，台灣 24 款，日本 15 款。編組、軌距與目的地沿用模擬器設定。以遊戲車型代碼計數，同車型在不同路線出現時只收一次。中運量列車以環狀線的 117 號車為例。
- 有車型專頁的列車沿用圖鑑收藏。京葉線與中央線快速的 E233 各有展示，但共用車系收藏。沒有專頁的車型另存於 `rail-models-display`。林鐵、捷運與輕軌可查閱站內的路線介紹。EMU500、EMU800 和 DR1000 提供實車相簿連結。
- `js/model-car.js` 以 `firstOnly` 建構三款高速列車的先頭車，其餘車型透過 `displayCars` 選擇展示輛數。大部分模型展示一輛，檜木客車與 DL-42 一起展示，淡海與安坑輕軌保留完整五節。駕駛模式仍建立完整編組。
- 林鐵機車的駕駛室由車廂燈開關控制。SL-31 的煙囪位置取自車體幾何，遊戲跟拍與 2.5D 風景館共用蒸汽特效。風景館按「行駛」才會推進蒸汽，按「停車」即可定格。
- 觀光跟拍、玩家列車和對向車共用車頭曲面、前窗及雨刷。`js/taiwan-cabs.js` 和 `js/japan-cabs.js` 在繪製端面時記錄燈具和雨刷的座標，讓立體零件與塗裝對齊。三款高速車的窗框及雨刷沿專用車殼曲面建構。
- `js/model-stage.js` 負責鏡位、展示底座、倒影和輸出。`js/model-scenery.js` 繪製背景、天氣和光暈，`js/model-diorama.js` 依車型軌距建構風景館的橋梁。換車會釋放舊幾何、材質與貼圖。沒有 WebGL 時顯示同一份模型輸出的 WebP，仍可選車、收藏及進入駕駛。

## 素材來源

車體、車窗、燈具與塗裝由專案程式繪製。兩館與行駛中的列車省略業者徽記及品牌字樣，保留車號及行先。車輛參考資料見[外觀紀錄](../art/rolling-stock/EXTERIORS.md)。實車相簿只提供連結，展館不預載相簿或使用商品照片製作模型貼圖。風景使用專案既有的 `art/lofi/` 與 `art/hualien/sky.webp`。

專案素材條款見 [LICENSE 第 4 節](../LICENSE)，第三方攝影的署名與授權見[照片來源](../art/rolling-stock/CREDITS.md)，繪圖函式庫見 [Three.js 授權](../track/vendor/three.LICENSE.txt)。展館用的渲染圖與遊戲中的列車簡化模型都沒有宣稱獲得業者背書。

## 重新出圖與驗收

變更車體、車型清單或鏡位後，在專案根目錄執行 `python3 -B tools/build_pages.py`。以本機靜態伺服器開啟網站，以下命令假設使用 8161 埠，瀏覽器測試需要 Playwright 和 Chrome。

```sh
node tools/render_models.cjs http://127.0.0.1:8161
node tools/render_route_frames.cjs
node tools/test_rail_scene.cjs http://127.0.0.1:8161
node tools/test_model_stock.cjs
node tools/test_model_shelf.cjs http://127.0.0.1:8161
node tools/test_model_halls.cjs http://127.0.0.1:8161
node tools/test_model_profiles.cjs http://127.0.0.1:8161
THREE_JS=$PWD/track/vendor/three.r149.min.js node tools/test_exteriors.cjs http://127.0.0.1:8161
node tools/test_scenic_stock.cjs http://127.0.0.1:8161
python3 -B tools/test_pages.py
```

渲染器封鎖外部請求和圖片載入，從本機模型產生 `art/models/` 與 `og/models.jpg`。網址後可指定車型代碼，例如 `sl31 hinoki`。只有重繪 EMU800 時會更新分享圖。變更公開資源時記得更新 `tools/model_shelf.py` 的版本號並重新產生頁面。

`test_model_stock.cjs` 會先逐線讀取遊戲車隊，檢查三語清單、模型卡片和駕駛連結，避免新增車型時漏收。`test_model_halls.cjs` 會逐款建立模型，檢查展示輛數、貼軌高度、頭燈和車廂燈的四種組合。

花東線與日本線的選車卡使用 `art/models/`。大廳動畫及天氣預覽由 `js/rail-scene.js` 繪製車號、檢修門及格柵。調整後以 `render_route_frames.cjs` 擷取淡水、機場、京急及羽田四條路線的縮圖，載入動畫前也顯示這一版。

`test_exteriors.cjs` 檢查編組、車體文字、尾燈和隧道照明，含特殊塗裝。網址後加上輸出目錄即可取得車頭車尾對照圖 `exteriors.png` 及左右車側與中間車對照圖 `flanks.png`。圖案須另以畫面核對。

`test_scenic_stock.cjs` 在觀光模式逐車取景，檢查移動、顯示位置、退出後的狀態，以及對向、待避和追越列車。可在網址後加上目錄保存畫面，並指定路線，例如 `/tmp/tours alishan keiyo br`。
