"""Real product photographs. No third-party image requests from the visitor's browser."""
from dataclasses import dataclass
from hashlib import sha256
from html import escape
from pathlib import Path
from urllib.parse import quote

import bento_photos_central as central
import bento_photos_north as north
import bento_photos_west as west
from jp_bento_central import DATA as CENTRAL
from jp_bento_north import DATA as NORTH
from jp_bento_west import DATA as WEST
from jp_bento_editorial import MEDIA, MULTI
from tw_bento_dishes import DISHES as TW

TRA_RIGHTS = 'https://www.railway.gov.tw/tra-tip-web/adr/about-public-info-7'
TRA_NAME = '國營臺灣鐵路股份有限公司'
ARCHIVE = {'牛肉どまん中': 'beef', '峠の釜めし': 'kama', 'シウマイ弁当': 'shumai'}
NOTES = {
    '伝承鯵の押寿し': ('舊名「特上鯵の押寿し」', 'Formerly 特上鯵の押寿し', '旧名「特上鯵の押寿し」'),
    '深川めし': ('NRE 大増時期', 'NRE Daimasu edition', 'NRE大増時代'),
    '東海道新幹線弁当': ('改版前菜色', 'Earlier menu', 'リニューアル前'),
}


@dataclass(frozen=True)
class Photo:
    path: str
    name: str
    source: str
    author: str
    rights: str
    license: str
    year: int = 0

    def figure(self, t):
        title = escape(self.name)
        if self.year:
            title += f' · {self.year}'
        action = t('放大照片', 'Enlarge photo', '写真を拡大')
        author = self.author if self.year else t('臺鐵公司', 'Taiwan Railway Corporation', '台湾鉄路会社')
        terms = self.license if self.year else t('開放宣告', 'Use terms', '利用条件')
        link = f'<a href="{escape(self.source)}" target="_blank" rel="noopener noreferrer">{escape(author)}</a>'
        license_link = f'<a href="{self.rights}" rel="license noopener noreferrer" target="_blank">{terms}</a>'
        note = t(*NOTES[self.name]) + ' · ' if self.name in NOTES else ''
        date = f'{self.year} · ' if self.year else ''
        return f'''<figure class="meal-photo">
<a class="magnify" href="{self.path}" aria-label="{action} · {title}"><img alt="{title}" loading="lazy" decoding="async" src="{self.path}">
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg></a>
<figcaption data-original>{note}{date}{link} · {license_link}</figcaption></figure>'''


def commons(name, data, archive=None):
    filename, author, year, code = data[:4]
    source = 'https://commons.wikimedia.org/wiki/File:' + quote(filename)
    if code == 'pd':
        label, rights = 'Public domain', source + '#Licensing'
    elif code == 'zero/1.0':
        label, rights = 'CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'
    else:
        assert code in ('by/2.0', 'by/4.0', 'by-sa/2.0', 'by-sa/2.1/jp', 'by-sa/3.0', 'by-sa/4.0'), code
        label = 'CC ' + code.upper().replace('/', ' ')
        rights = 'https://creativecommons.org/licenses/' + code + '/'
    ref = sha256(filename.encode()).hexdigest()[:12]
    path = f'/art/jp-bento/{archive}.webp' if archive else f'/art/bento-photos/jp-{ref}.webp'
    return Photo(path, name, source, author, rights, label, year)


TAIWAN = {d['source']: Photo('/art/bento-photos/tw-' + d['source'].rsplit('/', 1)[1] + '.webp',
                            d['name'], d['source'], TRA_NAME, TRA_RIGHTS, '網站資料開放宣告') for d in TW}
JAPAN = {}
OFFICIAL = {}
# Both 鶏めし弁当 products and several catalogue URLs repeat. Never match on either field alone.
for group, rows in ((central, CENTRAL + MULTI), (north, NORTH), (west, WEST)):
    names = {row['name'] for row in rows}
    assert len(names) == len(rows) and (group.PHOTOS.keys() | group.OFFICIAL.keys()) <= names
    for row in rows:
        name = row['name']
        key = (name, row['source'])
        assert key not in OFFICIAL
        OFFICIAL[key] = group.OFFICIAL.get(name, row['source'])
        if name in ARCHIVE:
            JAPAN[key] = commons(name, MEDIA[ARCHIVE[name]], ARCHIVE[name])
        elif name in group.PHOTOS:
            JAPAN[key] = commons(name, group.PHOTOS[name])


def guide_photo(row):
    if row['region'] == 'tw':
        return TAIWAN[row['url']]
    matches = [pic for (name, src), pic in JAPAN.items()
               if src == row['url'] and row['name'][2].endswith(name)]
    assert len(matches) == 1, row['id']
    return matches[0]


def assets(version):
    return (f'<link rel="stylesheet" href="/css/bento-photos.css?v={version}">'
            f'<script defer src="/js/bento-photos.js?v={version}"></script>')


def credits(root):
    lines = ['# 鐵路便當實拍', '',
             '照片依各自授權使用，與本站程式碼分開授權。本站只縮小尺寸、轉為 WebP，保留完整畫幅。'
             ' CC BY-SA 照片的網頁版本沿用原作指定的授權。點商品名看來源與原圖。', '',
             f'## 台灣 · © {TRA_NAME}', '',
             f'依臺鐵[網站資料開放宣告]({TRA_RIGHTS})使用各品項的官方照片。'
             '部分列車供應餐與門市餐點共用同一張官方照片。此處引用不代表取得商標授權或臺鐵背書。', '']
    for photos in (TAIWAN, JAPAN):
        if photos is JAPAN:
            lines += ['## 日本 · Wikimedia Commons', '', '以原作檔案頁標示為準。年份為拍攝年份，內容、包裝及商品名稱可能已有變動。', '']
        for pic in photos.values():
            assert (Path(root) / pic.path[1:]).is_file(), pic.path
            date = f' · {pic.year}' if pic.year else ''
            lines.append(f'- [{pic.name}]({pic.source}) · {pic.author}{date} · [{pic.license}]({pic.rights}) · `{pic.path[1:]}`')
        lines.append('')
    return '\n'.join(lines)
