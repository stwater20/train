"""Static, crawlable metro guide. The same ordered services feed the simulator."""
import json
import re
from html import escape
from pathlib import Path
from urllib.parse import urlencode

from metro_data import STATIONS, LINES, NOTES, WALK
from metro_spots import SPOTS
from metro_discover import Discover, HUB
from metro_fares import build_fares, ORDER as FARE_STOPS, DATA as TRTC
from route_choices import SHEET, metro_choices
from metro_map import scripts as map_scripts, timing

VERSION = '2027010450'
SCENE_VERSION = VERSION
GUIDE = {'zh':'北北基捷運・桃園機捷・高雄輕軌導覽', 'en':'Metro & light rail guide', 'ja':'北台湾のMRT・高雄ライトレール案内'}
BY_NAME = {n:[] for n in NOTES}
for key, line in LINES.items():
    for code in line['codes']:
        BY_NAME[STATIONS[code]].append((key, code))
ON_FOOT = {STATIONS[a]:STATIONS[b] for pair in WALK for a,b in (pair,pair[::-1])}


def brand(campaign, content=''):
    params = dict(utm_source='train-game', utm_medium='referral', utm_campaign=campaign)
    if content:
        params['utm_content'] = content
    url = escape('https://sectools.tw/?' + urlencode(params))
    return f'<a class="site-credit" href="{url}" target="_blank" rel="noopener">SecTools.tw</a>'


def slug(name):
    return BY_NAME[name][0][1].lower().replace('/','-')


def station_path(name):
    return f'/metro/station/{slug(name)}/'


def station_title(name):
    return name if name.endswith('車站') else name+'站'


def bright(color):
    """底色太亮，白字看不清楚的路線（黃、橘、天藍），牌子改用深色字。"""
    r, g, b = (int(color[i:i+2], 16)/255 for i in (1, 3, 5))
    lum = sum(w*(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4) for w,v in zip((.2126,.7152,.0722),(r,g,b)))
    return 1.05/(lum+.05) < 3.3


def pill(key, label=None):
    line = LINES[key]
    code = label or line['badge']
    return f'<b class="badge{" dark" if bright(line["color"]) else ""}" style="--route:{line["color"]}">{code}</b>'


DISCOVER = Discover(station_path, pill)


def line_link(key, code=None):
    line = LINES[key]
    status = '（規劃中）' if line['planned'] else ''
    return f'<a class="line-link" href="/metro/{key}/">{pill(key, code)}{line["name"]}{status}</a>'


def drive(key, start, end, **options):
    return '/metro/drive/?'+escape(urlencode(dict(line=key, start=start, end=end, **options)))


def terminals(line):
    if line['loop']:
        return '全環 22.1 公里'
    return STATIONS[line['codes'][0]]+' 至 '+'／'.join(STATIONS[s[-1]] for s in line['services'])


ART = (Path(__file__).resolve().parents[1]/'art/metro.svg').read_text(encoding='utf-8')
HARBOR = '<img class="city" src="/art/kaohsiung.svg" width="960" height="420" alt="">'
GLYPHS = {
    'search':'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5.5 5.5',
    'chevron':'M9 5l7 7-7 7',
    'swap':'M7 20V4L3 8m14-4v16l4-4',
    'map':'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
    'train':'M5 15V6q0-3 3-3h8q3 0 3 3v9q0 3-3 3H8q-3 0-3-3Zm0-4h14M9 18l-3 3m9-3 3 3M9 14h.1m5.9 0h.1M12 4v7',
    'route':'M6 18h11a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h11M6 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM22 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    'info':'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM12 11v5m0-9v.2',
    'star':'M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z',
    'ticket':'M4 7h16v3.2a2 2 0 0 0 0 3.6V17H4v-3.2a2 2 0 0 0 0-3.6zM14 7v10',
    'plus':'M12 5v14M5 12h14','minus':'M5 12h14','fit':'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5','full':'M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7',
    'walk':'M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM4 12l3-4 5-1 4 5h4M12 7l-2 7 5 3 1 5m-7-6-4 6',
}


def icon(name):
    return f'<svg aria-hidden="true" class="ico i-{name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="{GLYPHS[name]}"/></svg>'


