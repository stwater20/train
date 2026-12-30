"""路線頁（/live/route/taipei-kaohsiung/）：A 到 B 的高鐵、臺鐵票價、行車時間與直達時刻表。
資料是 tools/live_od.json（tools/build_live_od.py 產生）；頁面外框共用 live_page.render，按鈕連接到已填妥起訖站的地圖。"""
import json
from html import escape
from pathlib import Path

from live_page import render, st_path, st_title

SELF_EXPRESS = ('1', '2', '3', '11')   # 太魯閣、普悠瑪、自強（含 3000）同一種票價
EXPRESS_NAMES = ('太魯閣號', '普悠瑪號', '自強號')
POPULAR = ['taipei-kaohsiung', 'kaohsiung-taipei', 'taipei-taichung', 'taichung-taipei', 'taipei-tainan', 'tainan-taipei',
           'taipei-hualien', 'hualien-taipei', 'taipei-taitung', 'taitung-taipei', 'taipei-hsinchu', 'taipei-chiayi',
           'taichung-kaohsiung', 'taipei-yilan', 'taichung-tainan', 'kaohsiung-taitung', 'hualien-taitung', 'taoyuan-kaohsiung']
TRA_BOOK = '<a href="https://www.railway.gov.tw/tra-tip-web/tip/tip001/tip121/query" target="_blank" rel="noopener">臺鐵訂票</a>'
HSR_BOOK = '<a href="https://irs.thsrc.com.tw/IMINT/" target="_blank" rel="noopener">高鐵訂票</a>'


def load_od(root):
    f = Path(root) / 'tools' / 'live_od.json'
    return json.loads(f.read_text(encoding='utf-8')) if f.exists() else None


def rt_path(key):
    return f'/live/route/{key}/'


def trip_endpoint(node):
    # 單一系統使用實際搭車站名，例如蘇澳市區的路線頁是以蘇澳新站整理。
    # 雙系統維持城市別名，讓地圖同時找到高雄與左營、斗六與雲林。
    return node['name'] if node['thsr'] else node['tra'][0].replace('臺', '台')


def hm(t):
    t %= 86400
    return f'{t // 3600:02d}:{t % 3600 // 60:02d}'


def dur(t, compact=False):
    h, m = t // 3600, t % 3600 // 60
    if compact:
        return (f'{h}小時' if h else '') + (f'{m}分' if m or not h else '')
    return ((f'{h} 小時 ' if h else '') + (f'{m} 分' if m or not h else '')).strip()


