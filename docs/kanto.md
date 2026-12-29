# 東京圈的軌道與光影

山手線、中央線快速、京葉線、京急本線、京急空港線和東海道新幹線共用遊戲里程來定位軌道、月台與列車。各線景物及車型的對照照片列在[東京近郊三線](east-tokyo.md)、[京急與東海道新幹線](south-tokyo.md)和[駕駛台與客室](kanto-fleet.md)。[江之電](enoden.md)另有沿海和街道路段的取景說明。

## 從駕駛台辨認線路

- 從東京往神田，用「電影模式」的前方鏡位比較兩條平行線路。山手線選用 [JR 東日本 TC 型省力化軌道論文表 1](https://www.jreast.co.jp/development/tech/pdf_62/tech-62-41-44.pdf)的既有座面式配置，枕木長 2 公尺，中心距 75 公分，沿軌道中央保留寬 2.3 公尺的固結層。這是遊戲採用的代表性斷面，實際各站前後的道床種類與更換年份未逐段確認。
- 灰色碎石邊坡、軌腰鏽色和外側線槽的相對明暗參考[日暮里下御隱殿橋俯視照片](https://tokyo-trip.org/spot/visiting/tk1647/)。道碴、軌下鏽斑和枕木陰影由程式繪製。扣件和電車線定位臂用簡化的立體輪廓，在鄰近的線路上看得較清楚。
- 進出有待避線的車站時，橋面跟著線路分岔加寬。轉轍區先鋪共用長枕木，兩股道拉開後才換成獨立枕木。護軌、連桿和道岔機構供觀察，玩家無法切換進路。
- 山手線在田端附近收束並行軌道。月台門沿軌道方向滑動，列車停靠時只有對應的月台開門，對向月台維持關閉。
- 山手線、京急空港線與東海道新幹線的乘客視角設在第二節車廂。依各線模擬編組長度計算車廂中心，讓車門在停準時對上月台門。山手線、中央線快速及京葉線的月台在停車標前保留 25 公尺，車尾後方保留 5 公尺。
- 架線上方的承力索在跨距間下垂，下方接觸線則沿軌面延伸。高架橋外牆在月台及分岔處避開軌道。

## 月台與站名牌

在一般畫質下，從車窗看站名牌的方向帶和下一站。遊戲沿用選定路線的停靠順序，縮小字級、站名拼音及部分鄰站顯示經過簡化。對向月台使用出口與改札口標示。燈箱裡的東京站紅磚站舍、聖橋、摩天輪及飛機均為程式繪製的旅行插畫，沒有將參考照片製成貼圖。

- 山手線、中央線快速與京葉線用白底綠帶、路線色方框和分列站號。對照[東京站山手線往神田的站牌](https://commons.wikimedia.org/wiki/File:JR_East_Tokyo_Yamanote_Line_Tokyo_(JY-01)_LED_Sign_(May_2023).jpg)及[山手線各站照片](https://daihida.hateblo.jp/entry/2023/08/01/214113)。
- 京急本線及空港線用深藍燈箱、淺藍分隔線與圓形編號。以[京急品川站站牌](https://commons.wikimedia.org/wiki/File:Keikyu-railway-KK01-Shinagawa-station-sign-20190122-152120.jpg)和[改建前的品川站月台照片](https://ekimeguri.com/lines/private-kanto/keikyu-main/1.html)核對色彩、鋼構和天窗。遊戲配線和棚架間距經過調整。
- 東海道新幹線用白底、橘色方向帶及假名。對照[東京站新幹線月台照片](https://ekisya.net/A-GENEKI/000-SINKAN/00-TOKYO.html)。旁邊的月台及線路供取景，未重建全站股道。

## 從車窗觀察光影

白天用車窗間距和陽光方向估算客室投影，夜間讓車頭燈照亮近處枕木。座椅、扶手和地板的實車照片見[客室細節](kanto-interior.md)。車窗、結構物尺寸、光照範圍及亮度依遊戲視野調整。車站配線、里程及照度均有簡化，實際搭乘請查閱鐵路公司的乘車資訊。

## 本機驗收

安裝 Playwright、Chrome 後，在專案根目錄執行。軌道測試直接讀取檔案，另外三項測試使用本機靜態伺服器。以下以連接埠 8157 為例。

```sh
export THREE_JS="$PWD/track/vendor/three.r149.min.js"
node tools/test_kanto_way.cjs
node tools/test_kanto_fleet.cjs http://127.0.0.1:8157
node tools/test_all_seats.cjs http://127.0.0.1:8157
node tools/test_mobile_cabs.cjs http://127.0.0.1:8157 "" yamanote chuo keiyo keikyu haneda shinkansen
node tools/test_east_tokyo.cjs http://127.0.0.1:8157
node tools/test_south_tokyo.cjs http://127.0.0.1:8157
```

軌道測試會檢查京急本線和京葉線道床的正反面、橋面邊界及岔道淨空。另在山手線、羽田機場兩站與品川站模擬停準，檢查車門中心與月台門的縱向距離、月台長度、開門方向及關門復位。
