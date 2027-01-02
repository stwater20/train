# -*- coding: utf-8 -*-
"""產生各語言的入口頁：/（中文）、/en/、/ja/，以及 sitemap.xml 和繁中分區網站地圖。

index.html 是遊戲共用版型，捷運導覽資料在 metro_data.py。這支程式會改 <!--SEO-->、<!--ABOUT-->、<!--FORCE--> 標記之間的內容，
en/ 與 ja/ 底下的頁面會把 css/、js/ 路徑改成 ../。改完 index.html 之後執行：

    python3 tools/build_pages.py
"""
import io, json, os, re
from html import escape
from urllib.parse import urlsplit
from xml.etree import ElementTree
from metro import build_metro, brand, GUIDE, metro_desks
from live_page import live_page
import rail_pages
import play_entry
import arcade
import greetings
import stickers
import scenery_update
import release_page
import support_page
import taiwan_trips
import trip_pages
import ride_notes
import track_game
import n_gauge
import stamp_game
import about_page
import announcements
import lofi
import rail_stories
import bento_maker
import tw_bento
import jp_bento
import japan
import japan_school
import japan_collection
import model_shelf
import photo_credits
import rail_guides
import thsr
from rail_collection import collection, museum

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://train.sectools.tw'
PATHS = {'zh': '/', 'en': '/en/', 'ja': '/ja/'}
HTML_LANG = {'zh': 'zh-Hant', 'en': 'en', 'ja': 'ja'}
OG_LOCALE = {'zh': 'zh_TW', 'en': 'en_US', 'ja': 'ja_JP'}
OG_IMAGE = SITE + '/og.jpg'
GITHUB = 'https://github.com/stwater20/train'
SIM_UPDATED = '2027-01-03'  # Last substantive simulator/content change, not the build date.
RAIL_MAP_VERSION = '2026122301'  # js/rail-map/ 的快取版本
DATE_PUBLISHED = '2026-10-23'   # 第一個 commit 的日期
# Google AdSense
# ADSENSE_CLIENT：發布商 ID，用來產生 ads.txt 和手動廣告版位。
# ADSENSE_INJECT：False 表示 AdSense 主程式由 Cloudflare Zaraz 注入，這裡不重複加。
# ADSENSE_SLOT：回應式多媒體廣告單元 ID（data-ad-slot），留空就只用自動廣告、不放手動版位。
ADSENSE_CLIENT = 'ca-pub-1946121873919285'
ADSENSE_INJECT = False
ADSENSE_SLOT = ''

TEXT = {
  'zh': {
    'title': '列車駕駛模擬器｜台鐵、捷運、江之電與新幹線',
    'desc': '在手機或電腦免費玩 3D 火車駕駛遊戲，體驗台日 13 條鐵道路線。從台灣高鐵、花東線、平溪線到日本江之電、山手線與東海道新幹線，能練習煞車進站，也能從車窗看風景。搭車前可查台鐵即時動態、高鐵時刻與火車誤點。',
    'name': '列車駕駛模擬器',
    'about': '''<section class="about">
    <h2>瀏覽器就能玩的列車駕駛模擬器</h2>
    <img class="about-shot" src="/og/zh-home.jpg" width="1200" height="630" loading="lazy" decoding="async" alt="列車駕駛模擬器的遊戲畫面">
    <p>從<a href="/hualien/">台鐵花東線</a>的區間車，到<a href="/thsr/">台灣高鐵</a>的 700T 和 N700ST，手機或電腦都能直接試駕。想沿途看風景，可以換到靠窗座位，或讓電影模式自動切換車內外鏡頭。</p>
    <p>到<a href="/trains/">台灣列車圖鑑</a>看實車照片、比較車型，或走進<a href="/museum/">鐵道歷史館</a>，看台灣鐵路怎麼連成一圈。</p>
    <p>喜歡日本鐵道？在<a href="/trains/japan/">日本列車圖鑑</a>查車型、比對實車照片，也能到<a href="/museum/japan/">日本鐵道歷史館</a>，看山手線怎麼連成一圈。</p>
    <h2>台灣鐵路即時動態與時刻表</h2>
    <p>在月台等車，可以用<a href="/live/tra/">台鐵即時動態</a>看誤點與預估到站時間。搭高鐵接駁，從<a href="/live/thsr/">高鐵即時動態</a>查下一班車和依時刻表推算的位置。</p>
    <p>準備出門搭車？在<a href="/live/">火車即時動態地圖</a>輸入車次，或用<a href="/delays/">台鐵誤點排行榜</a>查常搭班次晚幾分鐘。也能查看<a href="/status/">營運公告</a>、<a href="/live/route/">台鐵與高鐵票價和時刻表</a>、<a href="/live/bus/">公車即時位置</a>與<a href="/live/freeway/">高速公路路況</a>。</p>
    <h2>選一條路線開始駕駛</h2>
    <ul>
      <li><b>台灣花東線</b>（花蓮 → 吉安 → 志學 → 平和 → 壽豐）：區間車穿過稻田，西邊就是中央山脈。附新手教學。</li>
      <li><b><a href="/pingxi/">台鐵平溪線</a></b>（三貂嶺 → 十分 → 平溪 → 菁桐）：沿基隆河谷鑽過隧道、跨上鐵橋，慢速穿越十分老街，夜裡看天燈升空。</li>
      <li><b>阿里山林業鐵路祝山線</b>（阿里山 → 對高岳 → 祝山）：762 mm 窄軌登山鐵道，最陡 62‰，搭日出列車看雲海日出。</li>
      <li><b>台北捷運淡水信義線</b>（北投 → 關渡 → 紅樹林 → 淡水）：雙線區間，看關渡大橋、淡水河紅樹林與觀音山。</li>
      <li><b>桃園機場捷運</b>（長庚醫院 → 林口 → 山鼻 → 坑口 → 機場第一航廈）：林口台地最陡 40‰ 的長下坡，看得到桃園平原的埤塘與機場跑道，最後進隧道停進地下站。</li>
      <li><b>京急空港線</b>（京急蒲田到羽田機場）：從高架下到大鳥居，再經天空橋駛向各航廈。</li>
      <li><b>東海道新幹線</b>（東京到品川）：駕駛 16 輛編組的 N700S，挑戰市區限速與進站煞車。</li>
      <li><b>京急本線</b>（品川 → 北品川 → 新馬場 → 青物橫丁 → 鮫洲 → 立會川）：紅色電車、八ツ山橋、北品川的平交道，在鮫洲等快特超車。</li>
      <li><b>JR 京葉線</b>（新木場 → 葛西臨海公園 → 舞濱 → 新浦安 → 市川鹽濱）：東京灣邊的高架雙線，看得到摩天輪和海。</li>
      <li><b>日本江之電</b>（稻村崎 → 七里濱 → 鎌倉高校前 → 腰越 → 江之島）：相模灣、富士山、江之島、鎌倉高校前平交道，以及腰越到江之島的路面電車區間。</li>
    </ul>
    <p>可以選晴天、黃昏、夜間或雨天，有行車音效、車內廣播與成就徽章。</p>
    <p class="about-links">原始碼公開在 <a href="https://github.com/stwater20/train" target="_blank" rel="noopener">GitHub</a>。如果喜歡這個專案，歡迎給我們一顆星，謝謝！本遊戲由 <a href="https://sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=about" target="_blank" rel="noopener">SecTools.tw</a> 製作與維護，也歡迎看看我們的<a href="https://sectools.tw/tools?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=about" target="_blank" rel="noopener">免費線上資安工具</a>。</p>
  </section>''',
  },
  'en': {
    'title': 'Train Simulator | Drive trains in Taiwan and Japan',
    'desc': 'Drive 13 routes in this free 3D browser game. Take the Enoden along the coast, stop a Shinkansen at Shinagawa or cross the Hualien valley. Explore the live Taiwan train map, too.',
    'name': 'Train Driving Simulator',
    'about': '''<section class="about">
    <h2>A train driving simulator that runs in your browser</h2>
    <img class="about-shot" src="/og/en-home.jpg" width="1200" height="630" loading="lazy" decoding="async" alt="Train Driving Simulator screenshot">
    <p>Drive from a 3D cab view: work the master controller and brake, and stop the front of the train right on the platform mark. No install needed, and it works on phones.</p>
    <ul>
      <li><b>Hualien Line, Taiwan</b> (Hualien → Ji’an → Zhixue → Pinghe → Shoufeng): a local EMU through rice paddies beside the Central Mountain Range. Includes a tutorial.</li>
      <li><b><a href="/en/pingxi/">Pingxi Line, Taiwan</a></b> (Sandiaoling → Shifen → Pingxi → Jingtong): a diesel branch line up the Keelung River gorge, through tunnels and right down the middle of Shifen Old Street, with sky lanterns after dark.</li>
      <li><b>Alishan Forest Railway, Zhushan Line</b> (Alishan → Duigaoyue → Zhushan): 762 mm narrow-gauge mountain railway, grades up to 62‰, and a sunrise train above a sea of clouds.</li>
      <li><b>Taipei Metro Tamsui Line</b> (Beitou → Guandu → Hongshulin → Tamsui): double track past the Guandu Bridge, the Tamsui River mangroves and Guanyin Mountain.</li>
      <li><b>Taoyuan Airport MRT</b> (Chang Gung Memorial Hospital → Linkou → Shanbi → Kengkou → Airport Terminal 1): a 40‰ descent off the Linkou plateau past the ponds of the Taoyuan plain and the runways, ending in an underground station.</li>
      <li><b>Keikyū Airport Line</b> from Keikyū Kamata to the terminals of Haneda Airport.</li>
      <li><b>Tokaido Shinkansen</b> from Tokyo to Shinagawa aboard a 16-car N700S.</li>
      <li><b>Keikyū Main Line</b> (Shinagawa → Kita-shinagawa → Shimbamba → Aomono-yokochō → Samezu → Tachiaigawa): the red trains, the Yatsuyama bridge, the Kita-shinagawa crossings, and an express overtaking you at Samezu.</li>
      <li><b>JR Keiyō Line</b> (Shin-Kiba → Kasai-Rinkai-Kōen → Maihama → Shin-Urayasu → Ichikawashiohama): elevated double track along Tokyo Bay with the Ferris wheel and the sea.</li>
      <li><b>Enoden, Japan</b> (Inamuragasaki → Shichirigahama → Kamakura-Kōkōmae → Koshigoe → Enoshima): Sagami Bay, Mt Fuji, Enoshima, the famous Kamakura-Kōkōmae crossing and street running into Enoshima.</li>
    </ul>
    <p>Choose sunny, dusk, night or rain, with train sounds, onboard announcements and achievement badges.</p>
    <p class="about-links">The source code is on <a href="https://github.com/stwater20/train" target="_blank" rel="noopener">GitHub</a>. If you enjoy the project, we’d appreciate a star. Thank you! Made and maintained by <a href="https://sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=about" target="_blank" rel="noopener">SecTools.tw</a>; have a look at our <a href="https://sectools.tw/tools?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=about" target="_blank" rel="noopener">free online security tools</a> too.</p>
  </section>''',
  },
  'ja': {
    'title': '電車運転シミュレーター｜江ノ電・新幹線・台湾の鉄道',
    'desc': 'スマホやパソコンのブラウザで遊べる無料の3D運転ゲーム。江ノ電や山手線、台湾の花東線など全13路線で運転や車窓を楽しめます。台湾の列車位置や遅延情報も地図で確認できます。',
    'name': '電車運転シミュレーター',
    'about': '''<section class="about">
    <h2>ブラウザで遊べる電車運転シミュレーター</h2>
    <img class="about-shot" src="/og/ja-home.jpg" width="1200" height="630" loading="lazy" decoding="async" alt="電車運転シミュレーターのゲーム画面">
    <p>運転台からの3D視点でマスコンとブレーキを操作し、ホームの停止位置目標に先頭を合わせて止めるゲームです。インストール不要、スマホでも遊べます。</p>
    <ul>
      <li><b>京急空港線</b>（京急蒲田から羽田空港へ）高架から地下に入り、各ターミナルに停車します。</li>
      <li><b>東海道新幹線</b>（東京から品川へ）16両編成のN700Sで都心の高架を走ります。</li>
      <li><b>京急本線</b>（品川 → 北品川 → 新馬場 → 青物横丁 → 鮫洲 → 立会川）：赤い電車、八ツ山橋、北品川の踏切、鮫洲での快特待避。</li>
      <li><b>JR京葉線</b>（新木場 → 葛西臨海公園 → 舞浜 → 新浦安 → 市川塩浜）：東京湾沿いの高架複線、観覧車と海の眺め。</li>
      <li><b>江ノ電</b>（稲村ヶ崎 → 七里ヶ浜 → 鎌倉高校前 → 腰越 → 江ノ島）：相模湾、富士山、江の島、鎌倉高校前の踏切、腰越〜江ノ島の併用軌道。</li>
      <li><b><a href="/ja/pingxi/">台湾鉄道 平渓線</a></b>（三貂嶺 → 十分 → 平渓 → 菁桐）：基隆河の渓谷をトンネルと鉄橋で抜け、十分老街の軒先をゆっくり走るローカル線。夜はランタンが空へ昇ります。</li>
      <li><b>阿里山森林鉄道 祝山線</b>（阿里山 → 対高岳 → 祝山）：軌間 762 mm の登山鉄道、最急 62‰。ご来光列車で雲海の日の出を。</li>
      <li><b>台北MRT 淡水信義線</b>（北投 → 関渡 → 紅樹林 → 淡水）：複線区間、関渡大橋や淡水河のマングローブ、観音山の眺め。</li>
      <li><b>桃園空港MRT</b>（長庚医院 → 林口 → 山鼻 → 坑口 → 空港第一ターミナル）：林口台地を最急 40‰ で下り、桃園平野のため池と空港の滑走路を眺めて地下駅へ。</li>
      <li><b>台湾 花東線</b>（花蓮 → 吉安 → 志学 → 平和 → 寿豊）：区間車で田園と中央山脈のあいだを走ります。チュートリアル付き。</li>
    </ul>
    <p>晴れ・夕暮れ・夜・雨を選べて、走行音や車内放送、実績バッジもあります。</p>
    <p class="about-links">ソースコードは <a href="https://github.com/stwater20/train" target="_blank" rel="noopener">GitHub</a> で公開しています。気に入っていただけたら、スターで応援していただけるとうれしいです。制作・運営は <a href="https://sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=about" target="_blank" rel="noopener">SecTools.tw</a>。<a href="https://sectools.tw/tools?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=about" target="_blank" rel="noopener">無料のオンラインセキュリティツール</a>もどうぞ。</p>
  </section>''',
  },
}

