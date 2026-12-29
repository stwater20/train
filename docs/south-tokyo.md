# 京急與東海道新幹線沿線取景

里程依遊戲起點計算。橋梁大小、位置、景深、交通班次與燈光強度按遊戲視野調整。參考照片僅用於辨認構造及位置，模型、看板及貼圖在遊戲中繪製。

## 京急本線　品川往立會川

從[品川](https://train.sectools.tw/keikyu/)出站後，選「前方」看八ツ山跨線線路橋。約 260–370 公尺是綠色鋼桁架，靠近橋口能看到斜桿、上方交叉支撐及右邊道路橋的青色欄杆。從空中俯看能看到 JR 軌道在下方斜穿。

- 依[品川至北品川步行紀錄](https://mdai.jp/travel-blog/1046.html)中的實景照片，區分道路橋與京急鐵路橋。保留舊綠色桁架時期的樣貌，沒有重現[高架化施工中的新橋](https://me38a.hatenablog.com/entry/2026/03/04/201205)。
- 下層站場簡化為八股視覺用軌道。梁柱間距與下層線形依模擬器地形重排。

## 京急空港線　京急蒲田往羽田機場

[空港線](https://train.sectools.tw/haneda/)高架段參考[京急蒲田站附近連續立體交叉工程照片](https://www.kumagaigumi.co.jp/works/002267.html)，補足兩側淺色防護板、肋條及線路槽。進入地下後，日照逐漸減弱，不同區間有冷暖燈色。燈具下的光斑及圓柱腳邊的陰影會隨列車移動掠過，接近月台時逐漸提高環境亮度。

- 離開大鳥居站後約 2.32 公里向前看，先穿過首都高速橫羽線下方，在公寓、矮房間進入穴守稻荷。往羽田端可見有樓梯和電梯的兩座跨線橋，以及舊站舍下的平交道。從[穴守稻荷月台兩端與平交道照片](https://ameblo.jp/s-limited-express/entry-12564542121.html)核對樓梯、窗帶與紅色鋼梁。橋下高度為遊戲架空電車線預留空間。
- 約 2.63 公里看左窗，綠色路肩延伸到北側商店街，可以看到站前小鳥居。對照[穴守稻荷街道照片](https://townphoto.net/tokyo/anamoriinari.html)。街道距離、建築排列和店面均有簡化。平交道僅模擬列車通過時遮斷桿放下的畫面。
- [第 3 航廈](https://www.keikyu-ad.co.jp/media/haneda_airport_terminal_3/)約 4.6 公里，兩側月台的柱列、白色牆面及黃色吊牌取材自京急廣告媒體的實景照片。
- [第 1、第 2 航廈](https://www.keikyu-ad.co.jp/media/haneda_airport_terminal_1_2/)終點約 6.5 公里，島式月台有兩排圓柱。依[出口配色紀錄](https://tetsudo-ch.com/10209228.html)和[搭車方向說明](https://mono96.jp/trip/airplane/47025/)，往機場時近車頭使用藍色 T2、近車尾使用紅色 T1。
- 機場指示牌內容、字級與重複間距配合車窗取景調整。遊戲內的標示僅供模擬體驗。

## 東海道新幹線　東京往品川

[東京出站](https://train.sectools.tw/shinkansen/)後看右窗，約 465 公尺能看到東京國際論壇的弧形玻璃棟，再從左窗看約 790 公尺處東京交通會館的露臺、植栽和屋頂圓盤。黃昏時兩棟樓的照明會逐漸亮起。約 3.28 公里處可從前方看到東京單軌電車的高架軌道斜跨新幹線，列車有自己的模擬通過時間。

- 玻璃棟的白色斜撐、幕牆、路線兩側的相對位置參考[有樂町一帶實景](https://kasvu.hatenablog.com/entry/2020/07/08/001514)。
- 東京交通會館的水平窗帶、露臺和圓形餐廳參考[外觀及窗邊眺望](https://f-banchan.net/tokyo76/)與[有樂町露臺照片](https://tokyobaychiba.com/see-many-trains-at-kotsukaikan-in-yurakucho/)。
- 浜松町的單軌梁、跨座式車身和周邊地景參考[東京單軌電車車站及跨線橋照片](https://ameblo.jp/s-limited-express/entry-12576559526.html)與[東京至浜松町沿線紀錄](https://turumigawa915.hatenablog.com/entry/2022/03/05/222104)。跨線段保留鄰近建築的視線空間，省略進站前後的部分彎道。
- 約 5.66 公里起從前方右側看高輪 Gateway 站，在 5.8 公里切到右窗。白色折紙大屋頂下有斜撐、玻璃帷幕和兩座月台。外觀參考[車站公開時的實景照片](https://www.tetsudo.com/special/report/20191127/)及 [JR 東日本車站設計資料](https://www.jreast.co.jp/press/2019/20191203_ho01.pdf#page=2)。模型縮短了與新幹線之間的距離，省略部分站場股道與後續開發的大樓。

## 驗證

於專案根目錄啟動本機靜態網站後，可用 Playwright 和 Chrome 驗證地標、隧道燈色、月台過渡和手機直式視角。

```sh
node tools/test_south_tokyo.cjs http://127.0.0.1:8157
```
