"""Optional source refresh, independent of normal offline page builds.
python3 tools/build_japan_map.py N02-25_GML.zip ne_10m_land.geojson
MLIT CC BY 4.0 https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html
Natural Earth public domain https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
Coordinates in a local metric plane, north up. Simplified for display, not surveying.
"""
from collections import defaultdict
from heapq import heappop, heappush
import json
from math import dist
from pathlib import Path
import sys
import zipfile
from japan_data import STATIONS, LINES

BASE = Path(__file__).parent
INFRA = dict(shonan='東海道線 横須賀線 山手線',yamanote='山手線 東海道線 東北線',chuo='中央線 東北線',sobu='総武線 中央線',
             tokaido='東海道線',yokosuka='横須賀線 東海道線',shinkansen='東海道新幹線',
             keiyo='京葉線',enoden='江ノ島電鉄線',keikyu='本線',haneda='空港線',
             nex='成田線 総武線 東海道線 山手線',skyliner='本線 成田空港線 北総線',
             monorail='東京モノレール羽田空港線',rinkai='臨海副都心線',toyoko='東横線',
             **{'shin-yokohama':'東急新横浜線'},honancho='4号線丸ノ内線分岐線',
             fukutoshin='13号線副都心線 8号線有楽町線',namboku='7号線南北線 6号線三田線')
COMPANY = dict(shonan='東日本旅客鉄道',keikyu='京浜急行電鉄',skyliner='京成電鉄 北総鉄道',yamanote='東日本旅客鉄道',
               chuo='東日本旅客鉄道',tokaido='東日本旅客鉄道',yokosuka='東日本旅客鉄道',nex='東日本旅客鉄道')

def project(p):
    return round((p[0]-139.767)*90500), round((35.681-p[1])*110950)

def simplify(pts,tolerance):
    if len(pts)<3: return pts
    (x,y),(u,v)=pts[0],pts[-1]
    size=dist(pts[0],pts[-1]) or 1
    if size==1: mid=len(pts)//2
    else:
        deviation,mid=max((abs((a-x)*(v-y)-(b-y)*(u-x)),i) for i,(a,b) in enumerate(pts))
        if deviation < tolerance*size: return [pts[0],pts[-1]]
    return simplify(pts[:mid+1],tolerance)[:-1]+simplify(pts[mid:],tolerance)

def coast(filename):
    rings=[]
    for f in json.loads(Path(filename).read_text())['features']:
        geo=f['geometry']
        for poly in (geo['coordinates'] if geo['type']=='MultiPolygon' else [geo['coordinates']]):
            points=[project(pt) for pt in poly[0] if 132<pt[0]<144 and 31<pt[1]<40]
            if points and any(-515000<x<170000 and -190000<y<218000 for x,y in points):
                rings.append(simplify(points,65))
    return rings

def read(archive,name):
    with archive.open(f'N02-25_GML/UTF-8/N02-25_{name}.geojson') as file:
        for f in json.load(file)['features']:
            p=f['properties']
            c=f['geometry']['coordinates']
            if (138.5<c[0][0]<140.9 and 34.7<c[0][1]<36.1) or p['N02_003']=='東海道新幹線':
                yield p['N02_003'],p['N02_004'],p.get('N02_005'),[project(pt) for pt in c]

def solve(graph,a,b):
    # Platform centres can be several hundred metres apart at one interchange.
    # Prefer rail travel to cutting corners over a platform.
    start=sorted(graph,key=lambda p:dist(a,p))[:12]
    best={p:dist(a,p)*3 for p in start}
    stack=[]
    for p in start: heappush(stack,(best[p],p))
    end,cost=None,float('inf')
    previous={}
    while stack:
        value,p=heappop(stack)
        if value>best[p] or value>cost:continue
        if value+dist(b,p)*3<cost:
            end,cost=p,value+dist(b,p)*3
        for q in graph[p]:
            length=value+dist(p,q)
            if length<best.get(q,float('inf')):
                best[q]=length
                previous[q]=p
                heappush(stack,(length,q))
    path=[end]
    while path[-1] in previous: path.append(previous[path[-1]])
    return [a,*reversed(path),b]

def network(archive):
    candidates=defaultdict(list)
    rails=list(read(archive,'RailroadSection'))
    platforms=list(read(archive,'Station'))
    masks={}
    for key,line in LINES.items():
        ja=line['names'][2].replace('都営','')
        names=INFRA.get(key,'').split()
        mask=masks[key]={(l,op) for l,op,_,_ in rails
             if (l in names if names else l.endswith('号線'+ja))
             and (key not in COMPANY or op in COMPANY[key].split())}
        assert mask,key
        for l,op,name,pts in platforms:
            if name=='モノレール浜松町': name='浜松町'
            if (l,op) in mask and name in line['stops']:
                candidates[name].append(tuple(round(sum(c)/len(c)) for c in zip(*pts)))
    xy={}
    for name in STATIONS:
        points=candidates[name]
        assert points,name
        xy[name]=min(points,key=lambda p:sum(dist(p,q) for q in points))
    paths={}
    for key,line in LINES.items():
        graph=defaultdict(set)
        for l,op,_,pts in rails:
            if (l,op) not in masks[key]:continue
            for a,b in zip(pts,pts[1:]):
                graph[a].add(b)
                graph[b].add(a)
        paths[key]=[]
        for a,b in zip(line['stops'],line['stops'][1:]):
            path=solve(graph,xy[a],xy[b])
            delta=max(dist(path[1],path[0]),dist(path[-2],path[-1]))
            if delta>600:print('Check gap',key,a,b,round(delta))
            paths[key].append(simplify(path,6)[1:-1])
    return dict(positions=xy,paths=paths)

if __name__=='__main__':
    with zipfile.ZipFile(sys.argv[1]) as archive:
        data=network(archive)
    data['land']=coast(sys.argv[2])
    (BASE/'data/japan-map.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