ROUTE_KEYS = ['hualien', 'thsr', 'pingxi', 'alishan', 'enoden', 'tamsui', 'airport', 'keiyo', 'keikyu', 'haneda', 'shinkansen', 'yamanote', 'chuo']
ROUTE_TEXT = {
  'zh': {
    'hualien': ('台鐵花東線模擬器｜花蓮到壽豐、豐田，試駕區間車與普悠瑪', '開 EMU800 區間車、普悠瑪或自強號 3000，從花蓮過吉安、木瓜溪橋，經志學與平和到壽豐，也能延駛豐田。免費 3D 火車遊戲，附模擬時刻、月台方向與單站停車練習。', '花東線'),
    'pingxi':  ('台鐵平溪線模擬器｜開 DR1000 從三貂嶺經十分到菁桐', '開 DR1000 型柴油客車，從三貂嶺沿基隆河谷上行，鑽過隧道與鐵橋，慢速穿越十分老街，再到平溪與菁桐。夜間可看天燈升空，免安裝、瀏覽器直接玩。', '平溪線'),
    'alishan': ('阿里山小火車模擬器｜祝山線日出列車與森林鐵路', '駕駛阿里山林業鐵路的日出列車，在遊戲的 3.6 公里縮短版祝山線練習爬坡與彎道煞車。從阿里山出發，加停對高岳，再到祝山看日出。', '阿里山小火車'),
    'tamsui':  ('台北捷運模擬器｜淡水信義線北投到淡水，練習手動停車', '用手動駕駛模式開台北捷運，從北投到淡水，沿途看關渡平原、紅色的關渡大橋、淡水河紅樹林與觀音山，雙線區間對向列車呼嘯而過。', '捷運淡水線'),
    'airport': ('桃園機場捷運模擬器｜普通車從 A8 長庚醫院到 A12 機場第一航廈', '開桃園機場捷運普通車從長庚醫院出發，經過林口、山鼻、坑口，沿著林口台地一路下坡，看桃園平原的埤塘與機場跑道，最後進隧道停進第一航廈地下站。', '機場捷運'),
    'haneda': ('京急空港線模擬器｜京急蒲田到羽田機場第 1・第 2 航廈', '開京急紅色電車從京急蒲田經糀谷、大鳥居、穴守稻荷與天空橋，依序停靠羽田機場第三航廈與第一、第二航廈。', '京急空港線'),
    'shinkansen': ('東海道新幹線模擬器｜駕駛 N700S 從東京到品川', '駕駛 16 輛編組 N700S 沿東京市區高架前往品川，挑戰分段限速與精準停車。', '東海道新幹線'),
    'keikyu':  ('京急本線模擬器｜品川到立會川，在鮫洲等快特通過', '開京急本線的紅色電車從品川出發，經過八ツ山橋、北品川的平交道與品川宿，在鮫洲等快特超車，到立會川換手。還能解鎖會唱歌的 2100 形。', '京急線'),
    'keiyo':   ('JR 京葉線模擬器｜新木場經舞濱到市川鹽濱', '開 JR 京葉線 E233 系從新木場出發，沿著東京灣的高架雙線，經過葛西臨海公園的摩天輪、舞濱與新浦安，到市川鹽濱換手。', 'JR 京葉線'),
    'enoden':  ('江之電模擬器｜稻村崎經鎌倉高校前到江之島', '在免費 3D 鐵道遊戲裡駕駛江之島電鐵（江ノ電）。從稻村崎沿相模灣開往江之島，停靠七里濱、鎌倉高校前與腰越，挑戰路面電車區間。也能切到乘客視角看海。', '江之電'),
  },
  'en': {
    'hualien': ('Hualien Line Train Simulator | Hualien to Shoufeng and Fengtian', 'Drive a local or Puyuma express from Hualien to Shoufeng, then extend your run to Fengtian. Try a window seat in this free 3D train game.', 'Hualien Line'),
    'pingxi':  ('Pingxi Line Train Simulator | Drive through Shifen Old Street', 'Drive a DR1000 diesel railcar from Sandiaoling up the Keelung River gorge, through tunnels, over steel bridges and down the middle of Shifen Old Street to Jingtong. Watch sky lanterns rise at night. Free in your browser.', 'Pingxi Line'),
    'alishan': ('Alishan Forest Railway Simulator | Sunrise train to Zhushan', 'Drive from Alishan to Zhushan for sunrise. This shortened 3.6 km course adds a practice stop at Duigaoyue on the climb through the forest.', 'Alishan Forest Railway'),
    'tamsui':  ('Taipei Metro Simulator | Drive the Tamsui Line from Beitou to Tamsui', 'Drive a Taipei Metro train in manual mode from Beitou to Tamsui, past the Guandu plain, the red Guandu Bridge, the mangroves of the Tamsui River and Guanyin Mountain.', 'Taipei Metro Tamsui Line'),
    'airport': ('Taoyuan Airport MRT Simulator | A8 to Airport Terminal 1', 'Drive a commuter train from Chang Gung Memorial Hospital (A8) down the Linkou plateau via Shanbi and Kengkou to Airport Terminal 1 (A12).', 'Airport MRT'),
    'haneda': ('Keikyu Airport Line Simulator | Keikyu Kamata to Haneda Airport', 'Drive a red Keikyu train from Keikyu Kamata to Haneda Airport via Otorii and Tenkubashi, stopping at Terminal 3 and then Terminals 1 & 2. Free 3D train game in your browser.', 'Keikyu Airport Line'),
    'shinkansen': ('Tokaido Shinkansen Simulator | Drive the N700S from Tokyo to Shinagawa', 'Drive a 16-car N700S Shinkansen from Tokyo Station through central Tokyo, keep to the speed limits and brake to a precise stop at Shinagawa. Free 3D train game in your browser.', 'Tokaido Shinkansen'),
    'keikyu':  ('Keikyu Main Line Simulator | Shinagawa to Tachiaigawa', 'Drive a red Keikyu train from Shinagawa over the Yatsuyama bridge and the Kita-shinagawa crossings, let an express overtake at Samezu, and unlock the singing 2100.', 'Keikyu Line'),
    'keiyo':   ('JR Keiyo Line Simulator | Shin-Kiba to Ichikawashiohama', 'Drive a JR Keiyo Line E233 on elevated double track along Tokyo Bay, past the Kasai Rinkai Park Ferris wheel, Maihama and Shin-Urayasu to Ichikawashiohama.', 'JR Keiyo Line'),
    'enoden':  ('Enoden Train Simulator | Inamuragasaki to Enoshima', 'Drive Japan’s Enoden from Inamuragasaki to Enoshima along Sagami Bay, past the famous Kamakura-Kokomae crossing and through the street-running section, with Mt Fuji ahead.', 'Enoden'),
  },
  'ja': {
    'hualien': ('台湾・花東線 運転シミュレーター｜花蓮から寿豊・豊田へ', '普悠瑪号や区間車で花蓮から寿豊へ。豊田まで一駅延長することもできます。吉安・志学・平和に停車しながら、速度制限・信号・停止位置ピタ止めを学べます。インストール不要の無料ブラウザゲーム。', '台湾・花東線'),
    'pingxi':  ('台湾・平渓線 運転シミュレーター｜十分老街を走るローカル線', 'DR1000形気動車で三貂嶺から基隆河の渓谷をさかのぼり、トンネルと鉄橋を越えて、軒先すれすれの十分老街を徐行。平渓を経て菁桐へ。夜はランタンが空に昇ります。インストール不要の無料ブラウザゲーム。', '台湾・平渓線'),
    'alishan': ('阿里山森林鉄道 運転シミュレーター｜祝山線ご来光列車', '阿里山から祝山まで日の出列車を運転。ゲーム用に3.6kmに短縮した区間で、対高岳に練習のため停車し、森林の急勾配を上ります。', '阿里山森林鉄道'),
    'tamsui':  ('台北MRT 淡水線 運転シミュレーター｜北投から淡水へ', '台北MRT淡水信義線を手動運転で北投から淡水へ。関渡平原、赤い関渡大橋、淡水河のマングローブ、観音山の眺め。インストール不要の無料ブラウザゲーム。', '台北MRT淡水線'),
    'airport': ('桃園空港MRT 運転シミュレーター｜長庚医院から空港第1ターミナルへ', '桃園空港MRTの普通車で長庚医院から林口・山鼻・坑口を経て、林口台地の下り勾配を走り、桃園平野のため池と空港の滑走路を眺めながら地下の第一ターミナル駅へ。', '桃園空港MRT'),
    'haneda': ('京急空港線 運転シミュレーター｜京急蒲田から羽田空港第1・第2ターミナルへ', '京急蒲田から糀谷、大鳥居、穴守稲荷、天空橋を経て羽田空港第3ターミナル、第1・第2ターミナルへ。', '京急空港線'),
    'shinkansen': ('東海道新幹線 運転シミュレーター｜東京から品川へ', '16両編成のN700Sを運転。都心を走る東海道新幹線の速度制限を守り、品川で定位置停止を目指そう。', '東海道新幹線'),
    'keikyu':  ('京急本線 運転シミュレーター｜品川から立会川へ、鮫洲で快特を待避', '京急本線の赤い電車で品川を出発し、八ツ山橋、北品川の踏切と品川宿を抜け、鮫洲で快特の通過待ち、立会川で乗務員交代。歌う電車2100形も解除できます。無料ブラウザゲーム。', '京急線'),
    'keiyo':   ('JR京葉線 運転シミュレーター｜新木場から舞浜を経て市川塩浜へ', 'JR京葉線のE233系で新木場から東京湾沿いの高架複線を走り、葛西臨海公園の観覧車、舞浜、新浦安を経て市川塩浜まで。インストール不要の無料ブラウザゲーム。', 'JR京葉線'),
    'enoden':  ('江ノ電運転シミュレーター｜稲村ヶ崎から江ノ島へ', '江ノ電を稲村ヶ崎から江ノ島まで運転。相模湾の海沿い、鎌倉高校前の踏切、腰越〜江ノ島の併用軌道、富士山と江の島の眺め。インストール不要の無料ブラウザゲーム。', '江ノ電'),
  },
}
NAV_LABEL = {'zh': '所有路線', 'en': 'All routes', 'ja': 'すべての路線'}
# 首頁靜態 <h1> 下面那行（JS 載入後會換成目前路線的資訊）
HOME_SUB = {
  'zh': '台鐵、台灣高鐵、捷運、江之電與新幹線等 13 條台日路線的 3D 駕駛遊戲',
  'en': '3D cab-view train driving in Japan and Taiwan: Shinkansen, Keikyu, Keiyo, Enoden, Taipei Metro, Airport MRT, Alishan, Hualien',
  'ja': '新幹線・京急・京葉線・江ノ電と台湾の路線を運転台視点で走る3D電車運転ゲーム',
}
# 路線頁的靜態 <h1>、副標（和 js/data.js 的 title、desc 一樣，JS 載入後不會跳動）
CAB_TITLE = {
  'hualien': ('花東線駕駛室', 'Hualien Line Cab', '花東線運転台'),
  'pingxi':  ('平溪線駕駛室', 'Pingxi Line Cab', '平渓線運転台'),
  'alishan': ('阿里山小火車', 'Alishan Forest Railway', '阿里山森林鉄道'),
  'enoden':  ('江之電駕駛室', 'Enoden Cab', '江ノ電運転台'),
  'tamsui':  ('台北捷運駕駛室', 'Taipei Metro Cab', '台北MRT運転台'),
  'airport': ('機場捷運駕駛室', 'Airport MRT Cab', '空港MRT運転台'),
  'keiyo':   ('京葉線駕駛室', 'Keiyō Line Cab', '京葉線運転台'),
  'haneda': ('羽田機場線駕駛室', 'Haneda Airport Cab', '京急空港線運転台'),
  'thsr': ('台灣高鐵駕駛室','THSR cab','台湾高鉄の運転台'),
  'shinkansen': ('新幹線駕駛室', 'Shinkansen Cab', '新幹線運転台'),
  'keikyu':  ('京急線駕駛室', 'Keikyū Line Cab', '京急線運転台'),
}
CAB_DESC = {
  'hualien': ('花東縱谷 · 17.2 km', 'East Rift Valley · 17.2 km', '花東縦谷 · 17.2 km'),
  'pingxi':  ('基隆河谷 · 12.9 km', 'Keelung River valley · 12.9 km', '基隆河の渓谷 · 12.9 km'),
  'alishan': ('762 mm 窄軌登山鐵道', '762 mm narrow-gauge mountain railway', '762 mm 軌間の登山鉄道'),
  'enoden':  ('沿海單線・路面併用軌道', 'coastal single track with street running', '海沿いの単線・併用軌道'),
  'tamsui':  ('雙線・第三軌供電', 'double track, third rail', '複線・第三軌条'),
  'airport': ('林口台地下坡・高架雙線・第三軌', 'down the Linkou plateau, elevated double track, third rail', '林口台地の下り勾配・高架複線・第三軌条'),
  'keiyo':   ('高架雙線・沿東京灣', 'elevated double track along Tokyo Bay', '高架複線・東京湾沿い'),
  'haneda': ('機場地下段', 'Airport tunnels', '空港地下区間'),
  'thsr': ('西部走廊','Western corridor','西部縦貫'),
  'shinkansen': ('市區高架', 'Urban viaduct', '都心の高架'),
  'keikyu':  ('高架與平交道', 'Viaducts and level crossings', '高架と踏切'),
}
STATIONS = {
  'hualien': [('花蓮','Hualien','花蓮'),('吉安',"Ji'an",'吉安'),('志學','Zhixue','志学'),('平和','Pinghe','平和'),('壽豐','Shoufeng','寿豊')],
  'pingxi':  [('三貂嶺','Sandiaoling','三貂嶺'),('大華','Dahua','大華'),('十分','Shifen','十分'),('望古','Wanggu','望古'),('嶺腳','Lingjiao','嶺脚'),('平溪','Pingxi','平渓'),('菁桐','Jingtong','菁桐')],
  'alishan': [('阿里山','Alishan','阿里山'),('對高岳','Duigaoyue','対高岳'),('祝山','Zhushan','祝山')],
  'enoden':  [('稻村崎','Inamuragasaki','稲村ヶ崎'),('七里濱','Shichirigahama','七里ヶ浜'),('鎌倉高校前','Kamakura-Kōkōmae','鎌倉高校前'),('腰越','Koshigoe','腰越'),('江之島','Enoshima','江ノ島')],
  'tamsui':  [('北投','Beitou','北投'),('復興崗','Fuxinggang','復興崗'),('忠義','Zhongyi','忠義'),('關渡','Guandu','関渡'),('竹圍','Zhuwei','竹囲'),('紅樹林','Hongshulin','紅樹林'),('淡水','Tamsui','淡水')],
  'airport': [('長庚醫院','Chang Gung Memorial Hospital','長庚医院'),('林口','Linkou','林口'),('山鼻','Shanbi','山鼻'),('坑口','Kengkou','坑口'),('機場第一航廈','Airport Terminal 1','空港第一ターミナル')],
  'keiyo':   [('新木場','Shin-Kiba','新木場'),('葛西臨海公園','Kasai-Rinkai-Kōen','葛西臨海公園'),('舞濱','Maihama','舞浜'),('新浦安','Shin-Urayasu','新浦安'),('市川鹽濱','Ichikawashiohama','市川塩浜')],
  'haneda': [('京急蒲田', 'Keikyū Kamata', '京急蒲田'), ('糀谷', 'Kōjiya', '糀谷'), ('大鳥居', 'Ōtorii', '大鳥居'), ('穴守稻荷', 'Anamori-inari', '穴守稲荷'), ('天空橋', 'Tenkūbashi', '天空橋'), ('羽田機場第3航廈', 'Haneda Terminal 3', '羽田空港第3ターミナル'), ('羽田機場第1・第2航廈', 'Haneda Terminals 1 & 2', '羽田空港第1・第2ターミナル')],
  'shinkansen': [('東京', 'Tokyo', '東京'), ('品川', 'Shinagawa', '品川')],
  'keikyu':  [('品川','Shinagawa','品川'),('北品川','Kita-shinagawa','北品川'),('新馬場','Shimbamba','新馬場'),('青物橫丁','Aomono-yokochō','青物横丁'),('鮫洲','Samezu','鮫洲'),('立會川','Tachiaigawa','立会川')],
}
STATIONS['thsr']=thsr.track(ROOT)
ROUTE_TEXT['zh']['thsr']=('台灣高鐵模擬器｜700T、N700ST 駕駛與進站挑戰','用手機或電腦免費玩 3D 高鐵駕駛遊戲。選 700T 或 N700ST 試駕版，從南港開到左營，全線停靠 12 站。也能任選 9 站挑戰從時速 300 公里減速進站，拖曳速度圖回看煞車時機。','台灣高鐵')
ROUTE_TEXT['en']['thsr']=('Taiwan High Speed Rail Simulator | 700T & N700ST','Drive a 700T or preview the N700ST on a free 3D trip from Nangang to Zuoying. Try 9 stops at 300 km/h and review your braking on a speed chart.','Taiwan High Speed Rail')
ROUTE_TEXT['ja']['thsr']=('台湾高鉄 運転シミュレーター｜700T・N700STで停車チャレンジ','台湾高速鉄道の700T型とN700ST型の試乗版を選べる無料の3D運転ゲーム。南港から左営まで全12駅に停車するコースに加え、9駅で時速300kmからの停車に挑戦。速度グラフでブレーキのタイミングを振り返れます。','台湾高鉄')
for key in japan.CAB_MARKS:
    STATIONS[key]=[japan.STATIONS[n]['names'] for n in japan.cab_stops(key)]
