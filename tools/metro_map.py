"""捷運路網圖的版面，以及路線規劃用的時間與票價。

路網圖是示意圖，不照比例。每條線寫成一串：站碼，或 @x,y 的轉角。
L 是每站的位置與站名方向（八方位）。站名文字由頁面依語言畫上去，這裡只放座標。
時間、票價、首末班車來自 tools/data/trtc.json（臺北捷運公司開放資料，環狀線也有逐站時間）。
高雄輕軌另依高捷公布的順逆行站間時間表（tools/data/klrt.json）。
沒有逐站時間的路線不放數字，頁面只列站數，不自行估算。
"""
import json
from pathlib import Path

from metro_data import STATIONS, LINES, WALK

DATA = json.loads((Path(__file__).resolve().parent / 'data' / 'trtc.json').read_text(encoding='utf-8'))
KLRT = json.loads((Path(__file__).resolve().parent / 'data' / 'klrt.json').read_text(encoding='utf-8'))


def run(codes, x, y, dx, dy, sides):
    """等距排開的一段車站，站名方向輪流使用 sides。"""
    return {c: (x + dx * i, y + dy * i, sides[i % len(sides)]) for i, c in enumerate(codes.split())}


L = {
    # 淡水信義線
    **run('R28 R27 R26 R25 R24 R23', 300, -90, 70, 0, ['S', 'S']),
    **run('R22 R21 R20 R19 R18 R17 R16 R15 R14', 740, -25, 0, 45, ['E']),
    'R13': (740, 380, 'NE'), 'R12': (740, 430, 'E'), 'R11': (740, 480, 'NE'), 'R10': (740, 580, 'NE'),
    'R09': (740, 660, 'E'), 'R08': (740, 740, 'NE'), 'R07': (860, 740, 'NE'), 'R06': (920, 740, 'S'),
    'R05': (980, 740, 'NE'), 'R04': (1060, 740, 'S'), 'R03': (1145, 740, 'N'), 'R02': (1225, 740, 'S'), 'R01': (1305, 740, 'N'),
    'R22A': (800, -85, 'E'),
    # 松山新店線
    'G19': (1235, 480, 'E'), 'G18': (1155, 480, 'N'), 'G17': (1070, 480, 'S'), 'G16': (980, 480, 'NE'),
    'G15': (860, 480, 'NE'), 'G13': (660, 535, 'W'), 'G12': (660, 660, 'W'), 'G11': (680, 720, 'SW'),
    'G09': (800, 800, 'E'), **run('G08 G07 G06 G05 G04 G03 G02 G01', 840, 840, 40, 40, ['E']), 'G03A': (1000, 1080, 'S'),
    # 中和新蘆線
    'O10': (800, 380, 'S'), 'O09': (860, 425, 'E'), 'O07': (860, 580, 'NE'), 'O04': (745, 855, 'SE'), 'O03': (692, 908, 'SE'),
    'O02': (640, 960, 'NW'), 'O01': (595, 1005, 'W'), 'O12': (670, 380, 'S'), 'O13': (610, 420, 'SE'), 'O14': (555, 475, 'SE'),
    'O15': (500, 530, 'E'), 'O16': (430, 530, 'S'), 'O17': (360, 530, 'NW'), 'O18': (290, 530, 'S'), 'O19': (220, 530, 'N'),
    'O20': (150, 530, 'S'), 'O21': (80, 530, 'N'), **run('O50 O51 O52 O53 O54', 620, 330, -45, -45, ['NE']),
    # 板南線
    'BL13': (800, 580, 'S'), 'BL15': (980, 580, 'NE'), 'BL16': (1060, 580, 'S'), 'BL17': (1132, 580, 'N'), 'BL18': (1200, 580, 'S'),
    'BL19': (1265, 580, 'N'), 'BL20': (1330, 580, 'S'), 'BL21': (1395, 580, 'N'), 'BL22': (1460, 580, 'S'), 'BL23': (1550, 460, 'W'),
    'BL10': (600, 720, 'NW'), 'BL09': (520, 740, 'S'), 'BL08': (440, 740, 'N'), 'BL07': (360, 740, 'NW'),
    **run('BL06 BL05 BL04 BL03 BL02 BL01', 315, 785, -45, 45, ['SE']),
    # 文湖線
    'BR12': (980, 425, 'E'), 'BR13': (980, 375, 'E'), 'BR14': (980, 325, 'E'),
    **run('BR15 BR16 BR17 BR18 BR19 BR20 BR21', 1060, 250, 70, 0, ['N', 'S']), 'BR22': (1550, 320, 'E'), 'BR23': (1550, 390, 'E'),
    'BR08': (980, 800, 'E'), **run('BR07 BR06 BR05 BR04 BR03 BR02 BR01', 1010, 860, 45, 45, ['E']),
    # 環狀線
    'Y20': (360, 400, 'N'), 'Y19': (360, 465, 'E'), 'Y17': (360, 650, 'W'),
    **run('Y15 Y14 Y13 Y12', 420, 800, 45, 45, ['NE']), 'Y10': (705, 1025, 'NE'), 'Y09': (815, 1060, 'N'), 'Y08': (905, 1060, 'N'),
    # 淡海輕軌
    **run('V02 V03 V04 V05', 370, -135, 0, -42, ['E']), **run('V06 V07 V08 V09', 300, -305, -70, 0, ['S', 'N', 'S', 'N']), 'V10': (-5, -305, 'S'), 'V11': (-75, -305, 'N'),
    **run('V28 V27 V26', 60, -255, 0, 42, ['E']),
    # 安坑輕軌
    **run('K08 K07 K06 K05 K04 K03 K02 K01', 800, 1120, -70, 0, ['S', 'N']),
    # 三鶯線
    **run('LB02 LB03 LB04 LB05 LB06 LB07', 10, 1040, -70, 0, ['S', 'N']), **run('LB08 LB09 LB10 LB11 LB12', -430, 975, 0, -45, ['E']),
    # 機場捷運
    **run('A4 A5 A6 A7 A8 A9 A10', 280, 400, -70, 0, ['S', 'N']), 'A11': (-195, 365, 'NE'),
    'A12': (-270, 320, 'N'), 'A13': (-345, 320, 'S'), 'A14a': (-420, 320, 'N'),
    **run('A15 A16 A17 A18 A19 A20 A21 A22', -480, 385, 0, 48, ['E']),
    # 高雄輕軌，獨立於北部路網，順行從東南側的籬仔內出發
    **run('C1 C2 C3 C4', 300, 2355, -90, 0, ['S', 'N', 'N', 'S']),
    **run('C5 C6 C7 C8 C9', -30, 2295, -48, -48, ['W', 'E']),
    **run('C10 C11 C12 C13', -270, 2055, -80, 0, ['N', 'S']),
    **run('C14 C15 C16 C17 C18 C19', -560, 2005, 0, -50, ['E']),
    **run('C20 C21A C21 C22 C23 C24 C25 C26 C27', -490, 1685, 95, 0, ['N', 'S']),
    **run('C28 C29 C30 C31 C32 C33 C34 C35 C36 C37', 350, 1765, 0, 60, ['W']),
    # 基隆捷運（規劃中）
    'SB33': (1640, 460, 'S'), 'SB13/SB34': (1710, 460, 'NW'),
    **run('SB14 SB15 SB16 SB17 SB18 SB19 SB20 SB21 SB22', 1770, 385, 0, -45, ['E']),
}
# 英文站名較長，這幾站換個方向才不會壓到別人
EN = dict(R12='W', O13='NW', G13='E', O17='NE', G02='E17', O09='NE', V28='W', V10='N', LB07='S',
          C28='W20', C29='W22', C30='W18')
