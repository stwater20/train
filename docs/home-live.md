# 首頁即時地圖入口

在 [Cloudflare Zaraz Monitoring](https://developers.cloudflare.com/zaraz/monitoring/) 選取相同時段，依事件名稱查看次數。各入口的點擊率等於該入口的點擊次數除以顯示次數。沒有顯示資料時不計算。

| 首頁位置 | 顯示 | 點擊 |
| --- | --- | --- |
| 查車次・看誤點 | `train_home_live_quick_view` | `train_home_live_quick_click` |
| 查車與轉乘的即時地圖卡片 | `train_home_live_card_view` | `train_home_live_card_click` |

三語首頁合併統計。分頁在前景且入口至少有一半進入畫面時記一次顯示。若先點擊，會一併補記顯示。每次載入首頁，每個入口各記一次顯示和一次點擊。從駕駛畫面回到同一頁不重計，重新載入則重新計算。

這些數字統計入口使用情形。同一人可使用兩個入口，不能相加推算人數。瀏覽器封鎖統計或離頁時傳送失敗都可能少計。路線頁和選單裡的地圖連結不列入。