CAB_TITLE.update(yamanote=('山手線駕駛室','Yamanote Line Cab','山手線運転台'),chuo=('中央線快速駕駛室','Chuo Rapid Cab','中央線快速運転台'))
CAB_DESC.update(yamanote=('內環・上野方向','Inner loop via Ueno','内回り・上野方面'),chuo=('御茶之水・四谷停車','Via Ochanomizu and Yotsuya','御茶ノ水・四ツ谷停車'))
ROUTE_TEXT['zh'].update(
    yamanote=('JR 山手線模擬器｜東京經上野到日暮里，駕駛 E235 系內環列車','駕駛 11 輛 E235 系內環列車，在秋葉原穿過總武線高架，沿上野公園開往日暮里。可切換乘客視角與觀光自動駕駛。','山手線'),
    chuo=('JR 中央線快速模擬器｜駕駛 E233 系從東京到新宿','從東京開出 12 輛 E233 系快速列車，挑戰神田彎道、御茶之水和四谷停車，沿外濠前進新宿。','中央線快速'))
ROUTE_TEXT['en'].update(
    yamanote=('Yamanote Line train simulator | Tokyo to Nippori','Drive an 11-car E235 on the inner loop via Akihabara and Ueno. Switch to the passenger seat or ride the guided tour to Nippori.','Yamanote Line'),
    chuo=('Chuo Rapid train simulator | Tokyo to Shinjuku','Drive a 12-car E233 out of Tokyo. Take the bend at Kanda, stop at Ochanomizu and Yotsuya, then approach Shinjuku.','Chuo Rapid'))
ROUTE_TEXT['ja'].update(
    yamanote=('山手線内回り 運転シミュレーター｜東京から日暮里','11両のE235系で東京から秋葉原・上野を経て日暮里へ。乗客視点や自動運転の沿線ガイドも楽しめます。','山手線'),
    chuo=('中央線快速 運転シミュレーター｜東京から新宿','12両のE233系で東京から神田のカーブを抜け、御茶ノ水と四ツ谷に停車。外濠沿いを走り新宿へ向かいます。','中央線快速'))
LI = {'zh': 0, 'en': 1, 'ja': 2}
ABOUT_LABEL = {
  'zh': {'stations': '沿途車站', 'howto': '怎麼玩', 'shot': '{}駕駛模擬的遊戲畫面'},
  'en': {'stations': 'Stations', 'howto': 'How to play', 'shot': '{} train simulator screenshot'},
  'ja': {'stations': '停車駅', 'howto': '遊び方', 'shot': '{} 運転シミュレーターのゲーム画面'},
}
HOWTO = {
  'zh': ['把主控制器推向動力檔（W／↑）加速、拉向煞車檔（S／↓）減速，守住限速與號誌。',
         '進站前提早煞車，把車頭停在月台的停車位置標上：誤差越小分數越高，也要趕上時刻表。',
         '新手模式有教學與煞車提示，專業模式使用較緊湊的模擬時刻表。選電影模式可以讓列車自動行駛，沿途欣賞風景。'],
  'en': ['Push the master controller into power (W / ↑) to accelerate and pull it into brake (S / ↓) to slow down, keeping to the speed limits and signals.',
         'Brake early and stop the front of the train on the platform stop mark: the smaller the error, the higher the score — and keep to the timetable.',
         'Beginner mode has a tutorial and braking cues, Pro uses a tighter simulated timetable, and Cinema lets you watch the scenery while the train drives itself.'],
  'ja': ['マスコンを力行（W／↑）に入れて加速、ブレーキ（S／↓）で減速し、制限速度と信号を守ります。',
         '早めにブレーキをかけ、ホームの停止位置目標に先頭を合わせて停車。誤差が小さいほど高得点、時刻表も守りましょう。',
         '初心者モードはチュートリアルとブレーキの目安付き、上級モードは余裕の少ない模擬ダイヤです。シネマでは自動運転で沿線の風景を楽しめます。'],
}

