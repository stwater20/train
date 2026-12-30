"""淡水信義線（含新北投支線）站間票價與乘車時間頁。

資料來自臺北捷運公司在 data.taipei 的公開資料，由 tools/fetch_trtc.py 整理成 tools/data/trtc.json：
票價、距離是官方票價表；乘車時間是官方「相鄰兩站行駛時間」加上中間各站的停站時間，不含候車。
"""
import json
from html import escape
from pathlib import Path

DATA = json.loads((Path(__file__).resolve().parent / 'data' / 'trtc.json').read_text(encoding='utf-8'))
MAIN = DATA['services']['淡水-廣慈/奉天宮']
BRANCH = DATA['services']['北投-新北投']
SHORT = DATA['services']['北投-大安']['stops']   # 北投到大安的區間車
HUB, SPUR = '北投', '新北投'
# 北端（淡水）排前面：標題寫成「淡水到台北車站」這種常見的說法
ORDER = MAIN['stops'] + [SPUR]
IDX = {n: i for i, n in enumerate(MAIN['stops'])}


def fare(a, b):
    return DATA['fares']['|'.join(sorted((a, b)))]


def ride(a, b):
    """同一條主線上 a→b：行駛秒數 + 中間各站停站秒數、站數、經過的站"""
    i, j = IDX[a], IDX[b]
    lo, hi = min(i, j), max(i, j)
    sec = sum(MAIN['run'][lo:hi]) + sum(MAIN['dwell'][lo + 1:hi])
    path = MAIN['stops'][lo:hi + 1]
    return sec, hi - lo, path if i < j else path[::-1]


def trip(a, b):
    """回傳 dict：秒數、站數、經過車站、轉乘、往哪個方向"""
    legs = []
    if SPUR in (a, b):
        other = b if a == SPUR else a
        spur = {'sec': BRANCH['run'][0], 'n': 1, 'path': [SPUR, HUB] if a == SPUR else [HUB, SPUR], 'line': 'r22a',
                'toward': HUB if a == SPUR else SPUR}
        if other == HUB:
            legs = [spur]
        else:
            sec, n, path = ride(HUB, other) if a == SPUR else ride(other, HUB)
            main = {'sec': sec, 'n': n, 'path': path, 'line': 'r', 'toward': toward(path)}
            legs = [spur, main] if a == SPUR else [main, spur]
    else:
        sec, n, path = ride(a, b)
        legs = [{'sec': sec, 'n': n, 'path': path, 'line': 'r', 'toward': toward(path)}]
    walk = DATA['walk'][HUB] * 60 if len(legs) > 1 else 0
    return {'legs': legs, 'sec': sum(l['sec'] for l in legs) + walk, 'walk': walk,
            'n': sum(l['n'] for l in legs)}


def toward(path):
    """主線列車的終點方向"""
    if IDX[path[-1]] < IDX[path[0]]:
        return '淡水、北投' if path[0] in SHORT and path[-1] in SHORT else '淡水'
    return '廣慈/奉天宮、大安' if path[0] in SHORT and path[-1] in SHORT else '廣慈/奉天宮'


def minutes(sec):
    return max(1, round(sec / 60))


def pairs():
    for i, a in enumerate(ORDER):
        for b in ORDER[i + 1:]:
            yield a, b


