"""Optional, resumable import. Never invoked by the site build.

Run python3 tools/import_japan_photos.py /path/to/cache [--limit 100]
with curl, cwebp and dwebp installed. The cache directory stores Commons metadata.
Run index_japan_stock.py first to refresh the list of page IDs and lead photos.
Curated photos already on disk take priority. Check licenses and images before publishing.
Use --check alone for offline validation of the archive and the playable fleet.
"""
import argparse
import html
import json
import re
import struct
import subprocess
import time
from pathlib import Path
from urllib.parse import unquote, urlencode

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / 'tools/data/japan_index_photos.json'
DEST = ROOT / 'art/rolling-stock/archive'
AGENT = 'SecToolsRailGuide/1.0 (https://train.sectools.tw/; https://github.com/stwater20/train)'
MAX_BYTES = 68_000_000
# https://wikitech.wikimedia.org/wiki/Robot_policy
# Serial Action API and one standard-size thumbnail at a time.
BATCH = 40
# These family articles use a different line's paint scheme in their lead photo.
PHOTO_OVERRIDES = {
    '26912': 'Series209-500-Keiyo-Line.jpg',
    '43995': 'JRE201_K4_Shiomi_20110611.jpg',
    '1067092': 'JRE_205-KeiyouLine_Commuter_Special_Rapid.jpg',
}
# These Commons sources supersede the article lead or original gallery photo.
# Preserve this selection and the new URL across refreshes and CDN caches.
REPLACEMENTS = {
    '112683': 'M250_Higashi-Totsuka_20030630.jpg',
    '59865': 'TRT-1001-Tokyo-Metro-Museum.jpg',
    '152819': 'JNR_Class_C61_2_Kyoto_Railway_Museum_Roundhouse.jpg',
    'enoden500': '江ノ電_501F_七里ヶ浜ー稲村ヶ崎.jpg',
}

def filename(key):
    return key + ('-v2.webp' if key in REPLACEMENTS else '.webp')

# The lead images show the converted 925-10 and a later Okayama 3000 tram.
OMIT = {'592558', '887612'}
# Spread the initial sample across operators and vehicle families.
FEATURED = re.compile(
    r'^新幹線|^国鉄(?:C(?:11|12|5[56-9]|6[012])|D5[12]|9600|EF(?:58|66|81)|DD51|103|485)[系形]|'
    r'^JR(?:東日本E(?:231|257|259|261|353|65[357]|001)|西日本(?:22[135]|27[13]|28[137]|68[13])|'
    r'東海(?:313|383|HC85)|北海道(?:789|キハ28[13])|四国(?:8000|8600|2700)|九州(?:787|883|885|813))[系形]|'
    r'^(?:近鉄(?:80000|50000|21000)|小田急50000|東武100|京成AE100|名鉄2000|阪急9300|阪神9300|'
    r'東急2020|西武001|京阪8000|京王9000|南海50000|相鉄20000|京急1500|叡山電鉄900)[系形]|'
    r'^(?:東京メトロ(?:1000|2000)|東京都交通局(?:5500|9000)|東京地下鉄道1000|函館市交通局9600|'
    r'広島電鉄(?:5000|650)|長崎電気軌道3000|熊本市交通局9700|札幌市交通局A1200)[系形]'
)
SKIP = re.compile(r'^(?:JR東日本E23[35]系|新幹線N700S系|江ノ島電鉄(?:10|300|500|1000)形|京急(?:1000|2100|600|800)形)電車(?:$| )')
SOURCE = 'https://commons.wikimedia.org/wiki/File:'
CC_URL = re.compile(r'https://creativecommons\.org/(?:licenses/by(?:-sa)?|publicdomain/(?:zero|mark))/[\w./-]+')


def read(path):
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}


def save(path, data):
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    tmp.replace(path)


def fetch(url):
    # No redirects, credentials, cookies or URLs outside the fixed Wikimedia endpoints.
    res = subprocess.run(['curl', '-q', '--globoff', '-sS', '--compressed', '--limit-rate', '1100K',
                          '--max-time', '25', '-A', AGENT, '-D', '/dev/stderr', '-w', '%{http_code}', url],
                         capture_output=True)
    status = res.stdout[-3:]
    if status in (b'404', b'400'):
        return b''
    if res.returncode or status != b'200':
        retry = re.search(rb'(?im)^retry-after:\s*([^\r\n]+)', res.stderr)
        wait = retry.group(1).decode() if retry else 'unspecified'
        raise RuntimeError(f'HTTP {status!r}, stopped. Retry-After: {wait}.')
    return res.stdout[:-3]