# 英日文頁面原始 HTML 裡的介面文字（JS 載入後 main.js 的 STATIC_TEXT 也會再套一次）。
# 先翻好，搜尋引擎和社群預覽在執行 JS 前讀到的就是正確語言，不會中英日混雜。
UI_TEXT = [
  ('<p class="ld-title">列車駕駛模擬器</p>', '<p class="ld-title">Train Driving Simulator</p>', '<p class="ld-title">電車運転シミュレーター</p>'),
  ('正在鋪設軌道…', 'Laying the track…', '線路を敷いています…'),
  ('載入不順，可能是網路不穩或檔案沒有下載完整。', 'Some files did not load. Your connection may be unstable.', '一部のファイルを読み込めませんでした。通信状況をご確認ください。'),
  ('location.reload()">重新整理</button>', 'location.reload()">Reload</button>', 'location.reload()">再読み込み</button>'),
  ('aria-label="切換駕駛版面"', 'aria-label="Switch driving layout"', 'aria-label="運転画面を切り替え"'),
  ('aria-label="乘客視角"', 'aria-label="Passenger view"', 'aria-label="乗客視点"'),
  ('aria-label="拍照與貼圖" title="拍照與貼圖（K）"', 'aria-label="Photo and stickers" title="Photo and stickers (K)"', 'aria-label="写真とスタンプ" title="写真とスタンプ（K）"'),
  ('aria-label="全螢幕"', 'aria-label="Full screen"', 'aria-label="全画面"'),
  ('id="bPause2" type="button" aria-label="暫停"', 'id="bPause2" type="button" aria-label="Pause"', 'id="bPause2" type="button" aria-label="一時停止"'),
  ('aria-label="操作說明"', 'aria-label="How to drive"', 'aria-label="操作説明"'),
  ('<span class="lab">時刻</span>', '<span class="lab">Time</span>', '<span class="lab">時刻</span>'),
  ('<span class="lab">得分</span>', '<span class="lab">Score</span>', '<span class="lab">得点</span>'),
  ('aria-label="駕駛室前方視野"', 'aria-label="View from the cab"', 'aria-label="運転台からの前方視界"'),
  ('<small id="hDistLab">停車位置</small>', '<small id="hDistLab">To stop</small>', '<small id="hDistLab">停止位置</small>'),
  ('<small id="hNextLab">下一站</small>', '<small id="hNextLab">Next stop</small>', '<small id="hNextLab">次の駅</small>'),
  ('<small id="hEtaLab">預定到達</small>', '<small id="hEtaLab">Arrival</small>', '<small id="hEtaLab">到着予定</small>'),
  ('aria-label="路線進度"', 'aria-label="Route progress"', 'aria-label="路線の進捗"'),
  ('aria-label="速度表"', 'aria-label="Speedometer"', 'aria-label="速度計"'),
  ('<span class="lab">加減速度 m/s²</span>', '<span class="lab">Acceleration m/s²</span>', '<span class="lab">加減速度 m/s²</span>'),
  ('<span class="lab" id="roNextLab">下一站</span><span class="name" id="roNext">吉安</span>', '<span class="lab" id="roNextLab">Next stop</span><span class="name" id="roNext">Ji\'an</span>', '<span class="lab" id="roNextLab">次の駅</span><span class="name" id="roNext">吉安</span>'),
  ('<span class="lab">距停車位置</span>', '<span class="lab">Distance to stop</span>', '<span class="lab">停止位置まで</span>'),
  ('id="roDistSub">停車位置標</span>', 'id="roDistSub">stop mark</span>', 'id="roDistSub">停止位置目標</span>'),
  ('<span class="lab">目前限速</span>', '<span class="lab">Speed limit</span>', '<span class="lab">制限速度</span>'),
  ('<span class="lab">號誌</span>', '<span class="lab">Signal</span>', '<span class="lab">信号</span>'),
  ('<span class="lab">前方</span>', '<span class="lab">Ahead</span>', '<span class="lab">前方</span>'),
  ('<span class="lab">預定到達</span>', '<span class="lab">Scheduled arrival</span>', '<span class="lab">到着予定</span>'),
  ('<span class="lab">停車誤差 <span id="roErr" class="errval">接近時顯示</span>', '<span class="lab">Stop error <span id="roErr" class="errval">shown on approach</span>', '<span class="lab">停止誤差 <span id="roErr" class="errval">接近時に表示</span>'),
  ('id="pDoor">車門 關</span>', 'id="pDoor">Doors closed</span>', 'id="pDoor">ドア 閉</span>'),
  ('id="pAtp">ATP 正常</span>', 'id="pAtp">ATP OK</span>', 'id="pAtp">ATP 正常</span>'),
  ('id="pNotch">主控制器 B8</span>', 'id="pNotch">Controller B8</span>', 'id="pNotch">マスコン B8</span>'),
  ('id="pGrade">坡度 0‰</span>', 'id="pGrade">Grade 0‰</span>', 'id="pGrade">勾配 0‰</span>'),
  ('id="pSlip" hidden>空轉</span>', 'id="pSlip" hidden>Wheel slip</span>', 'id="pSlip" hidden>空転</span>'),
  ('aria-label="主控制器"', 'aria-label="Master controller"', 'aria-label="マスコン"'),
  ('>▲ 動力<kbd>', '>▲ Power<kbd>', '>▲ 力行<kbd>'),
  ('>▼ 煞車<kbd>', '>▼ Brake<kbd>', '>▼ ブレーキ<kbd>'),
  ('>開門<kbd>空白鍵</kbd>', '>Doors<kbd>Space</kbd>', '>ドア開<kbd>Space</kbd>'),
  ('>緊急煞車<kbd>E</kbd>', '>Emergency<kbd>E</kbd>', '>非常ブレーキ<kbd>E</kbd>'),
  ('>鳴笛<kbd>H</kbd>', '>Horn<kbd>H</kbd>', '>警笛<kbd>H</kbd>'),
  ('>暫停<kbd>P</kbd>', '>Pause<kbd>P</kbd>', '>一時停止<kbd>P</kbd>'),
  ('>回 N 檔<kbd>N</kbd>', '>Neutral<kbd>N</kbd>', '>N に戻す<kbd>N</kbd>'),
  ('>指差喚呼<kbd>C</kbd>', '>Point & call<kbd>C</kbd>', '>指差喚呼<kbd>C</kbd>'),
]
KEYS_RE = re.compile(r'<p class="keys">.*?</p>', re.S)
FOOT_RE = re.compile(r'<p class="foot">由 .*?</p>', re.S)
KEYS = {
  'en': '<p class="keys">Keys: <kbd>W</kbd>/<kbd>↑</kbd> power　<kbd>S</kbd>/<kbd>↓</kbd> brake　<kbd>N</kbd> neutral　<kbd>E</kbd> emergency　<kbd>Space</kbd> doors　<kbd>H</kbd> horn　<kbd>C</kbd> point &amp; call　<kbd>K</kbd> photo　<kbd>I</kbd> layout　<kbd>P</kbd> pause　<kbd>?</kbd> help</p>',
  'ja': '<p class="keys">キー：<kbd>W</kbd>/<kbd>↑</kbd> 力行　<kbd>S</kbd>/<kbd>↓</kbd> ブレーキ　<kbd>N</kbd> 中立　<kbd>E</kbd> 非常　<kbd>Space</kbd> ドア　<kbd>H</kbd> 警笛　<kbd>C</kbd> 指差喚呼　<kbd>K</kbd> 撮影　<kbd>I</kbd> 画面切替　<kbd>P</kbd> 一時停止　<kbd>?</kbd> 説明</p>',
}
FOOT = {
  'en': '<p class="foot">Made and maintained by <a href="https://sectools.tw/tools?utm_source=train-game&amp;utm_medium=referral" target="_blank" rel="noopener">SecTools.tw</a> · source on <a href="https://github.com/stwater20/train" target="_blank" rel="noopener">GitHub</a> · distances and gradients are stylised</p>',
  'ja': '<p class="foot">制作・運営：<a href="https://sectools.tw/tools?utm_source=train-game&amp;utm_medium=referral" target="_blank" rel="noopener">SecTools.tw</a> · ソースは <a href="https://github.com/stwater20/train" target="_blank" rel="noopener">GitHub</a> · 距離と勾配はゲーム用に簡略化しています</p>',
}

def localize_ui(s, lang):
    if lang == 'zh':
        return s
    i = LI[lang]
    for row in UI_TEXT:
        assert row[0] in s, row[0]
        s = s.replace(row[0], row[i])
    s = KEYS_RE.sub(lambda m: KEYS[lang], s, count=1)
    return FOOT_RE.sub(lambda m: FOOT[lang], s, count=1)

# 三語首頁與 FAQPage 共用相同問答。
FAQ = {
  'zh': [
    ('手機可以直接開火車嗎？', '可以。選好路線後點「開始駕駛」，用「動力」加速、「煞車」減速。想先練習進站，可以從「單站練習」選一座車站。'),
    ('台灣和日本有哪些路線可以開？', '台灣有花東線、平溪線、台灣高鐵、阿里山小火車、台北捷運淡水線和桃園機場捷運。日本有江之電、京急本線與空港線、JR 京葉線、山手線、中央線和東海道新幹線。'),
    ('零號列車的 100 倍怎麼解鎖？', '選「零號列車」跑完一趟 50 倍模式，就能用同一個瀏覽器在其他路線開啟 100 倍。這個模式只計專屬成就。'),
    ('遊戲時間跟真實列車班次一樣嗎？', '遊戲用模擬時刻表。要查今天的台鐵車次、誤點和高鐵預估位置，請開啟「台灣列車即時動態」。'),
  ],
  'en': [
    ('Is it free?', 'Yes. The game is free and runs in your browser, with nothing to install or sign up for.'),
    ('Does it work on a phone?', 'Yes. It works on phones and tablets with touch controls; on a computer you can use the keyboard (W/S or the arrow keys).'),
    ('How realistic is it?', 'Each train uses published acceleration and braking figures where available, with real station names and stop patterns. Distances and gradients are shortened and stylised so a run takes a few minutes.'),
    ('Which lines can I drive?', 'Try the Hualien Line, Pingxi Line, Taiwan High Speed Rail, Alishan Forest Railway, Taipei Metro or Taoyuan Airport MRT in Taiwan. In Japan, choose the Enoden, Keikyu Main or Airport line, JR Keiyo, Yamanote or Chuo line, or the Tokaido Shinkansen.'),
    ('How do I unlock ×100?', 'Finish a full Train Zero run at ×50. The pass works across routes in this browser. Train Zero earns separate badges.'),
  ],
  'ja': [
    ('無料で遊べますか？', 'はい。ブラウザで遊べる無料ゲームで、インストールや登録は不要です。'),
    ('スマホでも遊べますか？', 'はい。スマホやタブレットではタッチ操作、パソコンではキーボード（W/S または矢印キー）で運転できます。'),
    ('どのくらいリアルですか？', '車両ごとに公表されている加速度・減速度を参考にし、駅名や停車駅は実際の路線に合わせています。駅間距離や勾配は数分で遊べるように短縮・簡略化しています。'),
    ('どの路線を運転できますか？', '日本では東海道新幹線、京急本線と空港線、JR京葉線、山手線、中央線、江ノ電。台湾では花東線、平渓線、台湾高鉄、阿里山森林鉄道、台北MRT淡水線、桃園空港MRTを運転できます。'),
    ('零号列車の100倍モードを解放するには？', '50倍モードで一度完走すると、同じブラウザですべての路線の100倍モードを選べます。零号列車には専用の実績があります。'),
  ],
}
FAQ_LABEL = {'zh': '常見問題', 'en': 'FAQ', 'ja': 'よくある質問'}

def faq_html(lang):
    if not FAQ[lang]:
        return ''
    items = ''.join(f'<dt>{q}</dt><dd>{a}</dd>' for q, a in FAQ[lang])
    return f'<h3>{FAQ_LABEL[lang]}</h3>\n    <dl class="faq">{items}</dl>'