def chooser(key):
    line = LINES[key]
    rows,tabs = '', ''
    for i,service in enumerate(line['services']):
        start, end = service[0], service[-1]
        controls = ''
        if line['loop']:
            end = start
            controls = '''<div class="loop-dir" role="group" aria-label="行車方向">
              <label><input type="radio" name="dir" value="cw" checked><span>順行</span><small></small></label>
              <label><input type="radio" name="dir" value="ccw"><span>逆行</span><small></small></label>
            </div><p>同站出發與抵達可繞行一圈。</p>'''
        if len(line['services'])>1:
            tabs += f'<button type="button" data-service="{i}" aria-pressed="{str(i==0).lower()}">{STATIONS[end]}端</button>'
        options = ''.join(f'<option value="{code}">{code}　{STATIONS[code]}</option>' for code in service)
        dest = options.replace(f'value="{end}"', f'value="{end}" selected')
        rows += f'''<form action="/metro/drive/" class="choose">
        <input type="hidden" name="line" value="{key}">
        <div class="ports">
          <label><span>起點</span><select name="start">{options}</select>{icon('chevron')}</label>
          <button type="button" class="swap" aria-label="對調起點與終點" title="對調起點與終點">{icon('swap')}</button>
          <label><span>終點</span><select name="end">{dest}</select>{icon('chevron')}</label>
        </div>
        {controls}<div class="fare"><output aria-live="polite">{'環行一圈' if line['loop'] else f'行駛 {len(service)-1} 站'}</output><span>駕駛・乘客視角</span></div>
        <button class="action">{'規劃路段模擬試駕' if line['planned'] else '前往駕駛室'}</button></form>'''
    return f'''<aside class="panel" id="ride"><h2>{icon('train')}選擇駕駛區間</h2>
      <div class="branches" hidden>{tabs}</div>{rows}
      <p>場景、站距與行車時間為遊戲設定。</p></aside>'''


def sources(keys):
    links = {}
    for k in keys:
        links.setdefault(LINES[k]['source'][0], {}).setdefault(LINES[k]['source'][1], []).append(k)
    rows = ''
    for name,urls in links.items():
        if len(urls)==1:
            rows += f'<li><a href="{next(iter(urls))}">{name}</a></li>'
        else:
            rows += f'<li><span>{name}</span>'+''.join(f'<a href="{url}">{LINES[ks[0]]["name"]}</a>' for url,ks in urls.items())+'</li>'
    if LINES['c']['source'][0] in links:
        rows += '<li><a href="https://www.krtc.com.tw/KLRT/time_between_train">高雄輕軌站間行駛時間</a></li>'
    return f'<div class="sources"><span>路網資料</span><ul>{rows}</ul></div>'


def lookup():
    return f'''<div class="lookup" hidden><label>{icon('search')}
    <input id="lookup" type="search" aria-label="搜尋站名、站碼、路線或景點" autocomplete="off" placeholder="站名、站碼、路線或景點" aria-controls="results">
    <kbd>/</kbd></label><div id="results" hidden></div></div>'''


def planner(origin=''):
    """起訖查詢。車站清單、時間與票價由 js/metro-guide.js 帶入。首頁點車站就會查，不放查詢鈕。"""
    start = f'data-origin="{origin}"' if origin else 'data-hub'
    field = 'type="text" role="combobox" autocomplete="off" autocapitalize="off" spellcheck="false" aria-autocomplete="list" aria-expanded="false" aria-controls="choices"'
    submit = '<button class="action">查詢搭法</button>' if origin else '<button class="unseen" tabindex="-1">查詢搭法</button>'
    goal = '輸入站名或站碼' if origin else '點地圖或輸入站名'
    return f'''<form id="planner" class="plan" {start}><div class="ports">
        <label><span>起點</span><input id="origin" {field} placeholder="輸入站名或站碼"></label>
        <label><span>終點</span><input id="destination" {field} placeholder="{goal}"></label>
        <button type="button" class="swap" aria-label="對調起點與終點" title="對調起點與終點">{icon('swap')}</button></div>
        <ul id="choices" role="listbox" aria-label="車站清單" hidden></ul>
        <div class="hints" role="group" aria-label="快速選擇" hidden></div>
        {submit}</form>'''


def postcard(name):
    spot = SPOTS[name]
    return f'''<a href="{station_path(name)}"><img src="/art/stops/{spot['art']}.svg" width="320" height="240" alt="" loading="lazy">
        <span><small>{BY_NAME[name][0][1]}　{station_title(name)}</small><strong>{spot['title']}</strong></span></a>'''


