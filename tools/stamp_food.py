"""Station links shared by the stamp book and the Taiwan bento guide."""
from html import escape
from urllib.parse import quote

from bento_photos import TAIWAN
from i18n import local
from tw_bento_dishes import DISHES
from tw_bento_food_i18n import FOOD
from tw_bento_history import LOCAL
from tw_bento_stores import STORES, BRANCHES
from tw_bento_store_i18n import STATIONS

# Match kitchen menus to a listed pickup station, never promise stock at a shop.
MEALS = {
    '臺北': ('臺北', '37'), '新竹': ('新竹', '2365'), '追分': ('彰化', '1465'),
    '彰化': ('彰化', '1465'), '嘉義': ('嘉義', '4059'), '臺南': ('臺南', '4040'),
    '高雄': ('高雄', '2185'), '枋寮': ('屏東', '4059'), '太麻里': ('臺東', '46'),
    '臺東': ('臺東', '1825'), '花蓮': ('花蓮', '1685'), '宜蘭': ('羅東', '2065'),
}
STORIES = {
    '新北福隆': ('福隆', 'fulong', '7290'),
    '臺東池上': ('池上', 'chishang', '6070'),
    '臺東關山': ('關山', 'guanshan', '6050'),
}
STORY_LINKS = {row['source']: STORIES[row['place']] for row in LOCAL if row['place'] in STORIES}
DISH = {row['source'].rsplit('/',1)[-1]:row for row in DISHES}
# Original combinations for the player's box. These are separate from the directory's menus.
BOXES = {
    '臺北':'steel.fried.pork.egg.greens.shiitake',
    '新竹':'red.white.chicken.egg.broccoli.curd',
    '追分':'wood.white.pork.egg.curd.greens',
    '彰化':'steel.white.pork.egg.curd.broccoli',
    '嘉義':'wood.sticky.pork.egg.curd.shiitake',
    '臺南':'red.white.pork.sausage.shiitake.pickle',
    '高雄':'green.purple.chicken.egg.greens.corn',
    '枋寮':'green.fried.prawns.egg.omelet.greens',
    '太麻里':'steel.white.pork.curd.pickle.egg',
    '臺東':'red.purple.salmon.corn.pickle.greens',
    '關山':'wood.white.pork.greens.egg.pickle',
    '池上':'wood.white.pork.egg.curd.pickle',
    '花蓮':'green.white.chicken.shiitake.omelet.broccoli',
    '宜蘭':'steel.white.chicken.egg.greens.curd',
    '福隆':'wood.white.pork.sausage.curd.egg',
    '猴硐':'red.sticky.tofu.shiitake.greens.corn',
}
LOCAL_TASTES = {
    '福隆': ('福隆便當', 'Fulong bento', '福隆弁当',
           '白飯上常見兩塊滷肉，旁邊再擠進香腸、豆干和酸菜。站前掛著同一塊招牌的店，配菜會一樣嗎？',
           'Braised pork, sausage, tofu and pickled greens crowd the rice. Would two shops by the station pack it the same way?',
           'ご飯の上に豚の煮込み、腸詰、干し豆腐、漬物。駅前のお店によっておかずはどう変わるでしょう。'),
    '池上': ('池上飯包', 'Chishang rice boxes', '池上弁当',
           '捧著飯包走到月台，想像小販得趕在列車開走前把飯遞進車窗。從竹葉到木盒，哪一種容器方便多放幾樣菜？',
           'Imagine handing lunch through a train window before departure. Which packs more side dishes, a leaf wrapper or a wooden box?',
           '列車が出る前に窓からお弁当を渡す場面を思い浮かべてみましょう。竹の葉と木箱、どちらにおかずを多く詰められそうですか。'),
    '關山': ('關山便當', 'Guanshan bento', '関山弁当',
           '盒蓋上的火車是你的第一條線索。打開便當，再找找哪樣配菜是把小黃瓜醃起來做的。',
           'The train on the lid is your first clue. Now look inside for a side dish made from pickled cucumber.',
           'ふたに描かれた列車を見たら、今度はおかずの中からキュウリの漬物を探してみましょう。'),
}


def panel(name, lang, idx):
    def t(*values):
        return values[idx]

    base = local(lang, '/taiwan-bento/')
    guide = t('鐵路便當圖鑑', 'Railway bento guide', '駅弁図鑑')
    if name in MEALS:
        stop, number = MEALS[name]
        dish = DISH[number]
        kitchen = dish['branch']
        branch = next(row for row in BRANCHES if row['station'] == kitchen)
        assert any(s['station'] == stop and s['source'] == branch['source'] for s in STORES)
        photo = TAIWAN[dish['source']]
        title = escape(dish['name'])
        location = STATIONS[stop] if lang == 'en' else stop
        branch_name = STATIONS[kitchen] if lang == 'en' else kitchen
        origin = t(f'{branch_name}製餐', f'{branch_name} kitchen', f'{branch_name}調製')
        link = f'{base}menu/#dish-{number}'
        pickup = f'{base}?q={quote(stop)}#shops'
        label = t(f'查{location}站取餐點', f'Pickup at {location}', f'{location}駅の売り場')
        note = t('各店品項與時段以臺鐵公告和現場供應為準。', 'Check the shop for hours and availability.', '販売時間や品ぞろえは店舗でご確認ください。')
        if stop != name:
            note = t(f'取餐點在沿線的{location}站，請先確認供應。', f'The pickup point is at {location} Station. Check availability first.', f'受取場所は沿線の{location}駅です。取扱いは店舗にご確認ください。')
        desc = escape(t(dish['food'], *FOOD[dish['source']]))
        content = f'''<div class="meal"><a href="{link}"><img loading="lazy" decoding="async" src="{photo.path}" alt="{title}"></a>
    <div><small>{origin}</small><h3 lang="zh-Hant">{title}</h3><p>{desc}</p></div></div>
    <small>{t("照片","Photo","写真")} <a href="{photo.source}">{t("臺鐵公司","Taiwan Railway","台鉄")}</a> · <a href="{photo.rights}" rel="license">{t("開放宣告","Use terms","利用条件")}</a></small>
    <p class="stock">{note}</p><div class="meal-nav"><a href="{pickup}">{label}</a>
    <a href="{link}">{t("看便當圖鑑","View menu entry","駅弁の詳細")}</a></div>'''
    else:
        town = '福隆' if name == '猴硐' else name
        title, slug, _ = next(v for v in STORIES.values() if v[0] == town)
        item = LOCAL_TASTES[title]
        origin = t('地方飯包', 'Local bento', 'ご当地弁当') if town == name else t('沿線探味 · 福隆站', 'Along the line · Fulong', '沿線の味・福隆駅')
        href = base+'stories/#'+slug
        content = f'''<small>{origin}</small><h3>{item[idx]}</h3><p>{item[3+idx]}</p>
    <div class="meal-nav"><a href="{href}">{t("讀便當故事","Read the bento story","駅弁物語を読む")}</a>
    <a href="{base}">{t("查臺鐵取餐點","Find pickup points","台鉄の売り場を探す")}</a></div>'''
    return f'''<section id="bento">
    <h2><a href="{local(lang, '/bento/')}">{guide}</a></h2>{content}
    <a class="mix" hidden data-recipe="v1.{BOXES[name]}"><img src="/art/tw-bento/box.svg" width="30" height="30" alt="">{t('配餐遊戲 · 自己做一盒','Game · Make your own bento','ゲーム・自分だけの駅弁作り')}</a>
  </section>'''