def page_path(lang, route=None):
    return ('/' if lang == 'zh' else f'/{lang}/') + (f'{route}/' if route else '')

def nav_html(lang, route=None):
    items = ''.join(f'<li><a href="{page_path(lang, r)}">{escape(ROUTE_TEXT[lang][r][2])}</a></li>' for r in ROUTE_KEYS)
    items+=''.join(f'<li><a href="{page_path(lang)}{slug}/">{rail_guides.label(slug,lang)}</a></li>' for slug in rail_guides.TITLES)
    items+=f'<li><a href="{page_path(lang)}taiwan/">{taiwan_trips.TITLE[["zh","en","ja"].index(lang)]}</a></li>'
    items+=f'<li><a href="{page_path(lang)}updates/">{release_page.TITLE[["zh","en","ja"].index(lang)]}</a></li>'
    items+=f'<li><a href="{page_path(lang)}updates/scenery/">{scenery_update.TITLE[["zh","en","ja"].index(lang)]}</a></li>'
    items+=f'<li><a href="{page_path(lang)}greetings/">{greetings.label(lang)}</a></li>'
    jp_title={'zh':'日本鐵道路網','en':'Japan rail map','ja':'日本の鉄道路線図'}[lang]
    items+=f'<li><a href="{page_path(lang)}japan/">{jp_title}</a></li>'
    extra = {'zh': ('火車即時動態', '夜班調度室', '特別致謝'), 'en': ('Live Taiwan train map', 'Night dispatch', 'Thanks'), 'ja': ('台湾の列車リアルタイム地図', '夜間指令室', 'スペシャルサンクス')}[lang]
    more={'zh':['臺鐵誤點排行榜','搭車路線','營運狀態','列車圖鑑','鐵道歷史館'],
          'en':['TRA delay rankings','Train routes','Service status','Train guide','Railway history'],
          'ja':['台鉄の遅延ランキング','経路と運賃','運行状況','車両図鑑','鉄道歴史館']}[lang]
    items+=''.join(f'<li><a href="{page_path(lang)}{slug}/">{label}</a></li>'
        for slug,label in zip(['live','dispatch','thanks','delays','live/route','status','trains','museum'],[*extra,*more]))
    directories = [('games',*arcade.NAME), ('about','遊戲實景介紹','Game preview','ゲーム紹介'),
                   ('announcements','列車廣播教學','Train announcements','車内放送の聞き取り'),
                   ('zero','零號列車','Train Zero','零号列車'),
                   ('bento','鐵路便當','Railway bento','駅弁図鑑'),
                   ('lofi','鐵道放映室','Railway Lo-fi','鉄道シアター'),
                   ('track','森町鐵道','Forest Rails','森町鉄道'),
                   ('trains/japan','日本列車圖鑑','Japanese train guide','日本の車両図鑑'),
                   ('museum/japan','日本鐵道歷史館','Japan railway history','日本鉄道歴史館'),
                   ('live/tra','台鐵即時動態','TRA train tracker','台鉄の運行情報'),
                   ('live/thsr','高鐵即時動態','THSR train tracker','台湾高鉄の運行情報')]
    items+=''.join(f'<li><a href="{page_path(lang)}{slug}/">{labels[LI[lang]]}</a></li>' for slug,*labels in directories)
    if not route:
        items+=f'<li><a href="{page_path(lang)}n-gauge/">{n_gauge.NAMES[lang]}</a></li>'
    langs = ''.join(f'<li><a href="{page_path(l, route)}" hreflang="{HTML_LANG[l]}" lang="{HTML_LANG[l]}">{n}</a></li>' for l, n in (('zh','中文'),('en','English'),('ja','日本語')))
    return f'<nav class="seolinks" aria-label="{NAV_LABEL[lang]}"><ul>{items}</ul><ul>{langs}</ul></nav>'

SUPPORT_LABELS = {"zh": "小額贊助", "en": "Donate", "ja": "少額で応援"}

def trip_stops(trip):
    # The game shows the local station name in both Japanese and Chinese.
    return [(station[0], station[1], station[0]) for station in trip['stations']]

def seo_block(lang, route=None, trip=None):
    t = dict(TEXT[lang])
    if route:
        t['title'], t['desc'], short = trip_pages.metadata(trip, lang) if trip else ROUTE_TEXT[lang][route]
        t['name'] = short if trip else t['title'].split('｜')[0].split(' | ')[0]
    t['title'] += ' | SecTools.tw'
    url = SITE + page_path(lang, route)
    og_file = f'og/{lang}-{route or "home"}.jpg'
    has_shot = os.path.isfile(os.path.join(ROOT, og_file))
    if trip:
        og, width, height = f"{SITE}/art/taiwan/{trip['id']}.webp", 1100, 660
        has_shot = True
    elif has_shot:
        og, width, height = SITE + '/' + og_file, 1200, 630
    elif route == 'thsr':
        og, width, height = SITE + '/art/thsr.webp', 1672, 941
    else:
        og, width, height = OG_IMAGE, 1200, 628
    alts = '\n'.join(f'<link rel="alternate" hreflang="{HTML_LANG[l]}" href="{SITE+page_path(l, route)}">' for l in PATHS)
    org = {'@type': 'Organization', '@id': 'https://sectools.tw/#org', 'name': 'SecTools.tw', 'url': 'https://sectools.tw/', 'logo': SITE + '/icons/icon-512.png'}
    site = {'@type': 'WebSite', '@id': SITE + '/#website', 'url': SITE + '/', 'name': '台灣鐵道',
            'alternateName': [TEXT['zh']['name'], TEXT['en']['name'], TEXT['ja']['name'], 'train.sectools.tw'], 'inLanguage': list(HTML_LANG.values()), 'publisher': {'@id': org['@id']}}
    game = {
        '@type': 'VideoGame', '@id': url + '#game', 'name': t['name'], 'url': url,
        'description': t['desc'], 'inLanguage': HTML_LANG[lang], 'image': og,
        'genre': ['Simulation', 'Train simulator'], 'gamePlatform': ['Web browser', 'PC', 'Mobile'], 'applicationCategory': 'GameApplication', 'operatingSystem': 'Any',
        'playMode': 'SinglePlayer', 'isAccessibleForFree': True, 'datePublished': DATE_PUBLISHED,
        'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'},
        'author': [{'@type':'Person','name':'陳勝舢','alternateName':'Sheng-Shan Chen'},
                   {'@type':'Person','name':'蔡宗霖'}],
        'publisher': {'@id': org['@id']}, 'isPartOf': {'@id': site['@id']},
        'sameAs': [GITHUB],
    }
    if has_shot:
        game['screenshot'] = og
    game['dateModified'] = SIM_UPDATED
    graph = [org, site, game]
    if not route and FAQ[lang]:
        graph.append({'@type': 'FAQPage', '@id': url + '#faq', 'inLanguage': HTML_LANG[lang], 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in FAQ[lang]]})
    if route:
        # Game stops in the default scenario. Keep this separate from passenger schedules.
        stops = trip_stops(trip) if trip else STATIONS[route]
        graph.append({'@type':'ItemList', '@id':url+'#game-stops',
            'name':ABOUT_LABEL[lang]['stations'], 'numberOfItems':len(stops),
            'itemListElement':[{'@type':'ListItem','position':n,'name':st[LI[lang]]}
                               for n,st in enumerate(stops,1)]})
        graph.append({'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': TEXT[lang]['name'], 'item': SITE + page_path(lang)},
            {'@type': 'ListItem', 'position': 2, 'name': short, 'item': url}]})
    ld = {'@context': 'https://schema.org', '@graph': graph}
    locale_alts = '\n'.join(f'<meta property="og:locale:alternate" content="{OG_LOCALE[l]}">' for l in PATHS if l != lang)
    title, desc = escape(t['title']), escape(t['desc'])
    structured = json.dumps(ld, ensure_ascii=False).replace('<', r'\u003c')
    return f'''<!--SEO-->
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">
{alts}
<link rel="alternate" hreflang="x-default" href="{SITE+page_path('zh', route)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="台灣鐵道">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og}">
<meta property="og:image:width" content="{width}">
<meta property="og:image:height" content="{height}">
<meta property="og:image:alt" content="{title}">
<meta property="og:locale" content="{OG_LOCALE[lang]}">
{locale_alts}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{og}">
<script type="application/ld+json">{structured}</script>
<!--/SEO-->'''

def links_p(lang):
    m = re.search(r'<p class="about-links">.*?</p>', TEXT[lang]['about'], re.S)
    return m.group(0) if m else ''

# These notes accompany the static station lists as well as the interactive lobby.
SCENERY_NOTES = {
  'yamanote': (
    ('東京出發，怎麼認得出山手線內環？','先看 E235 系的綠色車頭。過神田後往秋葉原，左邊的招牌越來越密，前方是總武線高架。想比較同一段路，換開<a href="/chuo/">中央線快速</a>，看看哪裡開始轉向御茶之水。'),
    ('How do I recognise the inner loop?','After Kanda, watch for Akihabara signs on the left and the Sobu viaduct ahead. Try the <a href="/en/chuo/">Chuo Rapid</a> from Tokyo and spot where the two routes diverge.'),
    ('神田を過ぎたら何が見える？','山手線内回りは秋葉原へ。左に電気街、正面に総武線の高架が見えます。東京発の<a href="/ja/chuo/">中央線快速</a>と進路を比べてみましょう。')),
  'chuo': (
    ('神田過後，哪一邊看得到河？','從神田左轉往御茶之水，右邊看神田川。再往四谷，從右窗找市谷的外濠釣魚池。想練過彎後停車，展開御茶之水的站名試一次。'),
    ('Which side faces the Kanda River?','Take the left curve after Kanda and look right for the river at Ochanomizu. On the way to Yotsuya, look for the Ichigaya fishing ponds on the same side.'),
    ('神田川はどちら側？','神田を出て左にカーブすると、御茶ノ水の右手に神田川が見えます。四ツ谷へ向かう途中、同じ側に市ヶ谷の釣り堀を探してみましょう。')),
  'keikyu': (
    ('普通車為什麼在鮫洲多停一會？','遊戲安排普通車停在鮫洲，讓快特先走。這一站可以換乘客視角看另一班車通過。前一段離開新馬場時，從左窗找目黑川上的紅橋。'),
    ('Why the longer stop at Samezu?','Your local waits for a faster train to pass at Samezu. Watch it go by from a passenger seat. Earlier, look left after Shimbamba for the red bridge over the Meguro River.'),
    ('鮫洲で少し長く停まるのはなぜ？','ゲームでは鮫洲で快特を待避します。乗客視点なら通過する列車を眺められます。新馬場を出た後、左側の目黒川に架かる赤い橋にもご注目ください。')),
  'keiyo': (
    ('去舞濱，在哪一邊看摩天輪？','新木場開出後坐右邊。越過荒川，找葛西臨海公園的摩天輪。等車頭過了舊江戶川，再看右側的舞濱度假區。'),
    ('Where can I see the Ferris wheel?','Sit on the right after Shin-Kiba. Watch for the wheel at Kasai Rinkai Park after the Arakawa crossing, then the resort near Maihama beyond the Old Edo River.'),
    ('舞浜までに観覧車は見える？','新木場から右側に座り、荒川の先で葛西臨海公園の観覧車を探しましょう。旧江戸川を渡ると舞浜のリゾートが見えます。')),
  'shinkansen': (
    ('東京到品川，中間還停哪裡？','遊戲裡的新幹線從東京直達品川。途中經過有樂町與濱松町，別把沿途的在來線月台當成停車點。從右側看見高輪 Gateway 的玻璃站房，就快到品川了。'),
    ('Does the game stop at Yūrakuchō?','No. The Shinkansen passes the local platforms at Yūrakuchō and Hamamatsuchō. Look right for the glass station at Takanawa Gateway before your stop at Shinagawa.'),
    ('東京から品川までの停車駅は？','この区間の新幹線は有楽町や浜松町の在来線ホームを通過します。右手に高輪ゲートウェイ駅のガラス張りの駅舎が見えたら、まもなく品川です。')),
  'alishan': (
    ('祝山線在哪裡看森林？','離開阿里山站先看右窗的檜木林，再換左邊找沼平。遊戲裡的日出列車經過沼平，停靠對高岳後再往祝山，試著從駕駛席看窄軌怎麼繞過山腰。'),
    ('Which window faces the cypress forest?','Look right leaving Alishan, then left for Zhaoping. The game passes Zhaoping and stops at Duigaoyue before the climb to Zhushan.'),
    ('祝山線のヒノキ林はどちら側？','阿里山を出て右にヒノキ林、左に沼平が見えます。ゲームでは沼平を通過し、対高岳に停車してから祝山へ登ります。')),
  'tamsui': (
    ('往淡水，哪裡能看到關渡大橋？','離開北投先看右邊的大屯山群。接近關渡河岸改看左窗，找紅色拱橋，再看河對面的觀音山。想換一段體驗，從<a href="/metro/r/">淡水信義線導覽</a>挑選車站。'),
    ('Where is the red bridge?','Leaving Beitou, look right for Mt Datun. Switch to the left for Guandu Bridge and Mt Guanyin across the river. Choose another section in the <a href="/en/metro/r/">Red Line guide</a>.'),
    ('関渡大橋はどちら側？','北投を出たら右に大屯山、関渡付近は左に赤いアーチ橋と対岸の観音山が見えます。別の区間は<a href="/ja/metro/r/">淡水信義線ガイド</a>から選べます。')),
  'airport': (
    ('林口和山鼻之間，為什麼收動力還會加速？','列車正從台地下坡。試著在遊戲裡鬆開動力，看速度表怎麼變化，再練習停靠山鼻。實際搭機前可以先看<a href="/metro/a/">桃園機場捷運各站與轉乘</a>。'),
    ('Why does the train speed up while coasting?','The line descends from the Linkou plateau. Watch your speed with power off, then practise the stop at Shanbi. See the <a href="/en/metro/a/">Airport MRT guide</a> for connections.'),
    ('林口を出て惰行中に加速するのはなぜ？','山鼻に向かって台地を下る区間です。ゲームで力行をやめて速度計の変化を見てみましょう。乗り換えは<a href="/ja/metro/a/">桃園空港MRTガイド</a>へ。')),
}