def line_row():
    """圖下緣的路線。沒有 JS 時就是路線頁的連結，有 JS 時改成在圖上標出來。"""
    # Make both networks reachable without horizontally scrolling the phone shelf.
    order = ['br','r','c']+[key for key in LINES if key not in ('br','r','c')]
    cards = ''.join(f'<a class="line-card" data-line="{k}" href="/metro/{k}/">{pill(k)}<b>{LINES[k]["name"]}</b></a>' for k in order)
    return f'<nav class="line-row" aria-label="捷運路線"><div class="line-shelf">{cards}</div></nav>'


ATLAS_LOAD = """<div class="atlas-load" hidden>
          <div aria-hidden="true"><img src="/icons/rail-loader.svg" width="72" height="24" alt=""></div>
          <span role="status"></span><button type="button" hidden></button>
        </div>
        <script>
        // Keep this independent of the routing data, so a failed script can be retried.
        (() => {
          const panel=document.querySelector('.atlas-load'),label=panel.querySelector('span'),retry=panel.querySelector('button');
          const words={
            en:['Loading the metro map','The map is taking longer than usual.','Could not load the map.','Reload'],
            ja:['路線図を読み込み中','読み込みに時間がかかっています','路線図を読み込めませんでした','再読み込み']
          }[document.documentElement.lang]||['正在載入捷運路網圖','地圖載入時間較長，請稍候。','捷運路網圖載入失敗。','重新載入'];
          label.textContent=words[0];panel.hidden=false;
          retry.textContent=words[3];retry.onclick=()=>location.reload();
          function warn(i){
            if(panel.hidden)return;
            label.textContent=words[i];retry.hidden=false;
          }
          const slow=setTimeout(()=>warn(1),8000);
          // All data and the map are deferred scripts, ready before this event.
          document.addEventListener('DOMContentLoaded',()=>{clearTimeout(slow);warn(2);},{once:true});
        })();
        </script>"""


def atlas():
    """整個第一畫面：路網圖鋪滿，左上是起訖與結果，下緣是路線。圖由 js/metro-atlas.js 畫。"""
    tool = lambda name,label,glyph,extra='': f'<button type="button" data-zoom="{name}" aria-label="{label}" title="{label}"{extra}>{icon(glyph)}</button>'
    return f'''<section class="chart" id="map">
      <div class="desk"><h1>捷運路線圖與票價</h1><p>點一個車站，看怎麼去、多少錢、末班車幾點。</p>{planner()}
      <div id="itinerary" aria-live="polite"></div></div>
      <div class="atlas" tabindex="0" role="group" aria-label="捷運路網圖，方向鍵移動、加減鍵縮放">
        <svg></svg>
        {ATLAS_LOAD}
        <div class="atlas-count" hidden><div role="group" aria-label="站上的數字"><button type="button" data-count="fare">票價</button><button type="button" data-count="time">時間</button></div><p></p></div>
        <div class="atlas-tools">{tool('in','放大','plus')}{tool('out','縮小','minus')}{tool('all','顯示全圖','fit')}{tool('full','全螢幕','full',' aria-pressed="false"')}</div>
        <p class="atlas-tip" aria-hidden="true"></p></div>
      {line_row()}</section>'''


def line_list():
    rows = ''
    for key,line in LINES.items():
        tag = '規劃中' if line['planned'] else line['alias']
        whole = line['services'][0]
        rows += f'''<li><a href="/metro/{key}/">{pill(key)}<span><strong>{line['name']}</strong><small>{tag}</small><em>{terminals(line)}</em></span>
        <span>{len(line['codes'])} 站</span></a><a class="start" href="{drive(key, whole[0], whole[0] if line['loop'] else whole[-1])}">{icon('train')}{'試駕' if line['planned'] else '開車'}</a></li>'''
    return f'<ul class="line-list">{rows}</ul>'


def hub():
    return f'''{atlas()}{metro_choices()}
      <section class="wrap" id="lines"><div class="headrow"><h2>{icon('route')}路線一覽</h2></div>{line_list()}
      <aside class="note">{icon('info')}<span>基隆捷運第一階段尚未通車，僅提供規劃資料與模擬試駕。實際班次、票價與營運異動請查閱各營運單位公告。</span></aside></section>
      <section class="wrap" id="discover"><div class="headrow"><h2>搭捷運出遊</h2></div>
      <p class="walk-lead">{HUB[0]}</p><div class="outings">
      {''.join(postcard(n) for n in ('木柵','劍潭','淡水漁人碼頭','東門','龍山寺','機場第二航廈'))}</div></section>
      <section class="wrap" id="about-map"><div class="headrow"><h2>{icon('ticket')}票價與時間怎麼來的</h2><a class="more" href="/metro/fare/">淡水信義線票價表與乘車時間</a></div>
      <p class="fine">台北捷運票價為全票單程，時間含行車、停站與轉乘步行，不含候車。環狀線與高雄輕軌只列時間。機場捷運、淡海與安坑輕軌、三鶯線只列站數，請查各營運單位。</p>
      <p class="fine">示意圖，站距與方位未按比例。灰色虛線是站外步行，基隆捷運尚在規劃。</p>
      {sources(LINES)}</section>'''


