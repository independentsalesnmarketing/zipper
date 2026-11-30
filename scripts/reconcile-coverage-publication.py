"""Restore the Nov 29 all-speed 30%/1,000-location targeting contract.
Input: recovered original FIN transfer and predevelopment evidence. Never infer address coverage.
Output: compact, build-only decision evidence for every commercial route; no live publication.
"""
import argparse, csv, gzip, hashlib, json
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlsplit
p=argparse.ArgumentParser();p.add_argument('--evidence',type=Path,required=True);p.add_argument('--root',type=Path,default=Path('.'));a=p.parse_args();b=a.evidence;root=a.root
source_hashes={}
def rows(name):
 path=b/name;source_hashes[name]=hashlib.sha256(path.read_bytes()).hexdigest()
 with path.open(newline='') as f:return list(csv.DictReader(f))
def route(s):return urlsplit(s).path.rstrip('/') or '/'
def load(name):return json.loads(gzip.decompress((root/'src/data'/name).read_bytes()))
def num(r,k):
 try:return float(r[k])
 except (ValueError,KeyError,TypeError):return -1
reg=load('geography/route-manifest.json.gz');market=load('commercial/market-input.json.gz');postal=load('geography/postal-roles.json.gz')
city={route(r['url']):r for r in rows('city_targets_FIN_crosswalk.csv')};pc={(r['program'],route(r['url'])):r for r in rows('provider_city_target_crosswalk.csv')};zips={r['zip']:r for r in rows('all_FIN_zip_roles_target_crosswalk.csv')};areas={r['fin_route']:r for r in rows('all_FIN_neighborhood_routes.csv')};legacy={route(r['legacy_url']):r for r in rows('all_legacy_neighborhood_crosswalk.csv')};cf={route(r['url']):r for r in rows('Internet4All_Final_Predev/city_coverage_reconciliation.csv')};zf={r['zip']:r for r in rows('Internet4All_Final_Predev/selected_zip_coverage_reconciliation.csv')}
cat=market['catalog'];by_slug={r['slug']:r for r in cat};by_name={r['name']:r['program'] for r in cat};by_city_zip=defaultdict(list);valid_city={};city_programs={};proof={};audit=[]
def programs(zs):return {cat[i]['program'] for z in zs for i,*_ in market['zip'][z][2]}
def safe_set(v):return {by_name.get(s,s) for s in v.split('|') if s}
def qualify(r,pct,loc):return num(r,pct)>=30 and num(r,loc)>=1000
def put(path,row,reason,clear=(),add=()):
 proof[path]=[reason,sorted(clear),sorted(add)];audit.append({'path':path,'family':row['family'],'proof':reason,'cleared':'|'.join(clear),'new_holds':'|'.join(add)})
for path,row in reg.items():
 if row['family']!='city':continue
 c=city[path];f=cf[path];zs=market['city'][row['market']][2];actual=programs(zs);expected=safe_set(c['providers']); city_programs[path]=actual
 assert qualify(c,'coverage_pct','h3_partner_lb') and qualify(f,'coverage_pct','h3_partner_lb')
 assert row['name']==c['city'] and row['state']==c['state']
 exact=c['fin_match_status']=='MATCH' and c['fin_city_route']==row['source']
 single=any(prog in actual and qualify(p,'provider_coverage_pct','h3_locations') for (prog,cp),p in pc.items() if cp==path) if not expected<=actual else False
 ok=exact and bool(actual) and (expected<=actual or single)
 valid_city[path]=ok
 for z in zs:by_city_zip[z].append(path)
 # All-speed threshold is authoritative; the gig subset cannot veto it. Model disagreement
 # is resolved for targeting only; never release numerical coverage claims from either model.
 clear=[h for h in row['holds'] if h=='GIG_THRESHOLD_NOT_CORROBORATED' or (ok and h=='COVERAGE_DISAGREEMENT')]
 add=[] if ok else ['CITY_ALIAS_IDENTITY_UNVERIFIED' if not exact else 'QUALIFYING_PROVIDER_SET_NOT_CORROBORATED']
 put(path,row,('ALL_SPEED_TARGET_INDIVIDUAL_PROVIDER_CORROBORATED' if single else 'ALL_SPEED_TARGET_PROVIDER_SET_CORROBORATED') if ok else add[0],clear,add)