def route_note(lang, route):
    """A short driving tip with links, also used in the interactive lobby."""
    i = LI[lang]
    if not route:
        title = ('第一次開火車，哪條路線適合我？','Which line should I drive first?','最初に運転するなら？')[i]
        body = (
            '想練定點停車，可以先試<a href="/tamsui/">捷運淡水線</a>的單站練習。想看海，選<a href="/enoden/">江之電</a>的乘客視角，坐左邊看相模灣。喜歡長編組，可以挑戰把 16 輛的<a href="/shinkansen/">東海道新幹線</a>停準在品川站。',
            'Practise a single stop on the <a href="/en/tamsui/">Tamsui Line</a>. For a sea view, ride the <a href="/en/enoden/">Enoden</a> and look out the left window. For a challenge, bring a 16-car <a href="/en/shinkansen/">Tokaido Shinkansen</a> to a precise stop at Shinagawa.',
            '停車の練習には<a href="/ja/tamsui/">淡水線</a>の一駅練習がおすすめです。海を見たいときは<a href="/ja/enoden/">江ノ電</a>の乗客視点で左の窓へ。慣れたら、16両の<a href="/ja/shinkansen/">東海道新幹線</a>で品川駅の定位置停車に挑戦してみてください。'
        )[i]
    elif route == 'hualien':
        title = ('花蓮到壽豐，怎麼抓進站煞車點？','Where should I start braking on the Hualien Line?','花蓮から寿豊へ、ブレーキの目安は？')[i]
        body = (
            '從花蓮開往吉安，先看左側白底藍字的「5 吉安」。它表示離月台起點還有 500 公尺，之後每 100 公尺倒數一面。進站後改看儀表的剩餘距離，把車頭停在這班車的停車位置標。想重練這一段，可以選「單站練習」的吉安站。',
            'Leaving Hualien, look for a blue 5 above 吉安 on the left. The platform begins 500 metres ahead. The numbers count down every 100 metres. Once alongside the platform, watch the remaining distance on the cab display to stop at the marker for your train length.',
            '花蓮を出ると左側に青字の「5 吉安」が見えます。ホームの手前500 mを示す標識で、以降は100 mごとに数字が減ります。ホームに入ったら運転台の残り距離を確認し、編成両数に合った停止位置に合わせてください。'
        )[i]
        body += (
            ' 吉安與志學之間，從電影模式找木瓜溪避溢橋和木瓜溪橋。想看列車從壽豐高架降回平地，可以多開一站，選<a href="/hualien/?extended=1">花蓮到豐田 19.9 公里</a>。車頭顯示「往玉里」，你在這一段的最後一站交班。',
            ' <a href="/en/hualien/?extended=1">Extend the run to Fengtian</a> for a 19.9 km journey. In Cinema, look for the two river crossings between Ji’an and Zhixue, then follow the line down from Shoufeng. The train continues to Yuli after your shift.',
            ' <a href="/ja/hualien/?extended=1">豊田まで延長</a>すると全長19.9 km。シネマで吉安と志学の間にある二つの橋を探し、寿豊の高架から平地へ下る景色を楽しめます。行先は玉里ですが、運転区間の最後の駅で乗務を交代します。'
        )[i]
    elif route == 'haneda':
        title = ('羽田機場第 3 航廈是終點嗎？','Where do I stop for Haneda Terminal 3?','羽田空港第3ターミナルは終点？')[i]
        body = (
            '模擬列車離開天空橋後，先停羽田機場第 3 航廈，最後才到第 1・第 2 航廈共用的車站。想練地下站停車，展開大鳥居，選「練習停靠」。規劃實際旅程可以看<a href="/japan/line/haneda/">京急空港線站序與轉乘</a>，遊戲時刻只供練習。',
            'After Tenkūbashi, stop at Terminal 3 first. Terminals 1 and 2 share the final station. Select Ōtorii above to practise an underground approach. For travel, see the <a href="/en/japan/line/haneda/">Keikyu Airport Line guide</a>. Game times are simulated.',
            '天空橋を出るとまず羽田空港第3ターミナル、終点が第1・第2ターミナルです。地下駅での停車は大鳥居を開いて練習できます。時刻はゲーム用です。乗り換えは<a href="/ja/japan/line/haneda/">京急空港線ガイド</a>へ。'
        )[i]
    elif route == 'thsr':
        title = ('第一次玩高鐵，怎麼挑戰時速 300 公里進站？','How do I try a stop from 300 km/h?','時速300kmからの停車に挑戦するには？')[i]
        body = (
            '選「300 km/h 進站挑戰」，先試桃園站前的 12 公里。依車內 ATC 顯示，在限速降到 220、125 km/h 前完成減速，停在標線前後 3 公尺內再開門。拖曳結算圖就能回看車速與煞車檔位。想練下坡或連續隧道，打開「全 9 站」挑戰新竹或苗栗。',
            'Open the 300 km/h challenge and start 12 km before Taoyuan. Slow down before each ATC change to 220 and then 125 km/h. Stop within 3 metres of the marker and open the doors. Drag across the results chart to review your speed and brake settings. Choose “All 9” to try the descent into Hsinchu or the tunnels near Miaoli.',
            '「300 km/h 停車チャレンジ」で桃園の12km手前から運転します。ATCの制限が220、125km/hに変わる前に減速し、目標の前後3m以内に停車してドアを開けます。結果のグラフをドラッグすると、速度とノッチを確認できます。「全9駅」から新竹の下り坂や苗栗の連続トンネルにも挑戦できます。'
        )[i]
        body += (
            ' <a href="/thsr/?train=n700st">試駕 N700ST</a>，或看<a href="/trains/n700st/">兩代高鐵車頭的差異</a>。試駕版的儀表與加減速為推估，沿線限速與時刻為遊戲設定。搭車請查<a href="/live/thsr/">高鐵時刻與推估位置</a>。',
            ' <a href="/en/thsr/?train=n700st">Try the N700ST preview</a> or <a href="/en/trains/n700st/">compare it with the 700T</a>. Its instruments and performance are estimates. Speed codes and timings are simulated. For travel, check <a href="/en/live/thsr/">THSR schedules and estimated positions</a>.',
            ' <a href="/ja/thsr/?train=n700st">N700STの試乗版</a>の計器と加減速は推定で、速度制限と時刻はゲーム用です。<a href="/ja/trains/n700st/">700Tとの外観の違い</a>や、<a href="/ja/live/thsr/">台湾高鉄の時刻と推定位置</a>も確認できます。'
        )[i]
        body += (
            ' 駕駛時點「儀表」查看班表或調整亮度。切到乘客視角，打開「座位設備」就能拉下遮陽簾、開閱讀燈。點「車廂探索」到 5 車玄關挑一罐冷飲，回座後小桌板會自動展開。配置參考<a href="https://www.thsrc.com.tw/ArticleContent/52ffe06e-3e38-4352-8170-93a768905dbd">高鐵車廂設施</a>，擊破器事件為遊戲劇情。',
            ' Use the cab controls to check your schedule and adjust the displays. In passenger view, select “At seat” to lower the blind or switch on the reading light. Choose “Explore car” to visit the restroom or pick a drink in car 5. Your tray unfolds when you bring a drink back. The layout draws on the <a href="https://www.thsrc.com.tw/ArticleContent/52ffe06e-3e38-4352-8170-93a768905dbd">THSR facilities guide</a>. The emergency hammer event is fictional.',
            ' 運転中は「計器」で時刻表と画面の明るさを切り替えられます。乗客視点で「座席設備」を開くと、日よけや読書灯を操作できます。「車内探索」で5号車のデッキへ。飲み物を持ち帰るとテーブルが開きます。配置は<a href="https://www.thsrc.com.tw/ArticleContent/52ffe06e-3e38-4352-8170-93a768905dbd">台湾高鉄の車内設備案内</a>を参考にしています。非常用ハンマーのイベントはゲーム内の創作です。'
        )[i]
    elif route == 'pingxi':
        title = ('平溪線哪裡要慢下來、哪裡風景最好？','Where to slow down and what to look for on the Pingxi Line','平渓線の徐行区間と見どころ')[i]
        body = (
            '三貂嶺出發後連過兩座隧道，右邊是基隆河谷。接近十分前，右側看得到十分瀑布，過平交道就進老街，店家緊貼軌道，遊戲中限速 25 km/h。選夜間出發，十分到菁桐會看到天燈升空。線形、橋梁、隧道與地形參考開放圖資，坡度、限速和時刻是遊戲估算值。想看另一種台鐵風景，可以改開<a href="/hualien/">花東線</a>。',
            'Two tunnels follow Sandiaoling, with the Keelung River gorge on the right. Shifen Waterfall appears on the right before Shifen, then the line crosses a road and squeezes between the shops of the old street, where the simulator limits you to 25 km/h. Choose night to see sky lanterns. Track, bridges, tunnels and terrain follow open map data. Grades, speed limits and times are estimates. For open valley views, try the <a href="/en/hualien/">Hualien Line</a>.',
            '三貂嶺を出るとトンネルが2本続き、右手に基隆河の渓谷が広がります。十分の手前では右に十分瀑布。踏切を渡ると軒先すれすれの老街に入り、ゲームでは25 km/hで徐行します。夜を選ぶとランタンが昇ります。線形・橋・トンネル・地形はオープンデータを参考にし、勾配・制限速度・時刻はゲーム用の推定値です。田園風景なら<a href="/ja/hualien/">花東線</a>もどうぞ。'
        )[i]
    elif route == 'enoden':
        title = ('江之電沿線，哪裡看海、哪裡要減速？','Where to see the bay and slow down on the Enoden','江ノ電の海が見える区間と減速の目安')[i]
        body = (
            '江之島電鐵（江ノ電，Enoden）這段全長 3.75 公里，沿途共 5 站。稻村崎出發後，從左窗看相模灣。過七里濱後，留意鎌倉高校前的平交道。遊戲中，腰越出站後的路面區間限速 25 km/h，進入江之島前的彎道要再降到 15 km/h。',
            'The 3.75 km drive on the Enoshima Electric Railway (Enoden) covers five stations. Look left for Sagami Bay after leaving Inamuragasaki. Past Shichirigahama, watch for the Kamakura-Kōkōmae crossing. In the simulator, slow to 25 km/h on the street after Koshigoe and 15 km/h on the final bend into Enoshima.',
            '江ノ島電鉄（江ノ電）の稲村ヶ崎から江ノ島までは、ゲーム内で3.75 km、全5駅。稲村ヶ崎を出ると左に相模湾が広がり、七里ヶ浜の先には鎌倉高校前の踏切が見えてきます。ゲームでは腰越の先の併用軌道で25 km/h、江ノ島手前のカーブで15 km/hまで減速します。'
        )[i]
    elif route in SCENERY_NOTES:
        title,body = SCENERY_NOTES[route][i]
        if route == 'shinkansen':
            body += (
                ' 在「品川進站挑戰」從最後 900 公尺開始練習，試著把 16 輛編組停在目標前後 3 公尺內。再從 2.5 或 5.3 公里外接手，比較煞車曲線。限速和時刻為遊戲設定。',
                ' In the Shinagawa challenge, start with the last 900 m. Aim to stop the 16-car train within 3 m of the marker, then try the 2.5 km and 5.3 km approaches and compare your braking curves. Speeds and times are simulated.',
                ' 「品川停車チャレンジ」では最後の900mから練習できます。16両編成を目標の前後3m以内に止めたら、2.5kmと5.3kmの手前からも挑戦し、ブレーキのかけ方をグラフで比べてみましょう。制限速度と時刻はゲーム用です。'
            )[i]
    else:
        return ''
    # Link to the wider network without implying that it is all drivable.
    related = {
        'hualien': ('taiwan/#north', '從蘇澳新到花蓮，分四段試駕北迴線', 'Drive the North Link Line to Hualien in four stages', '北廻線で花蓮までの4区間を運転'),
        'alishan': ('taiwan/#branch', '換開 6.25 公里的祝山線或沼平線', 'Try the 6.25 km Zhushan route or the Zhaoping Line', '6.25kmの祝山線や沼平線を運転'),
        'pingxi': ('taiwan/#tra', '探索更多台鐵支線與海岸風景', 'Explore other TRA branches and coastal routes', '台湾鉄路の支線と海岸の風景を探す'),
        'thsr': ('shinkansen/', '換開 N700S，從東京到品川', 'Drive the N700S from Tokyo to Shinagawa', 'N700Sで東京から品川まで運転'),
        'shinkansen': ('thsr/', '到台灣高鐵試試 300 km/h 進站挑戰', 'Try the 300 km/h stopping challenge in Taiwan', '台湾高鉄で時速300kmからの停車に挑戦'),
        'haneda': ('keikyu/', '換開京急本線，在鮫洲等快特通過', 'Wait for a faster train at Samezu on the Keikyu Main Line', '京急本線で鮫洲の快特待避を体験'),
        'enoden': ('japan/line/enoden/', '查看江之電全線站序與轉乘', 'See the full Enoden line and connections', '江ノ電全線の駅順と乗り換えを見る'),
        'yamanote': ('japan/line/yamanote/', '對照山手線內環與外環方向', 'Compare the two directions of the Yamanote loop', '山手線の内回りと外回りを確認'),
        'chuo': ('japan/line/chuo/', '查看中央線快速平日與假日停靠差異', 'Compare weekday and weekend Chuo Rapid stops', '中央線快速の平日と土休日の停車駅を確認'),
        'keikyu': ('japan/line/keikyu/', '搭京急到鮫洲，怎麼選停靠的車種？', 'Which Keikyu services stop at Samezu?', '鮫洲に停まる京急の列車種別を確認'),
        'keiyo': ('japan/line/keiyo/', '查京葉線站序與東京站轉乘提示', 'Find Keiyo Line stops and transfer tips for Tokyo', '京葉線の駅順と東京駅での乗り換えを確認'),
    }
    more = ''
    if route in related:
        slug, *labels = related[route]
        more = f'<a href="{page_path(lang)}{slug}">{escape(labels[i])}</a>'
    elif not route:
        label = ('SecTools.tw 的台日鐵道玩法介紹','Railway game guide on SecTools.tw (Chinese)','台日路線の遊び方を SecTools.tw で読む（中国語）')[i]
        more = f'<a href="https://sectools.tw/archives/2043" target="_blank" rel="noopener">{label}</a>'
    if route=='hualien':
        label=('從豐田接著開到鳳林','Continue from Fengtian to Fenglin','豊田から鳳林へ続けて運転')[i]
        more+=f' <a href="{page_path(lang)}taiwan/linrong/">{label}</a>'
    return f'<aside class="route-note"><h2>{escape(title)}</h2><p>{body}</p>{more}</aside>'