AT = {STATIONS[c]: v for c, v in L.items()}

PATHS = {
    'br': ['BR01 BR02 BR03 BR04 BR05 BR06 BR07 @980,830 BR08 BR09 BR10 BR11 BR12 BR13 BR14 @980,290 @1020,250 BR15 BR16 BR17 BR18 BR19 '
           'BR20 BR21 @1510,250 @1550,290 BR22 BR23 BR24'],
    'r': ['R01 R02 R03 R04 R05 R06 R07 R08 R09 R10 R11 R12 R13 R14 R15 R16 R17 R18 R19 R20 R21 R22 @740,-50 @700,-90 R23 R24 R25 R26 R27 R28'],
    'r22a': ['R22 R22A'],
    'g': ['G01 G02 G03 G04 G05 G06 G07 G08 G09 G10 @700,740 G11 @660,700 G12 G13 @660,520 @700,480 G14 G15 G16 G17 G18 G19'],
    'g03a': ['G03 G03A'],
    'o': ['O01 O02 O03 O04 O05 O06 O07 O08 O09 @860,410 @830,380 O10 O11 O12 @650,380 O13 O14 O15 O16 O17 O18 O19 O20 O21',
          'O01 O02 O03 O04 O05 O06 O07 O08 O09 @860,410 @830,380 O10 O11 O12 O50 O51 O52 O53 O54'],
    'bl': ['BL01 BL02 BL03 BL04 BL05 BL06 BL07 BL08 BL09 @580,740 BL10 BL11 BL12 BL13 BL14 BL15 BL16 BL17 BL18 BL19 BL20 BL21 BL22 '
           '@1500,580 @1550,530 BL23'],
    'y': ['Y07 @940,1060 Y08 Y09 @740,1060 Y10 Y11 @580,960 Y12 Y13 Y14 Y15 Y16 Y17 Y18 Y19 Y20'],
    'v': ['V01 V02 V03 V04 V05 @370,-275 @340,-305 V06 V07 V08 V09 V10 V11',
          'V01 V02 V03 V04 V05 @370,-275 @340,-305 V06 V07 V08 V09 @60,-275 V28 V27 V26'],
    'k': ['K01 K02 K03 K04 K05 K06 K07 K08 @845,1120 K09'],
    'lb': ['LB01 @60,1040 LB02 LB03 LB04 LB05 LB06 LB07 @-400,1040 @-430,1010 LB08 LB09 LB10 LB11 LB12'],
    'a': ['A1 @550,580 A2 @370,400 A3 A4 A5 A6 A7 A8 A9 A10 @-160,400 A11 @-240,320 A12 A13 A14a @-450,320 @-480,350 '
          'A15 A16 A17 A18 A19 A20 A21 A22'],
    'c': [' '.join(KLRT['stations'])],
    'sb': ['SB31 @1508,580 @1558,530 SB32 SB33 SB13/SB34 @1730,460 @1770,420 SB14 SB15 SB16 SB17 SB18 SB19 SB20 SB21 SB22'],
}
# 路線代號牌：畫在端點外側
TAGS = {'br': [(1325, 1175)], 'r': [(250, -90), (1392, 740)], 'g': [(1160, 1160), (1290, 510)], 'o': [(572, 1030), (30, 530), (405, 115)],
        'bl': [(55, 1000)], 'y': [(360, 326)], 'v': [(-130, -305), (60, -128)], 'k': [(244, 1120)], 'lb': [(-430, 755)],
        'a': [(-480, 765)], 'sb': [(1770, -20)], 'c': [(-40, 1960)]}


