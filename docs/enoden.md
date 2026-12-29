# 江之電沿線與實車比對

遊戲從稻村崎開往江之島，列車方向為藤澤。以下里程是模擬器內的距離。平面線形沿用[既有的 OpenStreetMap 採樣](../js/rail-map/enoden.js)，車站、道路及支線位置按遊戲里程對齊。轉轍器、路幅、房屋與高低差依照片估算。列車交會、平交道及車流均為遊戲模擬。

## 先看哪裡

從[江之電路線頁](https://train.sectools.tw/enoden/)進入電影模式，選自動運鏡，可以看相模灣、海岸會車、坡道平交道和路面區段。若系統已開啟減少動態效果，可手選鏡位。乘客模式裡的 10 形及第二代 500 形還能選展望席。

## 五站與軌道

| 車站 | 藤澤方向的月台 | 遊戲處理 |
| --- | --- | --- |
| [EN10 稲村ヶ崎](https://www.enoden.co.jp/train/station/inamuragasaki/) | 右側，島式 | 暖色木構雨棚、格柵與兩端會合的軌道 |
| [EN09 七里ヶ浜](https://www.enoden.co.jp/train/station/shichirigahama/) | 左側 | 彎道單線、淺色站房和山側擋牆 |
| [EN08 鎌倉高校前](https://www.enoden.co.jp/train/station/kamakurakokomae/) | 右側，靠山 | 開放式月台、直式站名、海側欄杆和國道 134 號 |
| [EN07 腰越](https://www.enoden.co.jp/train/station/koshigoe/) | 右側 | 月台只能停靠三輛車，四輛編組會提醒乘客最後一輛不開門 |
| [EN06 江ノ島](https://www.enoden.co.jp/train/station/enoshima/) | 左側 | 兩股軌道、兩側月台、木構支架與三角屋頂 |

- [海岸、七里濱及峰ヶ原信號場照片](https://favorite-selection.com/railwaypage_enoden_top3.html)用來對照沿海石牆、國道與兩股軌道的相對位置。峰ヶ原位於七里濱和鎌倉高校前之間，遊戲在約 1.59 公里處交會，沒有新增客運停站。
- [鎌倉高校前一號平交道實景](https://commons.wikimedia.org/wiki/File:Level_crossing_near_the_Kamakura-K%C5%8Dk%C5%8D-Mae_Station.jpg)與[步行方向](https://yukimis.blog.fc2.com/blog-entry-330.html)用於確認路口在鎌倉側，向藤澤行駛時先過平交道再進站。道路坡度及電影機位為取景調整。
- [腰越月台及通告照片](https://www.ricky-aoyagi.com/enoden307.html)、[神戶橋](https://townphoto.net/kanagawa/koshigoe.html)、[腰越商店街](https://townphoto.net/kanagawa/koshigoe2.html)和[龍口寺前](https://townphoto.net/kanagawa/enoshima9.html)用於站外道路、併用軌道、扇屋的舊車頭與仁王門。其他沿線店鋪與招牌部分為原創。

## 車型、駕駛台與車內

| 車型 | 實車參考 | 辨識細節 |
| --- | --- | --- |
| [300 形](https://www.enoden.co.jp/fan/museum/vehicle/300/) | [駕駛台](https://odapedia.org/archives/2051075.html)・[車室](https://www.uraken.net/rail/chiho/enoden/300.html)・[305 側面](https://railfile.jp/enoden/car/2011/07/305.html) | 左主控右煞車、木地板、單扇客門，兩門之間五扇窗 |
| [1000 形](https://www.enoden.co.jp/fan/museum/vehicle/1000/) | [駕駛台](https://jhsdf.livedoor.blog/archives/1568060.html)・[車室](https://ameblo.jp/seventhheaven1992/entry-12805983060.html) | 以初期車為例，單柄、單扇客門、三扇中窗 |
| [10 形](https://www.enoden.co.jp/fan/museum/vehicle/10/) | [駕駛台](https://miurahantou.jp/enoden-gokurakuji-kenshaku/)・[車室](https://www.uraken.net/rail/chiho/enoden/10.html) | 弧窗、復古內裝與前方展望席 |
| [500 形](https://www.enoden.co.jp/fan/museum/vehicle/500/) | [駕駛台](https://railmechanos.net/?p=21603)・[車室](https://style.design-the-sight.com/?p=15392)・[502 側面](https://railfile.jp/enoden/car/2008/03/502.html) | 第二代車，遮陽板、雙扇客門及前方展望席 |

駕駛台依遊戲視野調整儀表位置和尺寸，顯示的壓力為模擬煞車缸壓力，負荷為遊戲牽引力比例。車內呈現前方兩個連接車體，連接盤固定。海報、站名與提示為遊戲自製，並未將上述網路照片當作場景貼圖。選車照片的攝影者與授權另見[照片清單](../art/rolling-stock/CREDITS.md)。

## 測試

以專案根目錄提供靜態網站並安裝 Playwright 和 Chrome 後，分別執行下列腳本。範例使用本機 8157 埠。

```sh
node tools/test_enoden_way.cjs http://127.0.0.1:8157
node tools/test_enoden_cabs.cjs http://127.0.0.1:8157
node tools/test_enoden_interior.cjs http://127.0.0.1:8157
node tools/test_enoden_street.cjs http://127.0.0.1:8157
```