def route_about(lang, route):
    title, desc, short = ROUTE_TEXT[lang][route]
    h = title.split('｜')[0].split(' | ')[0]
    lab = ABOUT_LABEL[lang]
    sts = ''.join(f'<li>{escape(st[LI[lang]])}</li>' for st in STATIONS[route])
    howto = ''.join(f'<li>{escape(x)}</li>' for x in HOWTO[lang])
    shot = f'/og/{lang}-{route}.jpg'
    img = f'\n    <img class="about-shot" src="{shot}" width="1200" height="630" loading="lazy" decoding="async" alt="{escape(lab["shot"].format(short))}">' if os.path.exists(os.path.join(ROOT, shot.strip('/'))) else ''
    return f'''<section class="about">
    <h2>{escape(h)}</h2>{img}
    <p>{escape(desc)}</p>
    <h3>{lab['stations']}</h3>
    <ol id="game-stops" class="about-stations">{sts}</ol>
    <h3>{lab['howto']}</h3>
    <ul>{howto}</ul>
    {links_p(lang)}
  </section>'''

def header_block(s, lang, route, trip=None):
    i = LI[lang]
    if trip:
        sts = trip_stops(trip)
        distance = (trip['stations'][-1][2] - trip['stations'][0][2]) / 1000
        h1, sub = trip['name'][i], f'{sts[0][i]} → {sts[-1][i]} · {distance:g} km'
    elif route:
        sts = STATIONS[route]
        h1, sub = CAB_TITLE[route][i], f'{sts[0][i]} → {sts[-1][i]} · {CAB_DESC[route][i]}'
    else:
        h1, sub = TEXT[lang]['name'], HOME_SUB[lang]
    s = re.sub(r'<h1 id="hTitle">[^<]*</h1>', lambda m: f'<h1 id="hTitle">{escape(h1)}</h1>', s, count=1)
    return re.sub(r'<p id="hSub">[^<]*</p>', lambda m: f'<p id="hSub">{escape(sub)}</p>', s, count=1)

NOT_FOUND = '''<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>找不到這一頁｜列車駕駛模擬器 · Page not found</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<meta name="theme-color" content="#0b1016">
<style>
*{box-sizing:border-box}
html,body{margin:0;min-height:100%;background:#0b1016;color:#e6ebe9;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif}
body{min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(900px 560px at 15% -10%,rgba(86,110,255,.22),transparent 62%),radial-gradient(800px 520px at 110% 10%,rgba(255,150,70,.16),transparent 60%),#0b1016}
.card{width:min(560px,100%);display:grid;gap:16px;padding:28px;border-radius:30px;background:linear-gradient(180deg,rgba(44,54,66,.62),rgba(20,27,34,.72));border:1px solid rgba(255,255,255,.17);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 24px 60px rgba(0,0,0,.42)}
.head{display:flex;gap:14px;align-items:center}
.head img{width:64px;height:64px;border-radius:16px}
h1{margin:0;font-size:24px;line-height:1.25}
p{margin:0;color:#c6d0d3;line-height:1.6}
.go{display:inline-flex;justify-content:center;align-items:center;min-height:48px;border-radius:16px;background:linear-gradient(180deg,#ffd27a,#ffab2e);color:#2a1a02;font-weight:800;text-decoration:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 8px 24px rgba(255,170,50,.3)}
ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
li a{display:inline-block;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#ffd27a;text-decoration:none;font-size:14px}
li a:hover{background:rgba(255,255,255,.12)}
</style>
</head>
<body>
<main class="card">
  <div class="head"><img src="/icons/icon.svg" alt="" width="64" height="64"><div><h1>這班車開錯路了</h1><p>Page not found · ページが見つかりません</p></div></div>
  <p>你要找的頁面不存在，可能是網址打錯或已經搬家。從下面選一條路線重新發車吧！</p>
  <p lang="en">Choose a route below to start a new trip.</p>
  <p lang="ja">下から路線を選んで運転を始めてください。</p>
  <a class="go" href="/">回到首頁・開始駕駛</a>
  __LINKS__
  <ul><li><a href="/metro/">捷運導覽</a></li><li><a href="/en/metro/">Metro guide</a></li><li><a href="/ja/metro/">MRTガイド</a></li></ul>__BRAND__
</main>
</body>
</html>
'''

def not_found_page():
    links = ''
    for lang in ('zh', 'en', 'ja'):
        items = ''.join(f'<li><a href="{page_path(lang, r)}" hreflang="{HTML_LANG[lang]}">{ROUTE_TEXT[lang][r][2]}</a></li>' for r in ROUTE_KEYS)
        home = {'zh': '中文首頁', 'en': 'English', 'ja': '日本語'}[lang]
        links += f'<ul lang="{HTML_LANG[lang]}"><li><a href="{page_path(lang)}" hreflang="{HTML_LANG[lang]}">{home}</a></li>{items}</ul>\n  '
    return NOT_FOUND.replace('__LINKS__', links.strip()).replace('__BRAND__', brand('404'))

