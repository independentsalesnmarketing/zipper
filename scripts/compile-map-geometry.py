"""Offline Census geometry preparation. No runtime map API. Requires fiona, shapely, pyproj."""
from pathlib import Path
import argparse,gzip,json,hashlib
import fiona
from shapely.geometry import shape
from shapely.ops import transform
from pyproj import Transformer
p=argparse.ArgumentParser();p.add_argument('--state-zip',type=Path,required=True);p.add_argument('--zcta-zip',type=Path,required=True);a=p.parse_args();root=Path(__file__).resolve().parents[1];out=root/'src/data/geography';raw=json.loads(gzip.decompress((root/'src/data/commercial/market-input.json.gz').read_bytes()))
with fiona.open('zip://'+str(a.state_zip.resolve())) as ds:
 states={f['properties']['STUSPS']:shape(f['geometry']) for f in ds if f['properties']['STUSPS'] not in {'AS','GU','MP','PR','VI'}}
def path(g,xy):
 if g.is_empty:return ''
 def ring(r):return 'M'+'L'.join(f'{x:.1f},{y:.1f}' for x,y in (xy(a,b) for a,b in r.coords))+'Z'
 def poly(g):return ring(g.exterior)+''.join(ring(r) for r in g.interiors)
 if g.geom_type=='Polygon':return poly(g)
 if hasattr(g,'geoms'):return ''.join(path(x,xy) for x in g.geoms)
 return ''
def fit(bounds,box):
 mnx,mny,mxx,mxy=bounds;x,y,w,h=box;s=min(w/(mxx-mnx),h/(mxy-mny));dx=x+(w-(mxx-mnx)*s)/2;dy=y+(h-(mxy-mny)*s)/2
 return lambda a,b:(dx+(a-mnx)*s,dy+(mxy-b)*s)
def national(sts,crs,box,tol):
 t=Transformer.from_crs('EPSG:4269',crs,always_xy=True).transform;gs={k:transform(t,states[k]).simplify(tol,preserve_topology=True) for k in sorted(sts)};b=(min(g.bounds[0] for g in gs.values()),min(g.bounds[1] for g in gs.values()),max(g.bounds[2] for g in gs.values()),max(g.bounds[3] for g in gs.values()));xy=fit(b,box);return {k:path(g,xy) for k,g in gs.items()}
paths=national(set(states)-{'AK','HI'},'EPSG:5070',(16,8,928,490),12000);paths.update(national(['AK'],'EPSG:3338',(14,402,224,148),24000));paths.update(national(['HI'],'EPSG:3759',(246,456,126,94),3500));assert len(paths)==51
(out/'state-map-paths.json').write_text(json.dumps(paths,sort_keys=True,separators=(',',':'))+'\n')
regions={};proj={}
for st,g in states.items():
 crs='EPSG:3338' if st=='AK' else 'EPSG:3759' if st=='HI' else 'EPSG:5070';t=Transformer.from_crs('EPSG:4269',crs,always_xy=True).transform;g=transform(t,g);b=g.bounds;tol=max((b[2]-b[0])/1800,(b[3]-b[1])/1800);xy=fit(b,(18,18,924,524));proj[st]=(t,xy,tol);regions[st]={'outline':path(g.simplify(tol,preserve_topology=True),xy),'zips':{}}
matched=set();positive={z for z,r in raw['zip'].items() if r[2]};
with fiona.open('zip://'+str(a.zcta_zip.resolve())) as ds:
 for f in ds:
  z=f['properties']['ZCTA5CE20'];row=raw['zip'].get(z)
  if not row or not row[2] or row[1] not in regions:continue
  st=row[1];t,xy,tol=proj[st];g=transform(t,shape(f['geometry'])).simplify(tol,preserve_topology=True);d=path(g,xy)
  if d:regions[st]['zips'][z]=d;matched.add(z)
meta={'censusStateVintage':2025,'censusZctaVintage':2020,'matchedPositiveZips':len(matched),'positiveZipsWithoutMapGeometry':len(positive-matched),'stateArchiveSha256':hashlib.sha256(a.state_zip.read_bytes()).hexdigest(),'zctaArchiveSha256':hashlib.sha256(a.zcta_zip.read_bytes()).hexdigest()}
(out/'zcta-map-paths.json.gz').write_bytes(gzip.compress(json.dumps({'metadata':meta,'regions':regions},sort_keys=True,separators=(',',':')).encode(),mtime=0,compresslevel=9));(out/'map-geometry-manifest.json').write_text(json.dumps(meta,indent=2)+'\n');print(json.dumps(meta,indent=2))
