"""Navigation paths for the static bento guide, regional directories and game."""
from i18n import LANG, compact, local

LABELS = {
    '/': ('列車駕駛模擬器', 'Train Simulator', '鉄道運転シミュレーター'),
    '/bento/': ('鐵路便當圖鑑', 'Railway bento guide', '駅弁図鑑'),
    '/bento/make/': ('自己做鐵路便當', 'Make a railway bento', '自分だけの駅弁作り'),
    '/taiwan-bento/': ('台鐵便當門市', 'Taiwan Railway bento shops', '台湾鉄道弁当の売り場'),
    '/taiwan-bento/menu/': ('台鐵便當菜單與價格', 'Menus and prices', 'メニューと価格'),
    '/taiwan-bento/order/': ('台鐵便當訂購方式', 'How to order', '注文方法'),
    '/taiwan-bento/stories/': ('台灣鐵路便當的故事', 'Taiwan bento stories', '台湾の駅弁物語'),
    '/japan-bento/': ('日本駅弁圖鑑', 'Japanese ekiben', '日本の駅弁'),
    '/japan-bento/stations/': ('駅弁販售車站', 'Ekiben by station', '駅から探す'),
    '/japan-bento/guide/': ('日本駅弁購買攻略', 'How to buy ekiben', '駅弁の買い方'),
    '/japan-bento/stories/': ('日本駅弁的故事', 'Ekiben stories', '日本の駅弁物語'),
}


def breadcrumbs(lang, site, path):
    index = list(LANG).index(lang)
    root = '/' + path.split('/')[1] + '/'
    trail = dict.fromkeys(('/', '/bento/', root, path))
    items = [{'@type': 'ListItem', 'position': i, 'name': LABELS[p][index],
              'item': site + local(lang, p)} for i, p in enumerate(trail, 1)]
    data = compact({'@context': 'https://schema.org', '@type': 'BreadcrumbList',
                    'itemListElement': items})
    return f'\n<script type="application/ld+json">{data}</script>'