def commons(names):
    params = dict(action='query', format='json', formatversion=2,
                  titles='|'.join('File:' + name for name in names),
                  prop='imageinfo', iiprop='url|extmetadata|size', iiurlwidth=500,
                  iiextmetadatafilter='ObjectName|Artist|Attribution|LicenseShortName|LicenseUrl|License|Restrictions')
    started = time.monotonic()
    result = json.loads(fetch('https://commons.wikimedia.org/w/api.php?' + urlencode(params)))
    time.sleep(5 if time.monotonic() - started > 1 else .5)
    if 'query' not in result or 'continue' in result:
        raise RuntimeError('Partial Commons response, stopped.')
    return {p['title'][5:].replace(' ', '_'): p['imageinfo'][0]
            for p in result['query']['pages'] if p.get('imageinfo')}


def author_credit(text):
    """Discard navigation and camera-template text while keeping co-author credits."""
    text = re.sub(r'^(?:ja:)?(?:User|user|利用者):|^I, |^The original uploader was ', '', text)
    text = re.sub(r' This photo was taken with .+$', '', text)
    text = re.sub(r'(?:\(talk / Contributions\))? at (?:the )?Japanese(?: language)? Wikipedia\.?$', '', text)
    return text.replace(' at Japanese Wikipedia aka ja:user:', ' / ').replace('ja:User:', '')


def photo(info, key):
    fields = info.get('extmetadata', {})

    def plain(name):
        value = fields.get(name, {}).get('value', '')
        return ' '.join(html.unescape(re.sub('<[^>]+>', '', value)).split())

    title = plain('ObjectName')
    author = plain('Attribution') or author_credit(plain('Artist'))
    source = info.get('descriptionurl', '').split('?')[0]
    license_name = plain('LicenseShortName')
    license_url = plain('LicenseUrl').replace('http://', 'https://')
    # Public-domain claims and extra restrictions require individual review.
    if 'Restrictions' not in fields or plain('Restrictions') or license_name == 'Public domain':
        return None
    if not (title and author and len(author) <= 120 and not re.search('[<>]', author)
            and source.startswith(SOURCE)
            and re.fullmatch(r'CC BY(?:-SA)? \d\.\d(?: [A-Z]{2})?|CC0', license_name)
            and CC_URL.fullmatch(license_url)):
        return None
    return dict(src='/art/rolling-stock/archive/'+filename(key), title=title, author=author,
                source=source, license=license_name, license_url=license_url, y=55)


def thumbnail(info, large=False):
    url = info.get('thumburl', '')
    if not re.match(r'^https://(?:thumb|upload)\.wikimedia\.org/wikipedia/commons/thumb/', url):
        return None
    if info.get('thumbheight', 0) > 520 or info.get('thumbwidth', 0) != 500:
        return None
    width = 960 if large else 400
    if large:
        url = url.replace('/500px-', '/960px-')
    time.sleep(2)
    image = fetch(url)
    if not image.startswith(b'\xff\xd8'):
        return None
    encoded = subprocess.run(['cwebp', '-quiet', '-q', '83' if large else '74',
                              '-resize', str(width), '0',
                              '-o', '-', '--', '-'], input=image, capture_output=True)
    if encoded.returncode or encoded.stdout[8:12] != b'WEBP':
        raise RuntimeError('cwebp failed: ' + encoded.stderr.decode()[:120])
    return encoded.stdout


def dimensions(image):
    """Decode the WebP, then read the actual display size from its decoded header."""
    bmp = subprocess.run(['dwebp', '-quiet', '-bmp', '-o', '-', '--', '-'],
                         input=image, capture_output=True, check=True).stdout
    width, height = struct.unpack_from('<ii', bmp, 18)
    return dict(width=width, height=abs(height))


