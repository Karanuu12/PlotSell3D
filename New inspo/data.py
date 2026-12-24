import json,math,random
from shapely.geometry import Polygon, Point, LineString
g=json.load(open('/tmp/dwg/geo.json'));d=json.load(open('/tmp/dwg/db.json'))
plots={int(k):v for k,v in g['plots'].items()}
am2=None
for e in d['entities']:
  if e['type']=='LWPOLYLINE':
    q=[(v['x'],v['y']) for v in e['vertices']]
    if len(q)>2 and abs(Polygon(q).area-1144.66)<1: am2=q
assert am2
o={l:[] for l in ['road','am','open','mseb']}
for l,q in g['other']:
  if 'Road' in l and 'Main' not in l:o['road'].append(q)
  elif 'Amenity' in l:o['am'].append(q)
  elif 'openspace' in l:o['open'].append(q)
  elif 'TRANS' in l:o['mseb'].append(q)
ams=[o['am'][0],am2];op=o['open'][0];mseb=o['mseb'][0]
P={n:Polygon(q) for n,(q,a) in plots.items()}
R=[Polygon(q).buffer(0) for q in o['road']]
# 18 m road along the east edge of the open space / amenity 2
top=max(am2,key=lambda p:(p[1],p[0])); bot=(max(x for x,y in op),min(y for x,y in op))
dx,dy=top[0]-bot[0],top[1]-bot[1];L=math.hypot(dx,dy);nx,ny=dy/L*18,-dx/L*18
a=(bot[0]-dx/L*4,bot[1]-dy/L*4);b=(top[0]+dx/L*8,top[1]+dy/L*8)
main=[a,(a[0]+nx,a[1]+ny),(b[0]+nx,b[1]+ny),b]
def what(pt,me):
  p=Point(pt)
  for m,Q in P.items():
    if m!=me and Q.contains(p):return f'Plot {m}'
  if any(r.contains(p) for r in R):
    x=pt[0];return '12 m road' if (-6011.5<x<-5998.8 or -5808.5<x<-5795.8) else '9 m road'
  for i,q in enumerate(ams):
    if Polygon(q).contains(p):return f'Amenity space {i+1}'
  if Polygon(op).contains(p):return 'Open space'
  return None
allx=[x for q in [v[0] for v in plots.values()]+[op,am2]+o['road'] for x,y in q]
ally=[y for q in [v[0] for v in plots.values()]+[op,am2]+o['road'] for x,y in q]
cx,cy=(min(allx)+max(allx))/2,(min(ally)+max(ally))/2
T=lambda q:[[round(x-cx,2),round(-(y-cy),2)] for x,y in q]
rec=[1,5,6,10,11,15,16,20,21,25,26,30,31,35,36,40,73,94]
rnd=random.Random(26146);out=[];
for n in range(1,104):
  q,area=plots[n];Q=P[n].simplify(0.15)
  c=list(Q.exterior.coords)[:-1]
  if not Q.exterior.is_ccw:c=c[::-1]
  sides={}
  for i in range(len(c)):
    p1,p2=c[i],c[(i+1)%len(c)];ex,ey=p2[0]-p1[0],p2[1]-p1[1];l=math.hypot(ex,ey)
    if l<1:continue
    ux,uy=ey/l,-ex/l;dirn=('E' if ux>0 else 'W') if abs(ux)>abs(uy) else ('N' if uy>0 else 'S')
    hit=None
    for t in(.5,.25,.75):
      hit=what((p1[0]+ex*t+ux*.7,p1[1]+ey*t+uy*.7),n)
      if hit:break
    if not hit: hit={'N':'Neighbouring land','S':'Neighbouring land','E':'Neighbouring land','W':'Neighbouring land'}[dirn]
    if dirn not in sides or l>sides[dirn][1]:sides[dirn]=(hit,round(l,2))
  roads=[k for k,v in sides.items() if 'road' in v[0]]
  assert roads,n
  pref=['W','E'] if n<=72 else ['N','S']
  front=next((k for k in pref if k in roads),roads[0])
  r=rnd.random();st='Available' if r<.72 else 'Booked' if r<.87 else 'Sold'
  if n in rec and st=='Sold':st='Available'
  ce=P[n].centroid
  out.append(dict(n=n,sqm=area,sqft=round(area*10.7639),poly=T(q),c=T([(ce.x,ce.y)])[0],sides=sides,front=front,roads=len(roads),status=st,rec=n in rec,type='Semi-detached' if n in(91,92) else 'Row house'))
json.dump(dict(plots=out,roads=[T(q) for q in o['road']],main=T(main),open=T(op),mseb=T(mseb),
 amenities=[dict(id=i+1,poly=T(q),sqm=[923.782,1218.22][i]) for i,q in enumerate(ams)]),open('src/layout.json','w'),separators=(',',':'))
for n in (1,5,56,72,91,73,81,103,61):
  p=out[n-1];print(n,p['front'],p['sides'],p['status'])
print('recommended with 1 road',[p['n'] for p in out if p['rec'] and p['roads']<2])
import collections;print(collections.Counter(p['status'] for p in out))