TIMED = timing(slug)['rides']   # 有官方逐站時間的路線
ENDED = timing(slug)['ends']    # 有官方首末班時刻的路線


def line_nav(key):
    """路線頁上方的切換列"""
    links = ''.join(f'<a href="/metro/{k}/"{" aria-current=page" if k==key else ""}>{pill(k)}<span>{line["name"]}</span></a>' for k,line in LINES.items())
    return f'<nav class="line-nav" aria-label="切換路線"><div class="wrap">{links}</div></nav>'


def track_row(key,code):
    name=STATIONS[code]
    links=''.join(line_link(k) for k,c in BY_NAME[name] if k!=key)
    if name in ON_FOOT:
        other=ON_FOOT[name]
        links+=f'<a class="walk" href="{station_path(other)}">{icon("walk")}{other}</a>'
    place = SPOTS.get(name, {}).get('place')
    tip = f'<span class="nearby">{place}</span>' if place and not links and not LINES[key]['planned'] and name not in place else ''
    eta = '<span class="eta"></span>' if key in TIMED else ''
    return f'''<li data-code="{code}"><a class="stop" href="{station_path(name)}#{key}"><small>{code}</small><span>{name}{tip}</span></a>
          <span class="links">{links}</span>{eta}</li>'''


TIME_NOTE = '<p class="fine">時間含行車與停站，不含候車；票價為全票單程。資料來自臺北捷運公司開放資料，環狀線的票價請查新北捷運。</p>'


def line_page(key):
    line=LINES[key]
    tracks=''
    services=line['services']
    common=0
    if len(services)>1:
        for a,b in zip(*services):
            if a!=b:
                break
            common+=1
        tracks='<h3>共線區間</h3><ol>'+''.join(track_row(key,c) for c in services[0][:common])+'</ol>'
    for service in services:
        if common:
            tracks+=f'<h3>從{STATIONS[service[common-1]]}往{STATIONS[service[-1]]}</h3>'
        tracks+='<ol>'+''.join(track_row(key,c) for c in service[common:])+'</ol>'
    classic={'a':('airport','長庚醫院 至 機場第一航廈'),'r':('tamsui','北投 至 淡水')}.get(key)
    extra=f'<a href="/metro/?line={key}#map">{icon("map")}<span>在路網圖上看</span></a>'
    if classic:
        extra+=f'<a href="/{classic[0]}/">{icon("train")}<span>經典景觀版　{classic[1]}</span></a>'
    if key in ('r','r22a'):
        extra+=f'<a href="/metro/fare/">{icon("ticket")}<span>淡水信義線票價表與乘車時間</span></a>'
    extra+=f'<a href="#discover">{icon("walk")}<span>{"規劃路線看點" if line["planned"] else "特色車站"}</span></a>'
    quick=''
    if key=='c':
        for label,start,end in [('港灣段','C8','C14'),('美術館段','C20','C22')]:
            quick+=f'<a href="{drive(key,start,end,dir="cw")}">{icon("train")}<span>{label}</span><b>{start} → {end}</b></a>'
        quick=f'<div class="loop-rides">{quick}</div>'
    time_note='<p class="fine">行車時間依高雄捷運公司站間行駛時間加總，不含候車。</p>' if key=='c' else TIME_NOTE
    origins=''
    if key in TIMED:
        options=''.join(f'<option value="{c}">{STATIONS[c]}</option>' for c in line['codes'])
        origins=f'<label id="origins" data-line="{key}" hidden><span>出發站</span><select>{options}</select>{icon("chevron")}</label>'
    return f'''<div style="--route:{line['color']}"><section class="line-hero">
      <div class="scene">{HARBOR if key=="c" else ART}</div>
      <div class="wrap"><div class="kicker">{line['source'][0]}　/　{line['alias']}</div>
      <div class="heading">{pill(key)}<h1>{line['name']}</h1></div>
      <div class="terminals">{terminals(line)}</div>
      <div class="jump"><a href="#stations">{icon('route')} 全線 {len(line['codes'])} 站</a>
      <a href="#ride">{icon('train')} 區間駕駛</a></div></div></section>{line_nav(key)}
      <div class="wrap split"><article>
      <p class="intro">{line['intro']}</p>{quick}<div class="note">{icon('info')}<span>{line['tip']}</span></div><div class="ways">{extra}</div></article>
      {chooser(key)}
      <div><section class="track" id="stations"><div class="headrow"><h2>{'規劃站序' if line['planned'] else '沿線車站'}</h2>
      {origins or '<small>選擇站名查看轉乘與周邊</small>'}</div>{tracks}{time_note if origins else ''}{sources([key])}</section>{DISCOVER.line(key)}</div></div></div>'''