for path,row in reg.items():
 f=row['family']
 if f=='provider-city':
  prog=by_slug[row['provider']]['program'];c=pc[(prog,row['market'])];assert qualify(c,'provider_coverage_pct','h3_locations')
  ok=valid_city[row['market']] and prog in city_programs[row['market']] and c['fin_city_route']==reg[row['market']]['source']
  put(path,row,'ORIGINAL_INDIVIDUAL_PROVIDER_THRESHOLD_AND_LOCAL_REPORT' if ok else 'PROVIDER_CITY_PARENT_OR_IDENTITY_UNVERIFIED',[h for h in row['holds'] if h=='GIG_THRESHOLD_NOT_CORROBORATED' or (ok and h=='COVERAGE_DISAGREEMENT')],[] if ok else ['PROVIDER_CITY_PARENT_OR_IDENTITY_UNVERIFIED'])
 elif f=='zip':
  z=row['market'];r=zips[z];flag=zf[z];actual=programs([z]);assert r['locked_role']==postal[z]['role']=='INDEPENDENT_ZIP_DETAIL' and r['state']==row['state'] and r['city']==row['name']
  primary=r['qualifies_30_1000']=='True' and qualify(r,'h3_partner_pct','h3_partner_lb') and safe_set(r['providers'])<=actual
  parent=r['target_parent']=='True' and any(valid_city.get(cp) for cp in by_city_zip[z]);ok=bool(actual) and (primary or parent)
  put(path,row,'FIN_INDEPENDENT_ALL_SPEED_THRESHOLD' if primary and actual else 'FIN_INDEPENDENT_QUALIFYING_PARENT_POSITIVE_ZIP' if ok else 'ZIP_TARGET_EVIDENCE_NOT_CORROBORATED',[h for h in row['holds'] if h=='GIG_THRESHOLD_NOT_CORROBORATED' or (ok and h=='COVERAGE_DISAGREEMENT')],[] if ok else ['ZIP_TARGET_EVIDENCE_NOT_CORROBORATED'])
 elif f=='neighborhood':
  n=areas[row['market']];area=market['area'][row['market']];zs=area[2];assert n['name']==row['name']==area[0] and n['parent']==row['source']==area[3]
  assert set(zs)==set(filter(None,n['associated_zips'].split('|')))
  # An exact FIN area within a verified target city is eligible; independently qualifying
  # associated ZIPs can justify an area without inventing a city parent. Never clear an
  # identity, polygon, cross-state, or source hold merely because a ZIP is positive.
  parent_ok=valid_city.get(row['parent'],False) and reg[row['parent']]['source']==n['parent'] and bool(set(zs)&set(market['city'][row['parent']][2]))
  zip_ok=any(zips[z]['qualifies_30_1000']=='True' and qualify(zips[z],'h3_partner_pct','h3_partner_lb') and safe_set(zips[z]['providers'])<=programs([z]) and programs([z]) for z in zs)
  clear=[];add=[]
  if not parent_ok and not zip_ok:add.append('NEIGHBORHOOD_TARGET_SCOPE_UNVERIFIED')
  if 'PARENT_IDENTITY_REVIEW' in row['holds'] and n['status']=='QUALIFYING_ASSOCIATED_ZIP' and zip_ok and n['fin_research_review']!='HOLD' and not area[4]:
   # State is the recorded parent; no claim of belonging to a different city.
   clear.append('PARENT_IDENTITY_REVIEW')
  if n['status']=='AMBIGUOUS_TARGET_PARENT':add.append('NEIGHBORHOOD_PARENT_ALIAS_UNVERIFIED')
  put(path,row,'FIN_AREA_TARGET_PARENT' if parent_ok else 'FIN_AREA_QUALIFYING_ASSOCIATED_ZIP' if zip_ok else 'NEIGHBORHOOD_TARGET_SCOPE_UNVERIFIED',clear,add)
assert len(proof)==sum(r['family'] in ('city','provider-city','zip','neighborhood') for r in reg.values())
# Store only decisions affecting holds, with complete audit in Drive. The original raw manifest remains immutable.
output={'version':'2026-11-30','contract':'All-speed wired combined 30% and 1000 covered locations; original individual provider-city and FIN postal roles; no numeric coverage claims released','sourceHashes':source_hashes,'audited':len(proof),'counts':dict(Counter((v[0] for v in proof.values()))),'changes':{p:v for p,v in proof.items() if v[1] or v[2]}}
(root/'src/data/geography/coverage-target-reconciliation.json').write_text(json.dumps(output,separators=(',',':'),sort_keys=True)+'\n')
with open('/mnt/data/I4A_Phase8_coverage_target_audit.csv','w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
print(json.dumps({'audited':len(proof),'changes':len(output['changes']),'counts':output['counts']},indent=2))