def median(xs):
    xs = sorted(xs)
    return xs[len(xs) // 2]


def runs(r, d):
    """這班車星期 d（0=週一）有沒有開；沒有行駛日資料就當每天都開"""
    return len(r) < 6 or r[5][d] == '1'


DAY_NAMES = {'zh': '一二三四五六日', 'en': ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'), 'ja': '月火水木金土日'}


def daytxt(m, lang='zh'):
    """'1111001' → 週一至四、日"""
    if not m or m == '1111111':
        return {'zh': '每日', 'en': 'Daily', 'ja': '毎日'}[lang]
    names, parts, i = DAY_NAMES[lang], [], 0
    while i < 7:
        if m[i] != '1':
            i += 1
            continue
        j = i
        while j < 6 and m[j + 1] == '1':
            j += 1
        parts += [names[i] + {'zh': '至', 'en': '–', 'ja': '〜'}[lang] + names[j]] if j - i >= 2 else [names[x] for x in range(i, j + 1)]
        i = j + 1
    return '週' + '、'.join(parts) if lang == 'zh' else (', ' if lang == 'en' else '・').join(parts)


def service(rows):
    """班次數、首末班依平日（週三）班表；週末多開或少開時另外寫"""
    wk = [r for r in rows if runs(r, 2)] or rows
    fri, sat, sun = (sum(runs(r, d) for r in rows) for d in (4, 5, 6))
    n = len(wk)
    end = max(fri, sat, sun)
    if not any(len(r) > 5 for r in rows):   # 只有某個平日的時刻表，不知道週末
        cnt = f'平日約 {n} 班'
    elif end == n and min(sat, sun) == n:
        cnt = f'每天約 {n} 班'
    else:
        lo = min(fri, sat, sun)
        cnt = f'平日約 {n} 班、週五週末約 {lo}～{end} 班' if lo != end else f'平日約 {n} 班、週五週末約 {end} 班'
    return {'n': n, 'cnt': cnt, 'first': wk[0][0], 'last': wk[-1][0], 'typ_rows': wk}


def fastnote(r):
    """最快那班若不是每天開，註明行駛日"""
    return '' if len(r) < 6 or r[5] == '1111111' else f'，{daytxt(r[5])}行駛'


def source(od):
    """資料來源說明：有定期時刻表（每班車的行駛日）或只有某一天的時刻表"""
    if od.get('general'):
        return '依臺鐵、高鐵定期時刻表整理，每班車標出行駛日'
    d = od['v']
    try:
        import datetime
        wd = '一二三四五六日'[datetime.date.fromisoformat(d).weekday()]
        return f'依 {d}（週{wd}）的時刻表整理'
    except ValueError:
        return f'依 {d} 的時刻表整理'


def pname(od, k):
    a, b = k.split('-')
    return f'{od["nodes"][a]["name"]}到{od["nodes"][b]["name"]}'


def summary(od, key):
    """一條路線的每個系統：班次、最快、一般時間與票價"""
    a, b = key.split('-')
    A, B, p = od['nodes'][a], od['nodes'][b], od['pairs'][key]
    R = {'a': a, 'b': b, 'A': A, 'B': B}
    if 'tra' in p:
        x, y = sorted([A['tra'][1], B['tra'][1]])
        fare = od['fares'].get(f'tra-{x}-{y}', {})
        rows, groups = p['tra'], {}
        for r in rows:
            g = groups.setdefault(od['types'].get(r[2], '其他'), {'n': 0, 'durs': [], 'codes': set()})
            g['n'] += runs(r, 2)
            g['all'] = g.get('all', 0) + 1
            g['durs'].append(r[1] - r[0])
            g['codes'].add(r[2])
        for g in groups.values():
            f = next((fare[c] for c in g['codes'] if c in fare and fare[c][0]), None)
            if not f and g['codes'] & set(SELF_EXPRESS):
                f = next((fare[c] for c in SELF_EXPRESS if c in fare and fare[c][0]), None)
            g['fare'] = f
        exp = [r for r in rows if r[2] in SELF_EXPRESS]
        if exp:
            main = '自強號'
            mainfare = next((groups[l]['fare'] for l in EXPRESS_NAMES if l in groups and groups[l]['fare']), None)
        else:
            main = min(groups, key=lambda l: (groups[l]['fare'] or [10 ** 9])[0])
            mainfare = groups[main]['fare']
        sv = service(rows)
        R['tra'] = {'rows': rows, **sv, 'fast': min(rows, key=lambda r: r[1] - r[0]), 'groups': groups,
                    'main': main, 'mainfare': mainfare, 'typ': median([r[1] - r[0] for r in ([r for r in exp if runs(r, 2)] or exp or rows)]),
                    'km': next((g['fare'][2] for g in groups.values() if g['fare'] and g['fare'][2]), None)}
    if 'thsr' in p:
        x, y = sorted([A['thsr'][1], B['thsr'][1]])
        rows = p['thsr']
        sv = service(rows)
        R['thsr'] = {'rows': rows, **sv, 'fast': min(rows, key=lambda r: r[1] - r[0]),
                     'typ': median([r[1] - r[0] for r in sv['typ_rows']]), 'fare': od['fares'].get(f'thsr-{x}-{y}', {})}
    return R


def gcount(g):
    return f'約 {g["n"]} 班' if g['n'] else f'週末等 {g["all"]} 班'


def fd(r, compact=False):
    return dur(r[1] - r[0], compact)


def title_of(R):
    A, B = R['A']['name'], R['B']['name']
    t, h = R.get('tra'), R.get('thsr')
    tp = t['mainfare'][0] if t and t['mainfare'] else None
    hp = h['fare'].get('std') if h else None
    if t and h and tp and hp:
        return f'{A}到{B}火車：高鐵 {hp} 元最快{fd(h["fast"], True)}、台鐵 {tp} 元最快{fd(t["fast"], True)}｜票價時刻表'
    if h and hp and not t:
        return f'{A}到{B}高鐵：{hp} 元、最快 {fd(h["fast"], True)}｜{h["cnt"].split("、")[0]}時刻表'
    if t and tp:
        return f'{A}到{B}火車：台鐵{t["main"]} {tp} 元、最快 {fd(t["fast"], True)}｜{t["cnt"].split("、")[0]}時刻表'
    return f'{A}到{B}火車時刻表、票價與行車時間'


def tra_fares(t):
    out, seen = [], set()
    for lab in ('太魯閣號', '普悠瑪號', '自強號', '莒光號', '復興號', '區間快車', '區間車', '普快車'):
        g = t['groups'].get(lab)
        name = '自強號' if lab in EXPRESS_NAMES else lab
        if not g or not g['fare'] or not g['fare'][0] or name in seen:
            continue
        seen.add(name)
        out.append(f'{name} {g["fare"][0]} 元' + (f'（孩童、敬老 {g["fare"][1]} 元）' if g['fare'][1] else ''))
    return '、'.join(out)


def hsr_fares(h):
    f = h['fare']
    bits = [f'標準車廂 {f["std"]} 元'] if f.get('std') else []
    bits += [f'{n} {f[k]} 元' for k, n in (('free', '自由座'), ('biz', '商務車廂'), ('child', '孩童、敬老、愛心')) if f.get(k)]
    return '、'.join(bits)


def table(od, sysk, rows):
    lim = rows[:140]
    days = any(len(r) > 5 for r in rows)
    name = lambda r: od['types'].get(r[2], '') if sysk == 'tra' else '高鐵'
    tr = ''.join(f'<tr><td>{hm(r[0])}</td><td>{hm(r[1])}</td><td>{dur(r[1] - r[0])}</td>'
                 f'<td><a href="/live/#{sysk}-{r[3]}">{escape(name(r))} {r[3]}</a></td><td>{escape(r[4])}</td>' + (f'<td>{daytxt(r[5])}</td>' if days else '') + '</tr>' for r in lim)
    more = f'<p class="bnote">共 {len(rows)} 班，列出前 {len(lim)} 班。</p>' if len(rows) > len(lim) else ''
    return ('<div class="ttwrap"><table class="tt"><thead><tr><th>開車</th><th>到達</th><th>行車時間</th><th>車次</th><th>終點</th>' + ('<th>行駛日</th>' if days else '') + '</tr></thead>'
            f'<tbody>{tr}</tbody></table></div>{more}')


def route_page(root, site, brand, od, stations, key):
    R = summary(od, key)
    A, B, t, h = R['A'], R['B'], R.get('tra'), R.get('thsr')
    an, bn = A['name'], B['name']
    path, title = rt_path(key), title_of(R)
    ty = lambda r: od['types'].get(r[2], '')

    bits = []
    if h:
        bits.append(f'搭高鐵（{A["thsr"][0]}→{B["thsr"][0]}）最快 {fd(h["fast"])}、標準車廂 {h["fare"].get("std")} 元'
                    + (f'、自由座 {h["fare"]["free"]} 元' if h['fare'].get('free') else '') + f'，{h["cnt"]}')
    if t:
        bits.append(f'搭台鐵（{A["tra"][0]}→{B["tra"][0]}）' + (f'{t["main"]} {t["mainfare"][0]} 元、' if t['mainfare'] else '')
                    + f'最快 {fd(t["fast"])}，{t["cnt"]}直達')
    desc = f'{an}到{bn}：' + '；'.join(bits) + f'。班次{source(od)}，週末與連假會加開或停駛，當天班次與誤點看地圖。'

    faq, price, long_, cnt = [], [], [], []
    if h:
        price.append(f'高鐵{A["thsr"][0]}到{B["thsr"][0]}{hsr_fares(h)}')
        long_.append(f'高鐵最快 {fd(h["fast"])}（{h["fast"][3]} 次，{hm(h["fast"][0])} 開{fastnote(h["fast"])}），一般約 {dur(h["typ"])}')
        cnt.append(f'高鐵{h["cnt"]}直達，平日首班 {hm(h["first"])}、末班 {hm(h["last"])}')
    if t:
        price.append(f'台鐵{A["tra"][0]}到{B["tra"][0]}{tra_fares(t)}' + (f'，距離 {round(t["km"])} 公里' if t['km'] else ''))
        long_.append(f'台鐵最快 {fd(t["fast"])}（{ty(t["fast"])} {t["fast"][3]} 次，{hm(t["fast"][0])} 開{fastnote(t["fast"])}），{t["main"]}一般約 {dur(t["typ"])}')
        if '區間車' in t['groups'] and t['main'] != '區間車':
            long_.append(f'區間車約 {dur(median(t["groups"]["區間車"]["durs"]))}')
        kinds = '、'.join(f'{l}{gcount(g)}' for l, g in sorted(t['groups'].items(), key=lambda kv: -kv[1]['n']))
        cnt.append(f'台鐵{t["cnt"]}直達（平日{kinds}），平日首班 {hm(t["first"])}、末班 {hm(t["last"])}')
    faq.append((f'{an}到{bn}火車票多少錢？', '；'.join(price) + '。以上為單程全票，早鳥、學生、回數票等優惠以訂票系統為準。'))
    faq.append((f'{an}到{bn}要多久？', '；'.join(long_) + '。'))
    faq.append((f'{an}到{bn}一天有幾班車？首班、末班幾點？', '；'.join(cnt) + '。週五、週日與連假常有加開或停駛，以當天時刻表為準。'))
    if t and h and t['mainfare'] and h['fare'].get('std'):
        gap = max(0, (t['fast'][1] - t['fast'][0]) - (h['fast'][1] - h['fast'][0]))
        note = [f'{n["name"]}的高鐵站是{n["thsr"][0]}站' for n in (A, B) if n['thsr'][0] != n['tra'][0]]
        faq.append((f'{an}到{bn}搭高鐵還是台鐵好？',
                    f'高鐵比台鐵最快的車再快約 {dur(gap)}，票價多 {h["fare"]["std"] - t["mainfare"][0]} 元'
                    f'（高鐵標準車廂 {h["fare"]["std"]} 元、台鐵{t["main"]} {t["mainfare"][0]} 元）。'
                    + ('、'.join(note) + '，要把轉乘時間算進去。' if note else '') + '趕時間選高鐵，想省錢或要到市中心車站選台鐵。'))
    faq.append(('可以看列車現在跑到哪、有沒有誤點嗎？',
                f'可以。按「查今天的班次」看{an}到{bn}接下來 6 小時的直達車，選一班車就能在地圖上追蹤。臺鐵有回報時會顯示誤點，高鐵依時刻表推算位置。'))

    cards = []
    if h:
        f = h['fare']
        fare_line = f'標準車廂 <b>{f.get("std")}</b> 元・自由座 {f.get("free")} 元・商務 {f.get("biz")} 元' + (f'・孩童 {f["child"]} 元' if f.get('child') else '')
        cards.append(
            f'<section class="rcard"><h2><i class="dot hsr"></i>高鐵：{escape(A["thsr"][0])}站 → {escape(B["thsr"][0])}站</h2><dl class="stinfo">'
            f'<div><dt>票價</dt><dd>{fare_line}</dd></div>'
            f'<div><dt>最快</dt><dd><b>{fd(h["fast"])}</b>（{h["fast"][3]} 次 {hm(h["fast"][0])}→{hm(h["fast"][1])}{fastnote(h["fast"])}）・一般約 {dur(h["typ"])}</dd></div>'
            f'<div><dt>班次</dt><dd>{h["cnt"]}・平日首班 {hm(h["first"])}・末班 {hm(h["last"])}</dd></div></dl>'
            f'{table(od, "thsr", h["rows"])}</section>')
    if t:
        rows = ''.join(
            f'<div><dt>{escape(l)}</dt><dd>' + (f'<b>{g["fare"][0]}</b> 元・孩童 {g["fare"][1]} 元・' if g['fare'] and g['fare'][0] else '')
            + f'{gcount(g)}・約 {dur(median(g["durs"]))}</dd></div>'
            for l, g in sorted(t['groups'].items(), key=lambda kv: min(kv[1]['durs'])))
        km = f'・{round(t["km"])} 公里' if t['km'] else ''
        cards.append(
            f'<section class="rcard"><h2><i class="dot tra"></i>台鐵：{escape(A["tra"][0])}站 → {escape(B["tra"][0])}站</h2><dl class="stinfo">{rows}'
            f'<div><dt>最快</dt><dd><b>{fd(t["fast"])}</b>（{escape(ty(t["fast"]))} {t["fast"][3]} 次 {hm(t["fast"][0])}→{hm(t["fast"][1])}{fastnote(t["fast"])}）</dd></div>'
            f'<div><dt>班次</dt><dd>{t["cnt"]}直達・平日首班 {hm(t["first"])}・末班 {hm(t["last"])}{km}</dd></div></dl>'
            f'{table(od, "tra", t["rows"])}</section>')

    # 相關連結：回程、兩端車站頁、同起點／同終點的其他路線
    sid_page = {}
    for k in ('tra', 'thsr'):
        for sid, v in (stations or {}).get(k, {}).items():
            sid_page[(k, sid)] = (st_path(k, v), st_title(k, v))
    stl = [f'<a href="{sid_page[(k, n[k][1])][0]}">{escape(sid_page[(k, n[k][1])][1])}列車動態</a>'
           for n in (A, B) for k in ('tra', 'thsr') if n[k] and (k, n[k][1]) in sid_page]
    rev = f'{R["b"]}-{R["a"]}'
    if rev in od['pairs']:
        stl.insert(0, f'<a href="{rt_path(rev)}">{escape(bn)}到{escape(an)}（回程）</a>')
    from_a = [k for k in od['pairs'] if k.startswith(R['a'] + '-') and k != key]
    to_b = [k for k in od['pairs'] if k.endswith('-' + R['b']) and k != key and k != rev]
    links = lambda ks: ''.join(f'<a href="{rt_path(k)}">{escape(pname(od, k))}</a>' for k in ks)
    book = '・'.join(x for x, ok in ((TRA_BOOK, t), (HSR_BOOK, h)) if ok)

    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': '火車駕駛模擬器', 'item': site + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': '列車即時動態', 'item': site + '/live/'},
            {'@type': 'ListItem', 'position': 3, 'name': '熱門路線', 'item': site + '/live/route/'},
            {'@type': 'ListItem', 'position': 4, 'name': f'{an}到{bn}火車', 'item': site + path}]},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]}]}
    faq_html = ''.join(f'<dt>{escape(q)}</dt><dd>{escape(a)}</dd>' for q, a in faq)
    about = '\n  '.join(x for x in [
        f'<p>{escape(desc)}</p>',
        ''.join(cards),
        f'<p class="bnote">{source(od)}，只列直達車；週五、週日、連假加開與臨時停駛以當天時刻表為準，票價以訂票系統為準。訂票：{book}</p>',
        f'<h2>常見問題</h2><dl class="faq">{faq_html}</dl>',
        f'<h2>相關路線與車站</h2><p class="stlinks">{"".join(stl)}</p>',
        f'<h3>從{escape(an)}出發</h3><p class="stlinks">{links(from_a)}</p>' if from_a else '',
        f'<h3>到{escape(bn)}</h3><p class="stlinks">{links(to_b)}</p>' if to_b else '',

        f'<p><a href="/live/">全台列車即時動態</a> · <a href="/live/route/">熱門路線</a> · <a href="/">火車駕駛模擬器</a> · <a href="https://sectools.tw/support" rel="noopener">支持本站</a> · {brand("live")}</p>',
    ] if x)
    return render(root, site, brand, path, title, desc, f'{an}到{bn}', ld, about,
                  trip=f'{trip_endpoint(A)}|{trip_endpoint(B)}')


