# 東京近郊三線的車窗風景

攝影資料用來核對方位、結構、外觀及運轉方向。場景在遊戲裡以程式建模，未把外部照片製成貼圖。下表里程自遊戲起點算起，標的是觀賞位置。橋長、坡度、地標距離、照明及非玩家列車通過時間均經過取景調整。

## 山手線內環

| 遊戲位置 | 看哪裡 | 比對依據 |
| --- | --- | --- |
| 1.78 公里 | 由神田進入秋葉原，上層有橫向的月台、窗帶及黃色帶列車。 | [秋葉原站構造及月台](https://ekimeguri.com/lines/jr-e/sobu/19.html) |
| 3.62 公里 | 上野公園側的格柵、折回屋頂的木色肋條與夜間簷下燈。 | [JR 東日本建築設計的公園口照片](https://www.jred.co.jp/projects/p126.html) |
| 5.76 公里 | 日暮里北側的下御隱殿橋，留意紅褐色交叉欄杆和方形燈柱。 | [橋面、燈柱及軌道遠景](https://tokyo-trip.org/spot/visiting/tk1647/) |

## 中央線快速

御茶之水前的兩座橋高度相差很大。從約 2.06 公里往前看，可以看見綠色鋼拱。約 2.26 公里切到空拍，才看得到緊貼神田川水面的地下鐵橋。紅色丸之內線依模擬時間通過，並非每次抵達都會遇到。橋下陰影和欄杆燈倒影會受水波擾動。參考 [JR 東日本「中央線が好きだ。」聖橋東側實景](https://chuosuki.jp/3841/)。

靠近新宿時，代代木方向的階梯式塔頂、鐘面與塔尖參考 [NTT 代代木大樓照片](https://thetowerinfo.com/ja/docomo-tower/)。周邊樓房、招牌及樹木為示意，能見度會因彎道、天候和視角改變。

## 京葉線

- 約 0.81 公里看荒川。中央航道上方有淺色鋼拱，左右跨的三角桁架位於橋面下，公路橋在內陸側。對照[水邊近景及摩天輪俯瞰](https://nihonisshyu.blog.fc2.com/blog-entry-7645.html)、[下游方向的側面](https://ameblo.jp/yy15917/entry-12478945327.html)和[施工資料](https://jcmanet.or.jp/bunken/wp-content/uploads/1984/jcma-1984_11.pdf#page=45)。
- 約 2.88 公里從右側看舞濱站南口，低矮弧頂、藍綠色梁柱、平台與後方跨座式單軌分層。對照[站前迴廊](https://townphoto.net/chiba/maihama.html)、[廣場、棕櫚樹及單軌](https://www.townphoto.net/chiba/maihama2.html)和[單軌車站外觀](https://commons.wikimedia.org/wiki/File:Resort_gateway_station.jpg)。單軌車窗、折返遮蔽物與動線已簡化。

## 檢查方式

在專案根目錄啟動本機靜態網站後，執行 `node tools/test_east_tokyo.cjs http://127.0.0.1:8157`。可在最後附上輸出目錄，分別擷取日間與夜間畫面。測試需有 Playwright 和 Chrome。