ENDS_NOTE = f'''<p class="fine">首末班車取自<a href="{TRTC['endsSource']['url']}">臺北捷運公司開放資料</a>（{TRTC['endsUpdated']} 更新），跨年夜等加班日以官方公告為準。</p>
      '''


def bounds(key,code):
    """這一站往每個終點的車：[(終點站碼, 首班, 末班)]，沒有開放資料的路線是空的。"""
    ends=dict.fromkeys(e for s in LINES[key]['services'] if code in s for e in (s[-1],s[0]) if e!=code)
    return [(e,*TRTC['ends'][f'{code}|{e}']) for e in ends if f'{code}|{e}' in TRTC['ends']]


def last_words(active):
    """搜尋結果摘要裡的末班車"""
    rows=[f'往{STATIONS[e]} {last}' for k,c in active for e,first,last in bounds(k,c)]
    return '末班車'+'、'.join(rows)+'。' if rows else ''


def last_trains(key,code,end):
    """往 end 方向的首末班車；沒有開放資料的路線寫明去哪裡查，不自己猜。"""
    if f'{code}|{end}' in TRTC['ends']:
        first,last=TRTC['ends'][f'{code}|{end}']
        minutes=[int(t[:2])*60+int(t[3:])+(1440 if int(t[:2])<4 else 0) for t in (first,last)]
        return f'<p class="ends" data-key="{key}" data-first="{minutes[0]}" data-last="{minutes[1]}"><span>首班 {first}</span><b>末班 {last}</b></p>'
    return ''


def directions(key,code):
    line=LINES[key]
    links={}
    for service in line['services']:
        if code not in service:
            continue
        i=service.index(code)
        if line['loop']:
            for step,direction,label in [(1,'cw','順行'),(-1,'ccw','逆行')]:
                near=STATIONS[service[(i+step)%len(service)]]
                links[label]=f'''<div class="direction"><div><strong>{label}</strong>
                  <small>下一站 <a href="{station_path(near)}#{key}">{near}</a></small></div>
                  <a class="start" href="{drive(key,code,code,dir=direction)}">{icon('train')}環行一圈</a></div>'''
            continue
        for path in (service[i:],service[:i+1][::-1]):
            if len(path)<2:
                continue
            near,end=STATIONS[path[1]],STATIONS[path[-1]]
            text='試駕' if line['planned'] else '開這段'
            links[end]=f'''<div class="direction"><div><strong>往{end}</strong>
             <small>下一站 <a href="{station_path(near)}#{key}">{near}</a> · 距終點 {len(path)-1} 站</small>{last_trains(key,code,path[-1])}</div>
             <a class="start" href="{drive(key,code,path[-1])}">{icon('train')}{text}</a></div>'''
    status='（規劃中）' if line['planned'] else ''
    ask='' if line['planned'] or 'class="ends"' in ''.join(links.values()) else f'<p class="ask">首末班車時間請查<a href="{line["source"][1]}">{line["source"][0]}</a></p>'
    return f'''<section class="directions" id="line-{key}" style="--route:{line['color']}">
      <div class="headrow"><h2>{pill(key)}{line['name']}{status}</h2>
      <a href="/metro/{key}/">全線站序</a></div>
      {''.join(links.values())}{ask}<div class="note">{icon('info')}<span>{line['tip']}</span></div></section>'''


