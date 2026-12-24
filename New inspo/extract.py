import json,re,math
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
d=json.load(open('/tmp/dwg/db.json'))
B={b['name']:b for b in d['tables']['BLOCK_RECORD']['entries']}
def polys(e):
  ip=e['insertionPoint'];s=e.get('xScale') or 1;sy=e.get('yScale') or s;r=e.get('rotation') or 0;out=[]
  for x in B[e['name']]['entities']:
    if x['type']=='LWPOLYLINE':
      out.append([(ip['x']+v['x']*s*math.cos(r)-v['y']*sy*math.sin(r), ip['y']+v['x']*s*math.sin(r)+v['y']*sy*math.cos(r)) for v in x['vertices']])
  return out
plots={};other=[]
for e in d['entities']:
  if e['type']!='INSERT' or not e['layer'].startswith(('TPClient','Area_')):continue
  p=polys(e)
  if e['layer']=='TPClient-subplotBoundary':
    n=int(e['name'].split('$')[-2]); area=float(e['name'].split('#')[10]); plots[n]=(max(p,key=lambda q:Polygon(q).area),area)
  else: other+= [(e['layer'],q) for q in p]
for l,q in other: g=Polygon(q) if len(q)>2 else None; print(l,len(q),g and round(g.area,1),g and [round(v) for v in g.bounds])
print('plots',len(plots),sorted(set(range(1,104))-set(plots)))
bad=[(n,a,round(Polygon(q).area,2)) for n,(q,a) in plots.items() if abs(Polygon(q).area-a)>0.6]
print('area mismatch',bad,'total',round(sum(a for q,a in plots.values()),3))
json.dump({'plots':plots,'other':other},open('/tmp/dwg/geo.json','w'))
