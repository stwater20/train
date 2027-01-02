"""Estimate the bearings of scenic TRA routes from our bundled live track graph.
No network access or timetable API calls. Only short, rounded heading deltas
are sent to the simulator. Train speed limits and grades remain game settings.
"""
from bisect import bisect_right
from heapq import heappop, heappush
from math import atan2, hypot, pi


def trace_railway(net):
    data=net['sys']['tra']
    vertices=[(lon*101600,lat*111200) for lon,lat in data['V']]
    graph=[[] for _ in vertices]
    for a,b in zip(data['E'][::2],data['E'][1::2]):
        x,y=vertices[a]
        u,v=vertices[b]
        distance=hypot(u-x,v-y)
        graph[a].append((b,distance))
        graph[b].append((a,distance))
    station={st[0].replace('台','臺'):st for st in net['st']['tra'].values()}

    def route(origin,target,length):
        todo=[(0,origin)]
        cost={origin:0}
        parent={}
        while todo:
            dist,k=heappop(todo)
            if k==target:break
            if dist>cost[k]:continue
            for n,d in graph[k]:
                if dist+d<cost.get(n,float('inf')):
                    cost[n]=dist+d
                    parent[n]=k
                    heappush(todo,(dist+d,n))
        if target not in parent or not .67<cost[target]/length<1.38:
            return None
        path=[target]
        while path[-1]!=origin:path.append(parent[path[-1]])
        path.reverse()
        # A crossover may be encoded as a short, backwards link between
        # overlapping tracks (e.g. Kangle). Ignore the spike for bearing
        # sampling only. Larger reversals need different station anchors.
        points=[]
        chain=[]
        for k in path:
            x,y=vertices[k]
            while len(points)>=2:
                u,v=vertices[points[-1]]
                a,b=vertices[points[-2]]
                before=chain[-1]-chain[-2]
                after=hypot(x-u,y-v)
                if (x-u)*(u-a)+(y-v)*(v-b)>=-.8*before*after:break
                if min(before,after)>150:return None
                points.pop()
                chain.pop()
            if points:
                u,v=vertices[points[-1]]
                chain.append(chain[-1]+hypot(x-u,y-v))
            else:
                chain.append(0)
            points.append(k)
        if not .67<chain[-1]/length<1.38:return None
        return points,chain

    def nearby(stop):
        if len(stop)<5:return []
        x,y=stop[3]*101600,stop[4]*111200
        return [(k,d) for k,(u,v) in enumerate(vertices) if (d:=hypot(u-x,v-y))<=400]

    def sample(start,end):
        a=station[start[0].replace('台','臺')]
        b=station[end[0].replace('台','臺')]
        length=end[2]-start[2]
        result=route(a[2],b[2],length)
        if not result:
            # Nearest nodes can lie on opposite tracks, forcing a detour to
            # a crossover, or fall too close together on a short station hop.
            # Retry within each station area, retaining the same length gate.
            targets=nearby(b)
            best=float('inf')
            for i,di in nearby(a):
                for j,dj in targets:
                    option=route(i,j,length)
                    if option:
                        error=di+dj+abs(option[1][-1]-length)
                        if error<best:
                            result,best=option,error
        if not result:
            raise ValueError(f'Check track path {start[0]}–{end[0]}')
        path,chain=result

        def at(m):
            d=min(1,max(0,m/length))*chain[-1]
            i=min(len(path)-2,bisect_right(chain,d)-1)
            t=(d-chain[i])/max(.001,chain[i+1]-chain[i])
            return tuple(a+(b-a)*t for a,b in zip(vertices[path[i]],vertices[path[i+1]]))

        # Use overlapping 220 m chords to attenuate jitter at switches.
        angles=[]
        for pos in range(0,length,120):
            x,y=at(pos-110)
            u,v=at(pos+110)
            direction=atan2(u-x,v-y)
            if angles:direction=angles[-1]+(direction-angles[-1]+pi)%(2*pi)-pi
            angles.append(direction)
        return [round((a-angles[0])*1000) for a in angles]
    return sample