def neighbor(key,code,step):
    near={}
    for service in LINES[key]['services']:
        if code not in service:
            continue
        i=service.index(code)+step
        if LINES[key]['loop']:
            i%=len(service)
        if 0<=i<len(service):
            c=service[i]
            near[c]=STATIONS[c]
    return ''.join(f'<a href="{station_path(n)}#{key}"><small>{c}</small><b>{n}</b></a>' for c,n in near.items())


def feature(name):
    if name not in SPOTS:
        return f'<p class="intro">{NOTES[name]}</p>'
    spot = SPOTS[name]
    query = spot['place'] or ('捷運' + station_title(name))
    url = 'https://www.google.com/maps/search/?' + urlencode(dict(api=1, query='台灣 ' + query))
    return f'''<div class="local">
      <img src="/art/stops/{spot['art']}.svg" width="320" height="240" alt="">
      <div><small>本站特色</small><h2>{spot['title']}</h2></div>
      <p class="intro">{NOTES[name]}</p>
      <a href="{escape(url)}" target="_blank" rel="noopener">在地圖上看{spot['place'] or '車站周邊'}</a></div>'''


def station_page(name):
    pairs=BY_NAME[name]
    planned=all(LINES[k]['planned'] for k,c in pairs)
    ways=f'<button type="button" id="keep" data-station="{slug(name)}" aria-pressed="false" hidden>{icon("star")}<span>收藏車站</span></button>'
    ways+=f'<a href="/metro/?at={slug(name)}#map">{icon("map")}<span>在路網圖上看</span></a>'
    if name in ON_FOOT:
        other=ON_FOOT[name]
        ways+=f'<a href="{station_path(other)}">{icon("walk")}<span>步行至{station_title(other)}</span></a>'
    if name in FARE_STOPS:
        ways+=f'<a href="/metro/fare/#from-{slug(name)}">{icon("ticket")}<span>到淡水信義線各站的票價</span></a>'
    ways+=f'<a href="#discover">{icon("walk")}<span>{"規劃路線看點" if planned else "同線特色站"}</span></a>'
    tabs,neighbors='',''
    for i,(k,code) in enumerate(pairs):
        line=LINES[k]
        status='（規劃中）' if line['planned'] else ''
        short={'a':'機捷','sb':'規劃中','r':'紅線','bl':'藍線','br':'棕線'}.get(k,line['name'])
        tabs+=f'''<a data-line="{k}" href="#line-{k}" style="--route:{line['color']}" aria-current="{str(i==0).lower()}">{pill(k,code)}<span class="long">{line['name']}{status}</span><span class="short">{short}</span></a>'''
        neighbors+=f'''<div class="adjacent" data-near="{k}"{(' hidden' if i else '')}>
          <div>{neighbor(k,code,-1)}</div><div>{neighbor(k,code,1)}</div></div>'''
    plan='' if planned else f'''<aside class="panel"><h2>{icon('route')}查搭法與票價</h2>{planner(name)}<div id="itinerary" aria-live="polite"></div></aside>'''
    key,code=pairs[0]
    return f'''<section class="station-sign" style="--route:{LINES[key]['color']}"><div class="wrap">
      <nav class="line-tabs" aria-label="切換路線">{tabs}</nav>
      <div class="station-face"><h1>{station_title(name)}</h1>{neighbors}</div>
      </div><div class="sign-rail"></div></section>
      <div class="wrap split station-layout"><article>{feature(name)}<div class="ways">{ways}</div></article>{plan}
      <div class="stops">{''.join(directions(k,c) for k,c in pairs)}
      {ENDS_NOTE if any(k in ENDED for k,c in pairs) else ''}<p>模擬遊戲採用縮短的站距與示意場景。實際行程請以官方資訊為準。</p>
      {sources(k for k,c in pairs)}{DISCOVER.station(pairs)}</div></div>'''


def metro_desks(src):
    """Only the three playable metro entrances need these controllers and panels."""
    version = SCENE_VERSION
    shared = 'data|game|main|tour|audio|hud|render3d|passenger|cab-styles|next-step|service|tutorial|logbook|lobby|metro-run'
    src = re.sub(rf'js/(?:{shared})\.js\?v=\d+', rf'\g<0>&amp;desk={version}', src)
    src = src.replace('</head>', f'<link rel="stylesheet" href="css/mrt-desk.css?v={version}">\n</head>')
    tags = ''.join(f'<script src="js/mrt-{name}.js?v={version}"></script>\n'
                   for name in ('controls', 'trtc', 'air-lrt', 'ato', 'desk'))
    return src.replace('<script src="js/data.js?', tags + '<script src="js/data.js?')