def layout(slug):
    stops = {slug(n): [x, y, side] for n, (x, y, side) in AT.items()}
    paths = {}
    for key, line in LINES.items():
        rows = []
        assert len(PATHS[key]) == len(line['services']), key
        for text, service in zip(PATHS[key], line['services']):
            row = [[int(v) for v in t[1:].split(',')] if t[0] == '@' else t for t in text.split()]
            codes = [t for t in row if isinstance(t, str)]
            assert codes in (service, service[::-1]), (key, codes, service)
            if line.get('loop'):
                row.append(row[0])
            rows.append(row)
        paths[key] = rows
    assert set(AT) == set(STATIONS.values()), set(STATIONS.values()) ^ set(AT)
    return dict(stops=stops, paths=paths, tags=TAGS, en={slug(STATIONS[c]): side for c, side in EN.items()})


def timing(slug):
    """每條線每個直通路徑的行駛與停站秒數（依 services 順序），全票票價壓成一串數字。"""
    ride, dwell = {}, {}
    for s in DATA['services'].values():
        for i, r in enumerate(s['run']):
            a, b = s['stops'][i], s['stops'][i + 1]
            # 全程車排在前面，區間車不覆蓋。同名站在不同線，所以鍵包含相鄰站
            ride.setdefault((a, b), r)
            ride.setdefault((b, a), r)
            if i:
                key = (s['stops'][i - 1], a, b)
                dwell.setdefault(key, s['dwell'][i])
                dwell.setdefault(key[::-1], s['dwell'][i])
    rides = {}
    for key, line in LINES.items():
        rows = []
        for service in line['services']:
            names = [STATIONS[c] for c in service]
            seconds = [ride.get(p) for p in zip(names, names[1:])]
            if line['planned'] or None in seconds:
                break
            rows.append([seconds, [0] + [dwell[t] for t in zip(names, names[1:], names[2:])]])
        else:
            rides[key] = rows
    # 高捷表的第一列是 C1 順行到各站，第一欄是各站逆行到 C1。
    # 保留兩組方向各自的時間，第 i 格都對應站 i 和 i+1 間，最後一格跨 C37/C1。
    assert LINES['c']['services'][0] == list(KLRT['stations'])
    rides['c'] = [[]]
    for direction in ('cw', 'ccw'):
        minutes = KLRT[direction]
        assert len(minutes) == len(KLRT['stations'])+1 and minutes[0] == 0
        seconds = [(b-a)*60 for a,b in zip(minutes, minutes[1:])]
        assert min(seconds) > 0
        rides['c'][0].append(seconds)
    order = sorted({n for k in DATA['fares'] for n in k.split('|')}, key=slug)
    assert set(order) <= set(STATIONS.values())
    fares = ''
    for i, a in enumerate(order):
        for b in order[i + 1:]:
            full, half, _ = DATA['fares']['|'.join(sorted((a, b)))]
            assert full % 5 == 0 and 20 <= full <= 65 and half * 5 == full * 2, (a, b, full, half)
            fares += str(full // 5 - 4)
    return dict(updated=DATA['updated'], klrtUpdated=KLRT['timeUpdated'], klrtURL=KLRT['timeURL'],
                rides=rides, order=[slug(n) for n in order], fares=fares,
                walk={slug(n): m for n, m in DATA['walk'].items()}, ends=ends())


def ends():
    """每條直通路徑各站的首班與末班（分鐘，過了午夜接著算）：[去程首班, 去程末班, 回程首班, 回程末班]。終點是 0。"""
    def at(text):
        h, m = map(int, text.split(':'))
        return h * 60 + m + (1440 if h < 4 else 0)
    out, used = {}, set()
    for key, line in LINES.items():
        rows = []
        for service in line['services']:
            row = []
            for path in (service, service[::-1]):
                keys = [f'{c}|{path[-1]}' for c in path[:-1]]
                if not all(k in DATA['ends'] for k in keys):
                    break
                used |= set(keys)
                first, last = ([at(DATA['ends'][k][i]) for k in keys] + [0] for i in (0, 1))
                assert last[:-1] == sorted(last[:-1]) and all(1410 < t < 1530 for t in last[:-1]), (key, path[-1], last)
                row += [r if path is service else r[::-1] for r in (first, last)]
            if len(row) == 4:
                rows.append(row)
        assert len(rows) in (0, len(line['services'])), key
        if rows:
            out[key] = rows
    assert used == set(DATA['ends']), set(DATA['ends']) - used
    return out


def scripts(root, slug):
    dump = lambda d: json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    head = '// Generated by tools/build_pages.py\n'
    (Path(root) / 'js/metro-map.js').write_text(head + 'const METRO_MAP = ' + dump(layout(slug)) + ';\n', encoding='utf-8')
    (Path(root) / 'js/metro-time.js').write_text(head + 'const METRO_TIME = ' + dump(timing(slug)) + ';\n', encoding='utf-8')
