"""下載臺北捷運公開資料（data.taipei，政府資料開放授權條款），整理成 tools/data/trtc.json。

票價或時刻調整後重新執行，再跑 build_pages.py：

    python3 tools/fetch_trtc.py && python3 tools/build_pages.py
"""
import csv, io, json, datetime, urllib.request
from pathlib import Path

BASE = 'https://data.taipei/api/dataset/'
SRC = {
    'fare': ('臺北捷運系統票價', 'https://data.gov.tw/dataset/128418',
             BASE + '4acb4911-0360-4063-808d-fcee629508b3/resource/893c2f2a-dcfd-407b-b871-394a14105532/download'),
    'time': ('臺北捷運系統相鄰兩站間之行駛時間、停靠站時間', 'https://data.gov.tw/dataset/128420',
             BASE + '513e97fe-6a98-4a0d-b7dc-11122c8638d4/resource/c32998fa-c9b2-4324-9016-e19fbe0815f1/download'),
    'walk': ('臺北捷運轉乘車站轉乘步行時間', 'https://data.gov.tw/dataset/128417',
             BASE + '782c2b71-8f5a-4575-9bf2-e86999be2863/resource/14fd1af0-dc2b-4174-87d4-fcb9de783496/download'),
}
ENDS = ('臺北捷運車站首末班車時刻', 'https://data.gov.tw/dataset/131735',
        BASE + '58e8be7e-3c77-4222-9d8c-26003c2a2cab/resource/c3e1e320-0e29-4521-9ca7-4163190edee1/download')


def rows(url):
    raw = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'train-sim-build'}), timeout=60).read()
    for enc in ('utf-8-sig', 'cp950'):
        try:
            text = raw.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    return list(csv.reader(io.StringIO(text)))[1:]


def bare(name):
    """「捷運台北車站」「捷運北投站」→ 票價表用的站名"""
    name = name.removeprefix('捷運')
    return name if name.endswith('車站') else name.removesuffix('站')


def first_last():
    """每站往每個終點的首班與末班：{'R10|R28': ['06:00', '00:36']}，和資料裡最新的更新日。"""
    out, days = {}, []
    for r in rows(ENDS[2]):
        _, _, code, _, end, _, first, last, week, day = [v.strip("'") for v in r]
        assert week == '{,1,1,1,1,1,1,1,1}', r   # 目前每天相同；哪天分平假日，這裡和頁面都要改
        # 小碧潭支線兩列的車站寫成終點自己：往七張的車從小碧潭開，往小碧潭的車從七張開
        if code == end:
            code = {'G03': 'G03A', 'G03A': 'G03'}[end]
        assert f'{code}|{end}' not in out, r
        out[f'{code}|{end}'] = [first, last]
        days.append(day)
    return out, datetime.datetime.strptime(max(days), '%Y%m%d').date().isoformat()


def main():
    fares = {}
    for a, b, full, disc, km in rows(SRC['fare'][2]):
        if a < b:
            fares[f'{a}|{b}'] = [int(full), int(disc), float(km)]
    # 每個營運區間：站序、相鄰站行駛秒數、各站停站秒數
    services = {}
    for r in rows(SRC['time'][2]):
        _, svc, a, b, run, _, dwell = r[:7]
        s = services.setdefault(svc, {'stops': [bare(a)], 'run': [], 'dwell': []})
        assert s['stops'][-1] == bare(a), r
        s['stops'].append(bare(b)); s['run'].append(int(run)); s['dwell'].append(int(dwell))
    walk = {bare(r[1]): int(r[2]) for r in rows(SRC['walk'][2])}
    ends, day = first_last()
    path = Path(__file__).resolve().parent / 'data' / 'trtc.json'
    old = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}
    same = all(old.get(k) == v for k, v in (('fares', fares), ('services', services), ('walk', walk)))
    out = {'updated': old['updated'] if same else datetime.date.today().isoformat(),   # 內容有變才換日期
           'sources': [{'name': n, 'url': u} for n, u, _ in SRC.values()],
           'fares': fares, 'services': services, 'walk': walk,
           'ends': ends, 'endsUpdated': day, 'endsSource': {'name': ENDS[0], 'url': ENDS[1]}}
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'{len(fares)} fares, {len(services)} services, {len(walk)} transfer stations, {len(ends)} first/last trains -> {path}')


if __name__ == '__main__':
    main()
