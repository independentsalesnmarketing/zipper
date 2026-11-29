"""Reproduce Phase 3 evidence from the original Harvard and FIN transfer CSVs."""
import argparse,csv,json,gzip,hashlib
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--harvard',type=Path,required=True);p.add_argument('--fin',type=Path,required=True);a=p.parse_args()
root=Path('src/data');g=root/'geography';m=json.load(gzip.open(g/'route-manifest.json.gz'));d=json.load(gzip.open(root/'commercial/market-input.json.gz'))
h=a.harvard;f=a.fin
r={f"/internet/{x['state'].lower()}/{x['parent_city']}/areas/{x['area_slug']}":x for x in csv.DictReader(h.open())};fin={x['fin_route']:x for x in csv.DictReader(f.open())};verified={}
for u,v in m.items():
 if 'POLYGON_SCOPE_NOT_VALIDATED' not in v['holds']:continue
 area=d['area'][v['market']];x=r.get(v['market']);y=fin.get(v['market'])
 if not x or not y or x['name'].casefold()!=v['name'].casefold():continue
 if x['map_asset']!=x['state']+'/'+x['parent_city']+'.geojson' or float(x['area_sq_km'])<=0:continue
 z=set(area[2]);hz=set(x['verified_residential_zips'].split('|'))-{''};fz=set(y['mapped_zips'].split('|'))-{''}
 if z and z<=hz and z<=fz:verified[v['market']]=[v['name'],v['state'],sorted(z),x['map_asset']]
result={'source':{'harvard_overlap_sha256':hashlib.sha256(h.read_bytes()).hexdigest(),'fin_crosswalk_sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'harvard_drive_id':'1egez0EeSwq1wN80ZwnXGs90SlXf8cejL','fin_archive_drive_id':'1wprtOFvdtoCzSiQFR7KU-Ecy5mMOE4kR','scope':'ZIP overlap only; not address serviceability or standalone SEO authorization'},'verified':verified}
(g/'verified-neighborhood-overlap.json').write_text(json.dumps(result,separators=(',',':'),ensure_ascii=True)+'\n');print(len(verified))