def route_index(root, site, brand, od):
    from live_line import links_block   # 避免循環匯入
    from route_choices import route_picker, rail_choices
    path = '/live/route/'
    groups = {}
    for k in od['pairs']:
        groups.setdefault(k.split('-')[0], []).append(k)
    blocks = ''.join(
        f'<h3>從{escape(od["nodes"][a]["name"])}出發</h3><p class="stlinks" data-od-city="{a}">'
        + ''.join(f'<a href="{rt_path(k)}">{escape(od["nodes"][k.split("-")[1]]["name"])}</a>' for k in groups[a]) + '</p>'
        for a in od['nodes'] if a in groups)
    title = '台鐵、高鐵時刻表與票價查詢｜台灣火車路線與行車時間'
    desc = (f'{len(od["pairs"])} 條台灣火車直達路線，查台北到高雄、台北到台中或台北到花蓮等行程。'
            '選擇出發地與目的地，比較台鐵、高鐵的票價、實際上下車站、車程、行駛日與首末班。')
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': '火車駕駛模擬器', 'item': site + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': '列車即時動態', 'item': site + '/live/'},
            {'@type': 'ListItem', 'position': 3, 'name': '熱門路線', 'item': site + path}]}]}
    about = (f'<p>{escape(desc)}</p>{route_picker(od)}{rail_choices(od)}{popular(od, False)}{links_block()}{blocks}'
             f'<p><a href="/live/">全台列車即時動態</a> · <a href="/">火車駕駛模擬器</a> · <a href="https://sectools.tw/support" rel="noopener">支持本站</a> · {brand("live")}</p>')
    return render(root, site, brand, path, title, desc, '台灣火車路線一覽', ld, about)


def popular(od, more=True):
    if not od:
        return ''
    ks = [k for k in POPULAR if k in od['pairs']]
    return ('<h2>熱門路線：票價與時刻表</h2><p class="stlinks">' + ''.join(f'<a href="{rt_path(k)}">{escape(pname(od, k))}</a>' for k in ks)
            + ('<a href="/live/route/">全部路線 →</a>' if more else '') + '</p>')


def routes_from(od, key, sid):
    """車站頁用：從這一站（所在城市）出發的路線連結"""
    if not od:
        return ''
    node = next((n for n, v in od['nodes'].items() if v[key] and v[key][1] == sid), None)
    if not node:
        return ''
    ks = [k for k in od['pairs'] if k.startswith(node + '-')]
    if not ks:
        return ''
    return (f'<h2>從{escape(od["nodes"][node]["name"])}出發的路線</h2><p class="stlinks">'
            + ''.join(f'<a href="{rt_path(k)}">{escape(pname(od, k))}</a>' for k in ks) + '</p>')
