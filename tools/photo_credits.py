"""One set of credit records for static checks and redistribution of the WebP files."""
import re
from pathlib import Path
from html import escape
from i18n import write
from japan_stock import read
from rail_collection import photos

DIRECTORY = 'art/rolling-stock'
TERMS = {
    'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/',
    'Public domain': 'https://creativecommons.org/publicdomain/mark/1.0/',
}
for name in ('by', 'by-sa'):
    for version in ('2.0', '2.5', '3.0', '4.0'):
        TERMS['CC '+name.upper()+' '+version] = f'https://creativecommons.org/licenses/{name}/{version}/'


def inventory(root):
    tw = [dict(p, license='CC '+p['cc'].replace('/', ' ').upper(),
               license_url='https://creativecommons.org/licenses/'+p['cc']+'/') for p in photos(root).values()]
    jp = [p for name in ('train_photos','index_photos') for p in read(name).values()]
    seen = set()
    for p in tw+jp:
        if not all(p.get(key, '').strip() for key in ('title','source','author','license','license_url')):
            raise ValueError(f'Incomplete photo credit for {p["src"]}')
        if (not p['source'].startswith('https://commons.wikimedia.org/wiki/File:') or
                TERMS.get(p['license']) != p['license_url']):
            raise ValueError(f'Unrecognised source or licence for {p["src"]}')
        if p['src'] in seen:
            raise ValueError('Duplicate photo record '+p['src'])
        seen.add(p['src'])
    files = {'/'+f.relative_to(root).as_posix() for f in (Path(root)/DIRECTORY).rglob('*.webp')}
    if files != seen:
        raise ValueError(f'Photos and credit records differ: {files ^ seen}')
    return tw, jp


def render(root):
    def cell(value):
        return re.sub(r'([\[\]|*_])',r'\\\1',escape(value,quote=False))

    lines = [
        '# 列車照片來源與授權 / Train photo credits', '',
        '本目錄照片來自 Wikimedia Commons，已等比例縮放並轉為 WebP，網頁縮圖依版面裁切顯示。'
        '照片與處理後的版本沿用各列所示的授權或公眾領域狀態，專案程式碼的 MIT 授權不涵蓋這些照片。'
        '原圖連結可查閱原始聲明及檔案歷史。', '',
        'Photographs from Wikimedia Commons were resized and converted to WebP. Thumbnails may be cropped for display. '
        'The files retain the individual terms or public domain status below. The software MIT licence excludes these photographs. '
        'See the linked source pages for original notices and file histories.', '',
    ]
    for name,records in zip(('台灣 / Taiwan','日本 / Japan'), inventory(root)):
        lines.extend([f'## {name}', '', '| 檔案 / File | 作品與來源 / Title and source | 署名 / Credit | 條款 / Terms |',
                      '| --- | --- | --- | --- |'])
        for p in sorted(records,key=lambda r:r['src']):
            path=p['src'][len(DIRECTORY)+2:]
            lines.append(f'| [{path}]({path}) | [{cell(p["title"])}](<{p["source"]}>) | {cell(p["author"])} | [{p["license"]}]({p["license_url"]}) |')
        lines.append('')
    return '\n'.join(lines)


def generate(root):
    write(Path(root)/DIRECTORY/'CREDITS.md', render(root))