def ads_block():
    if not ADSENSE_CLIENT:
        return '<!--ADS--><!--/ADS-->'
    tag = ('<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADSENSE_CLIENT + '" crossorigin="anonymous"></script>\n') if ADSENSE_INJECT else ''
    return '<!--ADS-->\n' + tag + '<script>window.ADS={client:"' + ADSENSE_CLIENT + '",slot:"' + ADSENSE_SLOT + '"};</script>\n<!--/ADS-->'

def rail_map_block(lang, route):
    """沿線資料每條路線一個檔案，只載入這一頁會用到的那份。

    三語首頁都從花東線出發，獨立路線頁以網址為準。
    """
    key = route or 'hualien'
    tag = ''
    if os.path.exists(os.path.join(ROOT, f'js/rail-map/{key}.js')):
        tag = f'<script src="js/rail-map/{key}.js?v={RAIL_MAP_VERSION}"></script>\n'
    tag+='<script src="js/island-data.js?v=2027010338"></script>\n'
    if not route or route in ('thsr','shinkansen'):
        tag+='<link rel="stylesheet" href="css/thsr-approach.css?v=2027010101">\n'
        tag+='<script src="js/thsr-approach.js?v=2027010102"></script>\n'
    if route=='thsr':
        tag+='<link rel="stylesheet" href="css/thsr-deck.css?v=2027010102">\n'
    if not route or route=='alishan':
        tag+='<script src="js/alishan-stations.js?v=2026123162"></script>\n'
        tag+='<script src="js/alishan-ridges.js?v=2026123162"></script>\n'
        tag+='<link rel="stylesheet" href="css/zhushan.css?v=2027010101">\n'
        tag+='<script src="js/zhushan.js?v=2027010101"></script>\n'
    if route in ('alishan','pingxi'):
        for part in ('trips','scenery','landmarks'):
            tag+=f'<script src="js/island-{part}.js?v=2027010338"></script>\n'
    if route=='pingxi':
        tag+='<script src="js/tra-sections.js?v=2027010338"></script>\n'
        tag+='<script src="js/tra-platforms.js?v=2027010338"></script>\n'
        tag+='<script src="js/tra-scenery.js?v=2027010338"></script>\n'
        for part in ('yilan','yilan-villages','yilan-landmarks'):
            tag+=f'<script src="js/{part}.js?v=2026123167"></script>\n'
        # Load only the modules for the selected journey.
        tag+=('<script>{const trip=window.FORCE_TRIP||new URLSearchParams(location.search).get("trip");'
              'const parts=trip==="northNanao"?["yilan-plain","yilan-suao-town","north-track","north-stations","north-river","north"]:'
              'trip==="northHualien"?["yilan-plain","north-track","huabei-track","north-stations","chongde-stations","huabei-stations","north-river","huabei-river","north","huabei"]:'
              'trip==="northChongde"?["yilan-plain","north-track","north-stations","heping-stations","chongde-stations","north-river","chongde-river","north","chongde"]:'
              'trip==="northHeping"?["yilan-plain","north-track","north-stations","heping-stations","north-river","heping-river","north","heping"]:[];'
              'for(const part of parts)document.write(\'<script src="/js/\'+part+\'.js?v=2026123167"><\\/script>\')}</script>\n')
        # Keep large scenes off unrelated routes. Only literal module names
        # reach the parser, never a string supplied by the URL.
        tag+=('<script>{const id=window.FORCE_TRIP||new URLSearchParams(location.search).get("trip");'
              'const parts=id==="yilanPlain"?["plain","jiaoxi","river","city"]:'
              'id==="yilanLuodong"?["plain","city","lanyang","erjie","luodong","south"]:'
              'id==="yilanSuao"?["plain","luodong","dongshan-river","dongshan","suao-town","wulaokeng","suao-track","suao"]:[];'
              'for(const part of parts)document.write(\'<script src="/js/yilan-\'+part+\'.js?v=2026123162"><\\/script>\')'
              '}</script>\n')
        tag+='<script src="js/south-stations.js?v=2026122905"></script>\n'
        for part in ('coast','stations'):
            tag+=f'<script src="js/shenao-{part}.js?v=2026122903"></script>\n'
    if not route:
        tag += play_entry.ASSETS + '\n<template id="playEntry">'
        tag += play_entry.home(lang) + '\n' + stamp_game.entry(lang) + '</template>\n'
    return '<!--RAILMAP-->\n' + tag + '<!--/RAILMAP-->'

def between(s, tag, body):
    return re.sub(rf'<!--{tag}-->.*?<!--/{tag}-->', lambda m: body, s, flags=re.S)

def write_zh_sitemaps():
    """從主網站地圖分出繁中網址，保留來源的更新日期供各區分別追蹤。"""
    namespace = 'http://www.sitemaps.org/schemas/sitemap/0.9'
    index = ElementTree.Element('sitemapindex', xmlns=namespace)
    groups = {key: ElementTree.Element('urlset', xmlns=namespace)
              for key in ('main', 'metro', 'japan', 'live', 'routes')}
    for entry in ElementTree.parse(os.path.join(ROOT, 'sitemap.xml')).getroot():
        loc = entry.findtext('{*}loc')
        if loc != entry.find('{*}link[@hreflang="zh-Hant"]').get('href'):
            continue
        path = urlsplit(loc).path
        key = path.split('/')[1]
        if path.startswith('/live/route/'):
            key = 'routes'
        elif key not in ('metro', 'japan', 'live'):
            key = 'main'
        page = ElementTree.SubElement(groups[key], 'url')
        ElementTree.SubElement(page, 'loc').text = loc
        lastmod = entry.findtext('{*}lastmod')
        if lastmod:
            ElementTree.SubElement(page, 'lastmod').text = lastmod

    def write(name, tree):
        ElementTree.indent(tree)
        with open(os.path.join(ROOT, name), 'w', encoding='utf-8') as f:
            f.write('<?xml version="1.0" encoding="UTF-8"?>\n')
            f.write(ElementTree.tostring(tree, encoding='unicode') + '\n')

    for key, tree in groups.items():
        name = f'sitemap-zh-{key}.xml'
        write(name, tree)
        item = ElementTree.SubElement(index, 'sitemap')
        ElementTree.SubElement(item, 'loc').text = f'{SITE}/{name}'
    write('sitemap-zh.xml', index)

def main():
    src = io.open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    trips = {trip_pages.slug(row): row for row in taiwan_trips.records()}
    entries = [None, *ROUTE_KEYS, *trips]
    for lang in ('zh', 'en', 'ja'):
        for route in entries:
            trip = trips.get(route)
            base = trip['base'] if trip else route
            s = src
            s = re.sub(r'<html lang="[^"]*">', f'<html lang="{HTML_LANG[lang]}">', s, count=1)
            s = between(s, 'SEO', seo_block(lang, route, trip))
            if base:
                attributes = f'id="routeArt" data-line="{base}"'
                if trip:
                    version = f"?v={trip['coverVersion']}" if trip.get('coverVersion') else ''
                    attributes += f''' data-poster="/art/taiwan/{trip['id']}.webp{version}"'''
                s = s.replace('id="routeArt" data-line="hualien"', attributes, 1)
            s = between(s, 'ADS', ads_block())
            s = between(s, 'INTRO', '<!--INTRO-->' + ('' if route else
                '<link rel="preload" href="/js/home-intro.js?v=2027010406" as="script">'
                '<link rel="stylesheet" href="/css/home-intro.css?v=2027010406">') + '<!--/INTRO-->')
            s = between(s, 'OPENING', '<!--OPENING-->' + ('' if route else
                '<script src="/js/home-intro.js?v=2027010406"></script>') + '<!--/OPENING-->')
            s = between(s, 'RAILMAP', rail_map_block(lang, base))
            if base in ('airport', 'tamsui'):
                s = metro_desks(s)
            if trip:
                about = trip_pages.about(trip, lang).replace('<!--TRIPLINKS-->', links_p(lang))
            else:
                about = route_about(lang, route) if route else TEXT[lang]['about']
                about = about.replace('<p class="about-links">', route_note(lang, route) + '<p class="about-links">', 1)
            if route:
                if trip:
                    names = [st[1 if lang == 'en' else 0] for st in trip['stations']]
                    book = ride_notes.notes(trip['id'], lang, trip['name'][LI[lang]], names, trip)
                else:
                    names = [st[LI[lang]] for st in STATIONS[route]]
                    book = ride_notes.notes(route, lang, ROUTE_TEXT[lang][route][2], names)
                about = about.replace('<aside class="route-note">', book + '\n    <aside class="route-note">', 1)
            if not route and FAQ[lang]:
                about = about.replace('<p class="about-links">', faq_html(lang) + '\n    <p class="about-links">', 1)
            credit = f'<p class="foot"><a href="{page_path(lang)}metro/" hreflang="{HTML_LANG[lang]}">{escape(GUIDE[lang])}</a> · {brand("guide", lang)}</p>'
            host = 'https://sectools.tw/en' if lang == 'en' else 'https://sectools.tw'
            policy = ('隱私權政策', 'Privacy policy', 'プライバシーポリシー')[LI[lang]]
            credit += (f'\n  <p class="foot"><a href="{host}/support" target="_blank" rel="noopener noreferrer">{SUPPORT_LABELS[lang]}</a>'
                       f' · <a href="{host}/privacy-policy" target="_blank" rel="noopener">{policy}</a></p>')
            s = between(s, 'ABOUT', '<!--ABOUT-->\n  ' + about + '\n  ' + nav_html(lang, route) + '\n  ' + credit + '\n  <!--/ABOUT-->')
            s = header_block(s, lang, route, trip)
            s = localize_ui(s, lang)
            force = ''
            if lang != 'zh': force += f'<script>window.FORCE_LANG="{lang}";</script>\n'
            if base: force += f'<script>window.FORCE_ROUTE="{base}";</script>\n'
            if trip: force += f'<script>window.FORCE_TRIP={json.dumps(trip["id"])};</script>\n'
            s = re.sub(r'<!--FORCE-->\n(?:<script>window\.FORCE_[A-Z]+=.*?</script>\n)*', lambda m: '<!--FORCE-->\n' + force, s)
            path = page_path(lang, route)
            depth = path.strip('/').count('/') + 1 if path != '/' else 0
            if depth:
                s = re.sub(r'(href|src)="(css|js)/', lambda m: f'{m.group(1)}="' + '../' * depth + m.group(2) + '/', s)
            out = os.path.join(ROOT, path.strip('/'), 'index.html') if depth else os.path.join(ROOT, 'index.html')
            os.makedirs(os.path.dirname(out), exist_ok=True)
            if not depth: src_out = s
            io.open(out, 'w', encoding='utf-8').write(s)
    if ADSENSE_CLIENT:
        io.open(os.path.join(ROOT, 'ads.txt'), 'w', encoding='utf-8').write('google.com, ' + ADSENSE_CLIENT.replace('ca-', '') + ', DIRECT, f08c47fec0942fa0\n')
    io.open(os.path.join(ROOT, '404.html'), 'w', encoding='utf-8').write(not_found_page())
    urls = ''
    for route in entries:
        links = ''.join(f'\n    <xhtml:link rel="alternate" hreflang="{HTML_LANG[l]}" href="{SITE+page_path(l, route)}"/>' for l in PATHS)
        links += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE+page_path("zh", route)}"/>'
        for l in PATHS:
            og_file = f"art/taiwan/{trips[route]['id']}.webp" if route in trips else f'og/{l}-{route or "home"}.jpg'
            img = f'\n    <image:image><image:loc>{SITE}/{og_file}</image:loc></image:image>' if os.path.exists(os.path.join(ROOT, og_file)) else ''
            urls += f'\n  <url>\n    <loc>{SITE+page_path(l, route)}</loc>\n    <lastmod>{SIM_UPDATED}</lastmod>{links}{img}\n  </url>'
    guide_paths = build_metro(ROOT, SITE, between(between(src_out, 'INTRO', ''), 'OPENING', ''))
    live_paths = live_page(ROOT, SITE, brand)
    live_paths.append(rail_pages.status(ROOT, SITE, brand))
    live_paths.append(rail_pages.delays(ROOT, SITE, brand))
    live_paths.extend(collection(ROOT, SITE, brand))
    live_paths.append(museum(ROOT, SITE, brand))
    urls += japan.generate(ROOT,SITE)
    urls += japan_school.generate(ROOT,SITE)
    photo_credits.generate(ROOT)
    urls += japan_collection.generate(ROOT,SITE)
    urls += model_shelf.generate(ROOT,SITE)
    urls += rail_guides.generate(ROOT,SITE,ROUTE_TEXT)
    urls += greetings.generate(ROOT,SITE)
    urls += stickers.generate(ROOT,SITE)
    urls += scenery_update.generate(ROOT,SITE)
    urls += taiwan_trips.generate(ROOT,SITE)
    urls += about_page.generate(ROOT,SITE)
    urls += announcements.generate(ROOT,SITE,ROUTE_TEXT)
    urls += lofi.generate(ROOT,SITE)
    urls += rail_stories.generate(ROOT,SITE)
    urls += bento_maker.generate(ROOT,SITE)
    urls += tw_bento.generate(ROOT,SITE)
    urls += jp_bento.generate(ROOT,SITE)
    urls += track_game.generate(ROOT,SITE)
    urls += n_gauge.generate(ROOT,SITE)
    urls += stamp_game.generate(ROOT,SITE)
    from i18n import generate
    urls += generate(ROOT,SITE,[*guide_paths,*live_paths,'/dispatch/','/thanks/'],localize_ui)
    urls += arcade.generate(ROOT,SITE)
    urls += release_page.generate(ROOT,SITE)
    urls += support_page.generate(ROOT,SITE)
    play = SITE + '/live/play/'
    urls += (f'\n  <url><loc>{play}</loc>'
             f'<xhtml:link rel="alternate" hreflang="zh-Hant" href="{play}"/>'
             f'<xhtml:link rel="alternate" hreflang="x-default" href="{play}"/></url>')
    io.open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">{urls}\n</urlset>\n')
    write_zh_sitemaps()
    io.open(os.path.join(ROOT, 'robots.txt'), 'w', encoding='utf-8').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
    print(urls.count("<loc>"), "sitemap URLs in three languages, plus metro simulators, 404, sitemap and robots")

if __name__ == '__main__':
    main()
