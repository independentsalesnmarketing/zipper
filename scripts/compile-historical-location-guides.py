"""Preserve exact clicked historical geography with a lightweight, noindex postal guide.
Run on the unresolved-positive export after coverage targeting reconciliation.
Only exact legacy identity and equal, same-state postal associations qualify.
"""
import argparse,gzip,json,re
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--unresolved',type=Path,required=True);a=p.parse_args()
raw=json.load(gzip.open('src/data/geography/legacy-dispositions.json.gz'));market=json.load(gzip.open('src/data/commercial/market-input.json.gz'));un=json.loads(a.unresolved.read_text());city={};nh={};q=r"'((?:\\.|[^'\\])*)'"
for s in Path('src/data/locations.ts').read_text().splitlines():
 m=re.search(r"\{ name: "+q+r", state: "+q+r", slug: "+q+r".*?zipCodes: \[([^\]]*)\]",s)
 if m:
  name,st,slug,z=m.groups();city['/internet-providers/'+slug]=(name.replace("\\'","'"),st,re.findall(r'\d{5}',z))
for s in Path('src/data/neighborhood-pages.ts').read_text().splitlines():
 m=re.search(r"\{n:"+q+r",s:"+q+r",st:"+q+r",z:\[([^\]]*)\]",s)
 if m:
  name,slug,st,z=m.groups();nh['/internet-providers/'+st.lower()+'/'+slug]=(name.replace("\\'","'"),st,re.findall(r'\d{5}',z))
assert len(city)==19184 and len(nh)==19251
out={}
for r in un:
 p=r['path'];f=r['family']
 if f not in ['city','neighborhood']:continue
 if not r['historicalPositiveClick']:continue
 x=(city if f=='city' else nh).get(p)
 if not x or p not in raw:continue
 name,st,z=x
 if set(z)!=set(raw[p][3].split(';')) or not z or any(zz in market['zip'] and market['zip'][zz][1]!=st for zz in z):continue
 known=sorted(zz for zz in set(z) if zz in market['zip']); missing=sorted(set(z)-set(known))
 out[p]={'name':name,'state':st,'zips':known,'missingPostal':missing,'family':f}
Path('src/data/geography/historical-location-guides.json').write_text(json.dumps(out,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n');print('Verified exact legacy location guides:',len(out))