def build_fares(page, station_path, station_title, slug, drive, icon, pill, brand, discover):
    paths = []

    def path_of(a, b):
        return f'/metro/fare/{slug(a)}-{slug(b)}/'

    def ordered(a, b):
        """依 ORDER 決定網址與標題的起訖（北端在前）"""
        return (a, b) if ORDER.index(a) < ORDER.index(b) else (b, a)

    updated = DATA['updated']
    src = '、'.join(f'<a href="{s["url"]}">{s["name"]}</a>' for s in DATA['sources'])
    sources = f'<p class="sources">資料來源　臺北捷運公司開放資料（{src}），{updated} 更新。票價與時間以臺北捷運公告為準。</p>'

    def leg_html(leg, first):
        start, end = leg['path'][0], leg['path'][-1]
        line = '新北投支線' if leg['line'] == 'r22a' else '淡水信義線'
        tip = ''
        if leg['line'] == 'r':
            north = IDX[end] < IDX[start]
            if north and IDX[end] < IDX[HUB] <= IDX[start]:
                tip = '往淡水方向有些列車只開到北投，請看車頭顯示「淡水」再上車，或在北投換搭下一班。'
            elif not north and start in SHORT and end not in SHORT:
                tip = '大安是區間車終點。前往大安以東各站，請搭往廣慈/奉天宮的列車。'
        stops = ''.join(f'<li><a href="{station_path(n)}">{n}</a></li>' for n in leg['path'])
        verb = '搭' if first else '轉乘'
        return f'''<li class="leg"><div><strong>在{station_title(start)}{verb}{line}</strong>
          <small>往{leg['toward']}方向・坐 {leg['n']} 站到{station_title(end)}・約 {minutes(leg['sec'])} 分鐘</small></div>
          <ol class="path">{stops}</ol>{f'<p class="tip">{tip}</p>' if tip else ''}</li>'''

    def drive_link(t):
        main = next((l for l in t['legs'] if l['line'] == 'r'), t['legs'][0])
        a, b = main['path'][0], main['path'][-1]
        code = lambda n: 'R22A' if n == SPUR else 'R%02d' % (len(MAIN['stops']) - IDX[n])
        href = drive(main['line'], code(a), code(b))
        classic = ''
        north = set(MAIN['stops'][:IDX[HUB] + 1])   # 淡水到北投，遊戲的經典景觀版
        if len(north & set(main['path'])) >= 2:
            classic = '<a class="more" href="/tamsui/">也可以開經典景觀版：北投到淡水，看關渡大橋和觀音山</a>'
        return f'<a class="action fit" href="{href}">{icon("train")}在遊戲裡開這一段：{a} → {b}</a>{classic}'

    def table_from(a):
        rows = ''
        for b in ORDER:
            if b == a:
                continue
            full, disc, km = fare(a, b)
            t = trip(a, b)
            x, y = ordered(a, b)
            rows += f'<tr><th><a href="{path_of(x, y)}">{b}</a></th><td>{full} 元</td><td>{disc} 元</td><td>約 {minutes(t["sec"])} 分</td></tr>'
        return f'''<table class="fares"><thead><tr><th>到</th><th>全票</th><th>優惠</th><th>時間</th></tr></thead><tbody>{rows}</tbody></table>'''

    for a, b in pairs():
        full, disc, km = fare(a, b)
        t = trip(a, b)
        m = minutes(t['sec'])
        transfer = f'在北投轉乘新北投支線' if t['walk'] else '不用轉乘'
        first = t['legs'][0]
        title = f'{a}到{b}捷運票價{full}元、約{m}分鐘｜怎麼搭'
        desc = (f'台北捷運{a}到{b}：單程票{full}元（敬老、愛心、北北市兒童{disc}元），乘車約{m}分鐘、共{t["n"]}站、{transfer}。'
                f'在{station_title(a)}搭往{first["toward"]}方向列車，{station_title(b)}下車。')
        walk = f'<p class="tip">北投站轉乘步行約 {t["walk"] // 60} 分鐘（官方估計），已算進總時間；不含候車時間。</p>' if t['walk'] else \
            '<p class="tip">時間是列車行駛加上中間各站停站的時間，不含進出站與候車。</p>'
        body = f'''<div class="wrap fare-page" style="--route:#d32946">
      <nav class="crumbs"><a href="/metro/r/">{pill('r')}淡水信義線</a> › <a href="/metro/fare/">票價表</a></nav>
      <h1>{a}到{b}<small>捷運票價與搭乘方式</small></h1>
      <dl class="facts">
        <div><dt>單程票（全票）</dt><dd>{full}<small> 元</small></dd></div>
        <div><dt>敬老・愛心・北北市兒童</dt><dd>{disc}<small> 元</small></dd></div>
        <div><dt>乘車時間</dt><dd>約 {m}<small> 分鐘</small></dd></div>
        <div><dt>站數・轉乘</dt><dd>{t['n']}<small> 站・{'北投轉乘' if t['walk'] else '不用轉乘'}</small></dd></div>
      </dl>
      <p class="intro">從{station_title(a)}到{station_title(b)}的捷運距離 {km:g} 公里，單程票 {full} 元，使用敬老卡、愛心卡、愛心陪伴卡與臺北市、新北市兒童優惠為 {disc} 元。
      回程{b}到{a}的票價相同。</p>
      <section><h2>{icon('route')}怎麼搭</h2><ol class="legs">{''.join(leg_html(l, i == 0) for i, l in enumerate(t['legs']))}</ol>{walk}</section>
      <section class="play">{drive_link(t)}</section>
      {discover.fare(t)}
      <div class="twin"><section><h2>{icon('map')}從{a}出發到其他站</h2>{table_from(a)}</section>
      <section><h2>{icon('map')}從{b}出發到其他站</h2>{table_from(b)}</section></div>
      {sources}</div>'''
        path = path_of(a, b)
        page(path, title, desc, body, [('淡水信義線', '/metro/r/'), ('票價表', '/metro/fare/'), (f'{a}到{b}', path)],
             {'@type': 'WebPage', 'name': f'{a}到{b}捷運票價與乘車時間', 'dateModified': updated})
        paths.append(path)

    # 總表：每一站出發到各站的全票票價
    head = ''.join(f'<th scope="col"><span>{n}</span></th>' for n in ORDER)
    rows = ''
    for a in ORDER:
        cells = ''
        for b in ORDER:
            if a == b:
                cells += '<td class="self">—</td>'
            else:
                x, y = ordered(a, b)
                cells += f'<td><a href="{path_of(x, y)}" title="{a}到{b}">{fare(a, b)[0]}</a></td>'
        rows += f'<tr id="from-{slug(a)}"><th scope="row"><a href="{station_path(a)}">{a}</a></th>{cells}</tr>'
    lists = ''.join(f'<details><summary>從{a}出發</summary>{table_from(a)}</details>' for a in ORDER)
    body = f'''<div class="wrap fare-page" style="--route:#d32946">
      <nav class="crumbs"><a href="/metro/r/">{pill('r')}淡水信義線</a></nav>
      <h1>淡水信義線票價表<small>含新北投支線・{len(ORDER)} 站</small></h1>
      <p class="intro">點表格裡的金額，可以看那一段的搭法、優惠票價與乘車時間。表格是單程票全票票價，單位是元。</p>
      <div class="matrix"><table><thead><tr><th></th>{head}</tr></thead><tbody>{rows}</tbody></table></div>
      <section><h2>{icon('route')}依出發站查詢</h2>{lists}</section>
      {discover.line('r')}
      {sources}</div>'''
    page('/metro/fare/', '淡水信義線捷運票價表與乘車時間（含新北投）',
         f'台北捷運淡水信義線與新北投支線 {len(ORDER)} 站的站間票價、敬老愛心與兒童優惠票價、乘車時間與搭乘方式，資料來自臺北捷運公司開放資料。',
         body, [('淡水信義線', '/metro/r/'), ('票價表', '/metro/fare/')],
         {'@type': 'WebPage', 'name': '淡水信義線票價表', 'dateModified': updated})
    return paths
