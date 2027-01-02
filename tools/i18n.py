"""Generate matching, independently crawlable language editions of railway pages."""
import json
import re
from hashlib import md5
from html import escape, unescape
from pathlib import Path
import play_entry

DATA = Path(__file__).parent / 'data'
LANG = {'zh':'zh-Hant', 'en':'en', 'ja':'ja'}
NATIVE = {'zh':'繁體中文', 'en':'English', 'ja':'日本語'}
REV = '2026122101'
SUPPORT_SCRIPT = '<script defer src="/js/support-invite.js?v=2027010201"></script>'
CJK = re.compile('[一-鿿]')
ATTR = re.compile(r'((?:alt|title|aria-label|placeholder|data-caption|data-origin|aria-description)=")([^"]*)"')
# Skip code and inline graphics. Never translate data keys, URLs, option values, or IDs.
PARTS = re.compile(r'(<(?:script|style|svg)\b.*?</(?:script|style|svg)>|<[^>]*>)', re.S)
LINK = re.compile(r'((?:href|action)=")/(?=[a-z0-9/-]*/(?:[?#"]|$)|")')
LD = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)

def compact(d):
    return json.dumps(d,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')

def read(name,lang):
    pairs={}
    for row in (DATA/(name+'.txt')).read_text().splitlines():
        if not row or row.startswith('# '): continue
        zh,en,ja=row.split('|')
        assert zh not in pairs,(name,zh)
        pairs[zh]=en if lang=='en' else ja
    return pairs

def local(lang,path):
    return ('' if lang=='zh' else '/'+lang)+path

def keep_ending(text):
    """Keep the last few characters together in long CJK reading passages.

    Browsers limit balanced wrapping to short paragraphs. Apply only to
    already escaped prose, leaving Latin words, links and numbers intact.
    """
    if len(text) < 65 or not text.endswith('。') or '<' in text:
        return text
    return re.sub(r'((?:(?<=[，、。；])[一-鿿ぁ-ヿ々]{4,12}|[一-鿿ぁ-ヿ々]{3,5})。)\Z', r'<span class="cjk-end">\1</span>', text)

def write(path,s):
    path.parent.mkdir(parents=True,exist_ok=True)
    if not path.exists() or path.read_text()!=s:
        path.write_text(s,encoding='utf8')

def labels(lang,scope):
    # 版本號取自檔案內容，翻譯一更新，瀏覽器就會拿新檔
    file=f'js/{lang}/{scope}-labels.js'
    return f"/{file}?v={md5((DATA.parents[1]/file).read_bytes()).hexdigest()[:10]}"

def alternatives(site,path):
    links=[(LANG[l],site+local(l,path)) for l in LANG]+[('x-default',site+path)]
    return ''.join(f'<link rel="alternate" hreflang="{hl}" href="{href}">' for hl,href in links)

def switch(lang,path):
    opts=''.join(f'<option value="{local(l,path)}" lang="{LANG[l]}"'+(' selected' if l==lang else '')+f'>{name}</option>' for l,name in NATIVE.items())
    label={'zh':'切換語言','en':'Language','ja':'言語を選択'}[lang]
    return f'<label class="rail-lang"><span aria-hidden="true">{dict(zh="繁中",en="EN",ja="日本語")[lang]}</span><select aria-label="{label}">{opts}</select></label>'

def chrome(html,lang,site,path):
    # Authored Chinese pages are also input files. Replace managed sections on rebuild.
    block=alternatives(site,path) if path!='/metro/drive/' else ''
    block+=f'<link rel="stylesheet" href="/css/locale.css?v=2027010413">'
    if lang!='zh':
        scope='metro' if path.startswith('/metro/') else 'extra' if path in ('/dispatch/','/thanks/') else 'rail'
        block+=f'<script defer src="{labels(lang,scope)}"></script>'
    block+=f'<script defer src="/js/locale.js?v={REV}"></script>'
    # Existing support links also pause the two optional invitations. The
    # delays and status pages insert their links only during quota limits.
    if path in ('/delays/', '/status/') or (path.startswith('/live/') and '/support"' in html):
        block+=SUPPORT_SCRIPT
    if path=='/live/':
        block+=play_entry.ASSETS
        key='<details class="key"'
        html=html.replace(key,play_entry.entry(lang)+'\n      '+key,1)
    anchor='<script defer' if '<script defer' in html else '</head>'
    html=html.replace(anchor,'<!--LOCALES-->'+block+'<!--/LOCALES-->\n'+anchor,1)
    if path=='/metro/drive/':
        return html.replace('<body>','<body><template id="metro-lang">'+switch(lang,path)+'</template>',1)
    menu='<!--LANG-->'+switch(lang,path)+'<!--/LANG-->'
    before={'/dispatch/':'<button id="help"', '/thanks/':'<button id="motion"'}
    if path in ('/live/bus/','/live/freeway/'):
        return html.replace('</header>',menu+'</header>',1)
    if path.startswith('/live/') and 'id="toolsPanel"' in html:
        return html.replace('<button id="theme"',menu+'<button id="theme"',1)
    anchor=before.get(path,'<button class="theme-btn"' if path.startswith('/metro/') else '<button type="button" id="sharePage"')
    assert anchor in html, path
    return html.replace(anchor,menu+anchor,1)

def render(s,translate):
    def text(raw):
        if not CJK.search(raw): return raw
        key=raw.strip()
        value=translate(unescape(key))
        return raw.replace(key,escape(value,quote=False)) if value else raw
    def tag(raw):
        if raw[:4] in ('<scr','<sty','<svg','<tem') or not CJK.search(raw): return raw
        return ATTR.sub(lambda m:m[1]+escape(translate(unescape(m[2])) or unescape(m[2]))+'"',raw)
    return ''.join((tag if i%2 else text)(v) for i,v in enumerate(PARTS.split(s)))

def head(html,lang,site,path,title,desc,station_name=None):
    from live_page import link_live_schema, station_schema
    url=site+local(lang,path)
    name='Taiwan Rail' if lang=='en' else '台湾鉄道'
    schema={'@context':'https://schema.org','@graph':[
        {'@type':'WebPage','name':title,'url':url,'description':desc,'inLanguage':lang,
         'isPartOf':{'@type':'WebSite','name':name,'url':site+local(lang,'/')}},
        {'@type':'BreadcrumbList','itemListElement':[
            {'@type':'ListItem','position':1,'name':name,'item':site+local(lang,'/')},
            {'@type':'ListItem','position':2,'name':title,'item':url}]}]}
    link_live_schema(schema['@graph'],site,path,lang)
    if station_name:
        source=json.loads(LD.search(html)[1])['@graph']
        place=next(n for n in source if n['@type']=='TrainStation')
        place['alternateName']=place['name']
        schema['@graph'].append(place)
        station_schema(schema['@graph'], site, path, lang, station_name)
    html=LD.sub(lambda m:'<script type="application/ld+json">'+compact(schema)+'</script>',html,count=1)
    html=html.replace('lang="zh-Hant"',f'lang="{lang}"',1)
    html=re.sub(r'<title>.*?</title>',lambda m:'<title>'+escape(title)+'</title>',html,count=1)
    html=re.sub('<link rel="canonical" href="[^"]*">',f'<link rel="canonical" href="{url}">',html)
    metas={'description':desc,'og:title':title,'og:url':url,'og:description':desc,'og:site_name':name,
           'og:image:alt':title,'og:locale':'en_US' if lang=='en' else 'ja_JP','twitter:title':title,'twitter:description':desc}
    return re.sub(r'(<meta (?:property|name)="([^"]+)" content=")[^"]*"',lambda m:m[1]+escape(metas[m[2]])+'"' if m[2] in metas else m[0],html)

def generate(root,site,paths,ui):
    from metro_i18n import Metro
    from rail_i18n import Rail
    from live_page import LIVE_CONTENT_DATE, LIVE_RELATED
    root=Path(root)
    editions={}
    for lang in ('en','ja'):
        common=read('ui',lang)
        editions[lang]=(Metro(root,lang,common),Rail(root,lang,common))
    urls=[]
    stations=editions['en'][1].stops
    station_date=max(LIVE_CONTENT_DATE, editions['en'][1].st['v'])
    for path in [*paths,'/metro/drive/']:
        source=root/path[1:]/'index.html'
        original=re.sub(r'<!--LOCALES-->.*?<!--/LOCALES-->\n?|<!--LANG-->.*?<!--/LANG-->','',source.read_text(),flags=re.S)
        drive=path=='/metro/drive/'
        for lang in LANG:
            html=original
            if lang!='zh':
                metro,rail=editions[lang]
                if drive:
                    html=ui(html,lang).replace('<script src="/js/metro-network',f'<script>window.FORCE_LANG="{lang}"</script><script src="/js/metro-network')
                    html=html.replace('捷運模擬駕駛｜火車駕駛模擬器','Metro driving simulator' if lang=='en' else 'MRT運転シミュレーター')
                    html=html.replace('>捷運導覽<','>Metro guide<' if lang=='en' else '>MRTガイド<')
                    html=html.replace('lang="zh-Hant"',f'lang="{lang}"',1)
                else:
                    h,body=html.split('</head>',1)
                    section=metro if path.startswith('/metro/') else rail
                    title,desc,body=section.page(path,body)
                    if path in ('/thanks/','/dispatch/'):
                        h=re.sub(r'href="(?=\w+\.css)', 'href="'+path,h)
                    station_name=unescape(re.search(r'<h1>(.*?)</h1>',body)[1]) if path in stations else None
                    html=head(h,lang,site,path,title,desc,station_name)+'</head>'+body
                if path.startswith('/metro/'):
                    html=html.replace('/js/metro-network.js','/js/'+lang+'/metro-network.js')
                html=LINK.sub(lambda m:m[1]+'/'+lang+'/',html)
            if path == '/museum/':
                # Localise the original sentences before adding line-break hints.
                html=re.sub(r'<p>([^<>]+。)</p>', lambda m: '<p>'+keep_ending(m[1])+'</p>', html)
            html=chrome(html,lang,site,path)
            dest=local(lang,path)
            write(root/dest[1:]/'index.html',html)
            if not drive:
                links=alternatives(site,path).replace('<link ','<xhtml:link ').replace('">','"/>')
                changed=station_date if path in stations else LIVE_CONTENT_DATE if path in LIVE_RELATED else None
                lastmod=f'<lastmod>{changed}</lastmod>' if changed else ''
                urls.append(f'\n  <url><loc>{site}{dest}</loc>{lastmod}{links}</url>')
    return ''.join(urls)
