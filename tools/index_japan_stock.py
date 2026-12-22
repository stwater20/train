"""Refresh the factual rolling-stock index offline from cached MediaWiki responses.

Use the Japanese Wikipedia Action API with categorymembers (namespace 0/14) for
日本の鉄道車両 (事業者別), 日本の電車, 日本の気動車, 日本国有鉄道の車両,
新幹線車両, 日本の地下鉄車両 and 日本の路面電車車両 and operator subcategories.
Save cat_<category>.json, then info_<batch>.json for query pages (formatversion=2,
redirects=1, prop=revisions|pageprops|pageimages|langlinks, rvprop=content,
rvslots=main, rvsection=0, lllang=en, piprop=name). No prose is redistributed.
For the years_<batch>.json files, query prop=categories, clshow=!hidden, cllimit=max.
Review changes, especially renamed articles and ambiguous subseries, before build.
"""
from pathlib import Path
from html import unescape
from collections import defaultdict
import sys, json, re, unicodedata

KINDS = ['ハイブリッド機関車','ガソリン機関車','蒸気機関車','ディーゼル機関車','電気機関車','気動車','電車','客車','貨車']
TITLE = re.compile(r'(?:形|系|型)(?:蓄電池|試験|新幹線|電気式|検測)?('+'|'.join(KINDS)+r')(?: \(.+\)|\d+番台)?$')
OTHER = re.compile('^旧型客車|^山陽電気鉄道の旧型|^オスロ市電|^グラーツ市電|^シュトゥットガルト|^ドルトムント|^台湾|^樺太|^朝鮮|^満鉄|^南満洲|^中国(?!鉄道)|^韓国|^中華|^サハリン|^タイ国鉄|^フィリピン|^北朝鮮|^インドネシア|^ベトナム|^ミャンマー')
# A row is a source article about a named class or family. Never count a redirect
# as a second series, nor a list, a train service or an operator as a vehicle.
def numbers(lead):
    values = {}
    lead = re.sub(r'<!--.*?-->|<ref\b[^>]*?(?:/>|>.*?</ref>)','',lead,flags=re.S|re.I)
    for key, value in re.findall(r'^\|[ \t]*([^|=\n ]+)[ \t]*=([^\n]*)', lead, re.M):
        v = re.sub(r'\[\[(?:[^]|]*\|)?([^\]]+)\]\]',r'\1',value)
        v = unicodedata.normalize('NFKC',unescape(v)).strip().replace(',','')
        if v: values.setdefault(key,v)
    def year(key):
        m=re.match(r'((?:18|19|20)\d\d)\s*(?:年|$|[-~])',values.get(key,''))
        if m and 1850<=int(m[1])<=2026: return int(m[1])
    # Ignore ambiguous route- or batch-dependent values.
    def single(key,pattern):
        s=values.get(key,'')
        nums=set(re.findall(pattern,s))
        if len(nums)==1 and not re.search(r'\d\s*[-~・、/]|<br|→',s):
            return int(nums.pop())
    built,service=year('製造年'),year('運用開始')
    if built and service and built>service: built=None
    gauge=single('軌間',r'(?<!\d)([5-9]\d\d|1\d\d\d)\s*(?:mm|ミリメートル|$)')
    speed=single('最高運転速度',r'(?<![\d.])([1-9]\d{1,2})\s*(?:km/h|キロメートル毎時|$)')
    return [built,service,speed if speed and speed<=320 else None,gauge]

EXCEPTIONS={'TRAIN SUITE 四季島':'電車','TWILIGHT EXPRESS 瑞風':'気動車','ななつ星 in 九州':'客車','L0系':'リニア'}

def collect(folder):
    origins=defaultdict(set)
    for f in folder.glob('cat_*.json'):
        for o in json.loads(f.read_text())['query']['categorymembers']:
            if o['ns']==0: origins[o['title']].add(f.stem[4:])
    metadata={}
    for f in sorted(folder.glob('years_*.json')):
        for p in json.loads(f.read_text())['query']['pages']:
            cats=[c['title'][9:] for c in p.get('categories',[])]
            years=[int(c[:4]) for c in cats if re.fullmatch(r'(?:18|19|20)\d\d年製の鉄道車両',c)]
            builders=sorted({c.split('製の')[0] for c in cats if '製の' in c and '年製の' not in c
                             and '鉄道事業者製の' not in c})
            metadata[p['title']]=(min(years) if years else None,builders)
    rows={}
    for f in sorted(folder.glob('info_*.json')):
        for p in json.loads(f.read_text())['query']['pages']:
            title=p['title']
            match=TITLE.search(title)
            if (not match and title not in EXCEPTIONS) or OTHER.match(title): continue
            if 'wikibase_item' not in p.get('pageprops',{}): continue
            lead=p['revisions'][0]['slots']['main']['content']
            if re.match(r'\s*#(?:転送|redirect)',lead,re.I): continue
            kind=match[1] if match else EXCEPTIONS[title]
            if title.startswith(('富山ライトレール','宇都宮ライトレール','広島電鉄5')) or any('軌道線車両' in c or '市電の' in c or '都電の' in c or c=='日本の路面電車車両' for c in origins[title]):
                if kind=='電車': kind='路面電車'
            if any('地下鉄の電車' in c or c=='日本の地下鉄車両' for c in origins[title]): kind='地下鉄'
            en=next((l['title'] for l in p.get('langlinks',[]) if l['lang']=='en'),'')
            # Some English articles describe a different member of the family.
            if re.findall(r'\d+',en) and not set(re.findall(r'\d+',title)).intersection(re.findall(r'\d+',en)):
                en=''
            built,first,speed,gauge=numbers(lead)
            year,builders=metadata.get(title,(None,[]))
            if not built and year and 1850<=year<=(first or 2026): built=year
            rows[p['pageid']]=[title,en,kind,built,first,speed,gauge,builders,p.get('pageimage','')]
    assert len({r[0] for r in rows.values()})==len(rows)
    return rows

if __name__=='__main__':
    db=collect(Path(sys.argv[1]))
    dest=Path(sys.argv[2]) if len(sys.argv)>2 else Path(__file__).with_name('data')/'japan_stock.json'
    dest.write_text('{\n'+',\n'.join(f'  "{k}":'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in sorted(db.items()))+'\n}\n')
    print(len(db),'class articles',sum(bool(r[-1]) for r in db.values()),'with file references')