def build_metro(root, site, src):
    root = Path(root)
    paths = []

    def write(path, html):
        target = root / path.strip('/') / 'index.html'
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_text(html,encoding='utf-8')

    def page(path, title, desc, body, crumbs, schema):
        paths.append(path)
        crumbs = [('火車駕駛模擬器','/'),('捷運導覽','/metro/')]+crumbs
        extra = ['metro-loop','metro-time'] if 'id="planner"' in body or 'id="origins"' in body else []
        extra += ['metro-map'] if 'id="map"' in body else []
        early = ''.join(f'<script defer src="/js/{name}.js?v={VERSION}"></script>' for name in extra)
        if path == '/metro/':
            early += SHEET
        if 'id="planner"' in body:
            early += f'<link rel="stylesheet" href="/css/route-shelf.css?v={VERSION}"><script defer src="/js/route-shelf.js?v={VERSION}"></script>'
        late = f'<link rel="stylesheet" href="/css/metro-atlas.css?v={VERSION}"><script defer src="/js/metro-atlas.js?v={VERSION}"></script>' if 'id="map"' in body else ''
        trail = {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,
                     'name':label,'item':site+url} for i,(label,url) in enumerate(crumbs)]}
        data = json.dumps({'@context':'https://schema.org','@graph':[trail,{**schema,'url':site+path,'description':desc}]},ensure_ascii=False)
        title = escape(title+'｜火車駕駛模擬器')
        desc = escape(desc)
        write(path,f'''<!doctype html>
<html lang="zh-Hant"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:site_name" content="台灣鐵道">
<link rel="canonical" href="{site}{path}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:url" content="{site}{path}"><meta property="og:type" content="website">
<meta property="og:image" content="{site}/og.jpg"><meta property="og:locale" content="zh_TW">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0b1016"><script>try{{var t=localStorage.getItem("theme")||localStorage.getItem("live-theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.dataset.theme=t;if(t==="light")document.querySelector("meta[name=theme-color]").content="#f4f6f8"}}catch(e){{}}</script>
<link rel="icon" href="/icons/icon.svg"><link rel="stylesheet" href="/css/metro.css?v={VERSION}">
<script type="application/ld+json">{data}</script>
<script defer src="/js/metro-network.js?v={VERSION}"></script>{early}<script defer src="/js/metro-guide.js?v={VERSION}"></script>{late}
</head><body class="guide">
<header><nav class="wrap"><a href="/" class="brand"><img src="/icons/icon.svg" width="31" height="31" alt=""><span>火車駕駛模擬器</span></a>
<a class="section-name" href="/metro/">捷運導覽</a>{'' if path=='/metro/' else lookup()}<button class="theme-btn" id="themeBtn" type="button" aria-label="切換淺色／深色" title="切換淺色／深色"></button></nav></header>
<main>{body}</main>
<footer class="wrap"><a href="/">火車駕駛模擬器</a><a href="/metro/">捷運導覽</a><a href="/live/">列車動態</a><a href="/live/bus/">公車位置</a>{brand('metro', path.strip('/'))}</footer>
</body></html>
''')

    page('/metro/','台北捷運路線圖、票價與乘車時間｜新北捷運、桃園機捷、高雄輕軌',
         '查台北捷運票價、乘車時間與末班車。從台北車站到桃園機場或淡水漁人碼頭，找轉乘站和行車方向。也能查高雄輕軌全環 38 站的站序與時間，選一段模擬駕駛。',
         hub(),[],{'@type':'CollectionPage','name':'捷運路線圖與票價','mainEntity':{'@type':'ItemList','itemListElement':[
             {'@type':'ListItem','position':i+1,'name':line['name'],'url':f'{site}/metro/{key}/'} for i,(key,line) in enumerate(LINES.items())]}})
    for key,line in LINES.items():
        path = f'/metro/{key}/'
        heading = line['name']+'（'+line['alias']+'）'
        if line['source'][0] in ['台北捷運','新北捷運']:
            heading = line['source'][0]+heading
        detail = '規劃站點與模擬試駕' if line['planned'] else '停靠站、特色車站、轉乘與模擬駕駛'
        items = [{'@type':'ListItem','position':i+1,'name':c+' '+STATIONS[c],'url':site+station_path(STATIONS[c])}
                 for i,c in enumerate(line['codes'])]
        page(path,heading+' '+detail,terminals(line)+'。'+line['intro'],line_page(key),[(line['name'],path)],
             {'@type':'ItemList','name':heading,'itemListElement':items})
    for name, pairs in BY_NAME.items():
        path = station_path(name)
        active = [(k,c) for k,c in pairs if not LINES[k]['planned']]
        title = station_title(name)
        lines = '、'.join(LINES[k]['name'] for k,c in active or pairs)
        codes = ' / '.join(dict.fromkeys(c for k,c in active or pairs))
        heading = title+' '+codes+'｜'+lines+(('首末班車與轉乘' if any(k in ENDED for k,c in active) else '行車方向與轉乘') if active else '規劃站點（尚未通車）')
        k = pairs[0][0]
        teaser = SPOTS[name]['title']+'。' if active else ''
        page(path,heading,heading+'。'+last_words(active)+teaser+NOTES[name],station_page(name),[(LINES[k]['name'],f'/metro/{k}/'),(title,path)],
             {'@type':'SubwayStation' if active else 'WebPage','name':title if active else heading,'identifier':codes})

    build_fares(page, station_path, station_title, slug, drive, icon, pill, brand, DISCOVER)

    # Only the guide and metro game load this index. Ignore arbitrary query strings in search engines.
    network = dict(lines={k:{field:line[field] for field in ['name','badge','color','alias','services','tunnel','planned','loop']} | ({'dark':1} if bright(line['color']) else {})
                   for k,line in LINES.items()},stops={c:[name,slug(name)] for c,name in STATIONS.items()},
                   notes=NOTES,spots=SPOTS,walk=WALK)
    (root/'js/metro-network.js').write_text('// Generated by tools/build_pages.py\nconst METRO = '+
             json.dumps(network,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
    map_scripts(root, slug)
    # All three driver editions use the same bilingual physical signage.
    from metro_i18n import english, DATA
    line_names = {}
    for row in (DATA/'metro-lines.txt').read_text().splitlines():
        if row and not row.startswith('#'):
            key, en, *_ = row.split('|')
            line_names[key] = [LINES[key]['name'], en]
    places = {slug(n): [n, en] for n, en in english(root).items()}
    (root/'js/metro-places.js').write_text('// Generated by tools/build_pages.py\nconst metroPlaces = ' +
        json.dumps(places, ensure_ascii=False, separators=(',', ':')) + ';\nconst metroLineNames = ' +
        json.dumps(line_names, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    driver = re.sub(r'<!--SEO-->.*?<!--/SEO-->', '<title>捷運模擬駕駛｜火車駕駛模擬器</title>\n<meta name="robots" content="noindex,follow">',src,flags=re.S)
    driver = re.sub(r'<!--ABOUT-->.*?<!--/ABOUT-->', f'<p class="foot"><a href="/metro/">捷運導覽</a> · {brand("metro-drive")}</p>',driver,flags=re.S)
    driver = driver.replace('id="routeArt" data-line="hualien"', 'id="routeArt" data-line=""')
    driver = driver.replace('</head>',f'<link rel="stylesheet" href="/css/metro.css?v={SCENE_VERSION}">\n</head>')
    driver = re.sub(r'    <a class="rail-source".*?</a>\n', '', driver)
    driver = re.sub(r'<!--RAILMAP-->.*?<!--/RAILMAP-->\n', '', driver, flags=re.S)
    driver = re.sub(r'js/(?:main|render3d|game|passenger|extras|picture-train|taiwan-cabs|vehicle-sources)\.js\?v=\d+', rf'\g<0>&amp;metro={SCENE_VERSION}', driver)
    driver = driver.replace('<!--FORCE-->',f'''
<script src="/js/metro-network.js?v={VERSION}"></script>
<script src="/js/metro-loop.js?v={VERSION}"></script>
<script src="/js/metro-layout.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-levels.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-decks.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-section.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-alignment.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-boarding.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-run.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-places.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-mural.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-gates.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-posters.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-anxin.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-corridor.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-platform.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-kaohsiung.js?v={SCENE_VERSION}"></script>
<script src="/js/metro-scene.js?v={SCENE_VERSION}"></script>''')
    driver = driver.replace('<body>',f'<body>\n<template id="metro-scene">{ART}</template><template id="kaohsiung-scene">{HARBOR}</template>')
    write('/metro/drive/',metro_desks(driver).replace('src="js/','src="/js/').replace('href="css/','href="/css/'))
    assert len(paths)==len(set(paths))
    return paths