def validate(catalog, stock):
    """Check attribution, article association and local files without network access."""
    fleet = read(INDEX.with_name('japan_train_photos.json'))
    profiles = set(read(INDEX.with_name('japan_train_specials.json'))) | set(PHOTO_OVERRIDES)
    if not fleet or not catalog or not stock:
        raise ValueError('Missing Japan photo index, fleet or rolling-stock catalog')
    if {filename(k) for k in catalog} != {p.name for p in DEST.glob('*.webp')}:
        raise ValueError('Local .webp list and photo index differ')
    if not profiles <= set(catalog):
        raise ValueError(f'Missing feature photos: {profiles - set(catalog)}')
    for key, record in [*fleet.items(), *catalog.items()]:
        archive = key in catalog
        prefix = '/art/rolling-stock/' + ('archive/' if archive else '')
        if record['src'] != prefix + filename(key):
            raise ValueError(f'{key}: unexpected path')
        size = dimensions((ROOT / record['src'][1:]).read_bytes())
        minimum = 960 if not archive or key in profiles else 400
        if size['width'] < minimum or size['height'] < 100 or any(record[k] != v for k, v in size.items()):
            raise ValueError(f'{key}: invalid dimensions, expected {size}')
        if not (record.get('title') and record['author'] and record['license'] and record['source'].startswith(SOURCE)
                and CC_URL.fullmatch(record['license_url']) and 0 <= record['y'] <= 100):
            raise ValueError(f'{key}: missing attribution or invalid coordinates')
        if archive:
            if key not in stock or key in OMIT:
                raise ValueError(f'{key}: not a supported class')
        if archive or key in REPLACEMENTS:
            expected = REPLACEMENTS[key] if key in REPLACEMENTS else PHOTO_OVERRIDES.get(key, stock[key][-1])
            if unquote(record['source'][len(SOURCE):]) != expected:
                raise ValueError(f'{key}: image no longer matches {expected}')
    print(f'Validated {len(fleet)} fleet and {len(catalog)} archive photos')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, nargs='?')
    parser.add_argument('--check', action='store_true', help='check local files only')
    parser.add_argument('--limit', type=int)
    args = parser.parse_args()
    catalog = read(INDEX)
    stock = read(ROOT / 'tools/data/japan_stock.json')
    if args.check:
        return validate(catalog, stock)
    if not args.cache or not stock:
        parser.error('provide a metadata cache directory and generate tools/data/japan_stock.json')
    DEST.mkdir(parents=True, exist_ok=True)
    cache_file = args.cache / 'commons_metadata.json'
    metadata = read(cache_file)
    args.cache.mkdir(parents=True, exist_ok=True)
    profiles = set(read(INDEX.with_name('japan_train_specials.json'))) | set(PHOTO_OVERRIDES)
    pages = {}
    for key, row in stock.items():
        title, name = row[0], REPLACEMENTS.get(key, PHOTO_OVERRIDES.get(key, row[-1]))
        if key in OMIT or not key.isdigit() or not name.lower().endswith(('.jpg', '.jpeg')) or SKIP.match(title):
            continue
        if key not in catalog or not (DEST / filename(key)).is_file():
            pages[key] = (name, title)
    ids = sorted(pages, key=lambda k: (k not in PHOTO_OVERRIDES, not FEATURED.search(pages[k][1]),
                                      not pages[k][1].startswith('JR'), int(k)))[:args.limit]
    total = sum(p.stat().st_size for p in DEST.glob('*.webp'))
    print(f'{len(ids)} candidates, {len(catalog)} already saved', flush=True)
    for offset in range(0, len(ids), BATCH):
        batch = ids[offset:offset+BATCH]
        unknown = sorted({pages[k][0] for k in batch if pages[k][0] not in metadata})
        if unknown:
            records = commons(unknown)
            metadata.update({name: records.get(name, {}) for name in unknown})
            save(cache_file, metadata)
        for k in batch:
            info = metadata[pages[k][0]]
            record = photo(info, k)
            if not record:
                continue
            image = thumbnail(info, k in profiles)
            if not image:
                continue
            total += len(image)
            if total > MAX_BYTES:
                return
            record.update(dimensions(image))
            (DEST / filename(k)).write_bytes(image)
            catalog[k] = record
            save(INDEX, catalog)
        print(f'Checked {offset+len(batch)}/{len(ids)}, saved {len(catalog)}, {total/1e6:.1f} MB', flush=True)


if __name__ == '__main__':
    main()
