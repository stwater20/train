"""Game routes beside food guides. Display only the playable section of each railway."""
from html import escape
from i18n import LANG, local
from japan_data import DRIVES, STATIONS, LINES
from taiwan_trips import records

VERSION='2026123013'
TRIPS={r['id']:r for r in records()}
TW={
    'thsr':(('台灣高鐵','Taiwan High Speed Rail','台湾高速鉄道'),('南港','Nangang','南港'),('左營','Zuoying','左営')),
    'hualien':(('花東線','Hualien–Taitung Line','花東線'),('花蓮','Hualien','花蓮'),('壽豐','Shoufeng','寿豊')),
    'pingxi':(('平溪線','Pingxi Line','平渓線'),('三貂嶺','Sandiaoling','三貂嶺'),('菁桐','Jingtong','菁桐')),
}
# A kitchen location on a menu does not imply the station is a shop.
TW_MATCH={
    'thsr':'南港 臺北 板橋 高鐵臺中 高鐵臺南 高鐵左營',
    'hualien':'花蓮', 'beimen':'嘉義',
}
JP_MATCH={'yamanote':'東京 上野','keikyu':'品川','shinkansen':'東京 品川'}
JP_SUGGEST={'enoden':'横浜 大船 鎌倉 藤沢','shinkansen':'新横浜 名古屋 京都 新大阪 静岡 新神戸','keiyo':'千葉','chuo':'松本 甲府 小淵沢'}
TW_SUGGEST={'south':'臺東','shenao':'基隆 七堵 汐止','chengzhui':'臺中 彰化','shalun':'臺南','liujia':'新竹'}


def ticket(lang,key,extended=False,hidden=False):
    i=list(LANG).index(lang)
    def t(*s): return s[i]
    if key in DRIVES:
        title=LINES[key]['names'][i] if key!='keikyu' else t('京急本線','Keikyu Main Line','京急本線')
        start,end=[STATIONS[s]['names'][i] for s in DRIVES[key]]
    elif key in TRIPS:
        trip=TRIPS[key]
        title=trip['name'][i]
        start,end=[s[int(lang=='en')] for s in (trip['stations'][0],trip['stations'][-1])]
    else:
        title,start,end=(s[i] for s in TW[key])
    if key in TRIPS:
        href='/'+TRIPS[key]['base']+'/?trip='+key
        image='/art/taiwan/'+key+'.webp'
    else:
        href='/'+key+'/'
        image='/art/thumbs/'+key+'.webp'
    intro=t('延伸試玩','Try another line','関連区間を体験') if extended else t('遊戲試駕','Drive in game','運転ゲーム')
    label=t('開始駕駛','Drive','運転する')
    return f'''<a class="ride-ticket" data-ride="{key}" href="{escape(local(lang,href))}"{' hidden' if hidden else ''}>
<img loading="lazy" width="88" height="56" src="{image}" alt="">
<span><small>{intro}</small> <b>{title}</b><span>{start} → {end}</span></span>
<strong>{label}</strong></a>'''


def pairing(lang,country):
    """One relevant game link for the current results, including a no-JS default."""
    exact,similar=(JP_MATCH,JP_SUGGEST) if country=='jp' else (TW_MATCH,TW_SUGGEST)
    default='yamanote' if country=='jp' else 'thsr'
    items=[]
    for lookup,extended in ((exact,False),(similar,True)):
        for key,stations in lookup.items():
            html=ticket(lang,key,extended,extended or key!=default)
            items.append(html.replace('<a ',f'<a data-stops="{stations}" ',1))
    return '<div class="ride-suggestions">'+''.join(items)+'</div>'
