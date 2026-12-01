"""Offline route reconciliation from audited Phase 2 and FIN/legacy inputs.
No live changes. All route decisions are staging-only; no redirects inferred.
"""
import argparse,csv,gzip,json,hashlib,collections
from pathlib import Path
from urllib.parse import urlsplit
p=argparse.ArgumentParser();p.add_argument('--workspace',type=Path,required=True);p.add_argument('--market',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args(); b=a.workspace;o=a.out;o.mkdir(parents=True,exist_ok=True)
pre=b/'Internet4All_Predevelopment';fin=b/'Internet4All_FIN_Transfer';final=b/'Internet4All_Final_Predev';inv=b/'Internet4All_30pct_Resolved_Inventory'
def rows(path):
 with path.open(newline='') as f:return list(csv.DictReader(f))
def path(s):return urlsplit(s).path.rstrip('/') or '/'
def split(s):return sorted(set(x for x in s.replace(';','|').split('|') if x))
def dump(name,obj):
 data=json.dumps(obj,sort_keys=True,separators=(',',':'),ensure_ascii=True).encode();(o/name).write_bytes(gzip.compress(data,mtime=0,compresslevel=9))
def writecsv(name,rs):
 with (o/name).open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(rs[0]));w.writeheader();w.writerows(rs)
raw=json.loads(gzip.decompress(a.market.read_bytes()));catalog={p['program']:p['slug'] for p in raw['catalog']};zipdata=raw['zip'];citydata=raw['city'];areas=raw['area'];routes=rows(pre/'geographic_route_candidate_ledger.csv');legacy=rows(pre/'all_legacy_url_review_ledger.csv');old={r['path']:r for r in legacy};assert len(old)==69803
cflags={path(r['url']):r for r in rows(final/'city_coverage_reconciliation.csv')};zflags={r['zip']:r for r in rows(final/'selected_zip_coverage_reconciliation.csv')};nflags={r['fin_route']:r for r in rows(final/'neighborhood_scope_reconciliation.csv')};ziproles={r['zip']:r for r in rows(fin/'all_FIN_zip_roles_target_crosswalk.csv')};aliases={r['city']+'|'+r['state']:r['chosen_research_source'] for r in rows(pre/'city_alias_review.csv')}
parents=collections.defaultdict(list);source_city={}
for r in rows(fin/'city_targets_FIN_crosswalk.csv'):
 key=path(r['url']);f=aliases.get(r['city']+'|'+r['state'],r['fin_city_route']);source_city[key]=f
 if f and '|' not in f:parents[f].append(key)
legacy_n={path(r['legacy_url']):r for r in rows(pre/'legacy_neighborhood_identity_review.csv')}
statepaths={r['identity']:r['candidate_path'] for r in routes if r['family']=='state'}
providerpaths={r['identity']:r['candidate_path'] for r in routes if r['family']=='provider'}
manifest={}; audit=[]
# stable, exact route identities; internal flags never rendered directly
for r in routes:
 f,i,u=r['family'],r['identity'],r['candidate_path'];assert u not in manifest
 name=state=parent=market=provider=source='';zips=[];hold=[];scope='';coverage='NONE';legacyMatch=u in old
 if f=='city':
  name,state,zips=citydata[i];market=i;source=source_city[i];parent=statepaths[state];scope='ZIP_CLUSTER';coverage='ZIP_CLUSTER_NO_MUNICIPAL_PERCENTAGE'
  if cflags[i]['evidence_status']=='MODEL_DISAGREEMENT_REVIEW':hold.append('COVERAGE_DISAGREEMENT')
  if cflags[i]['strict_gig_threshold_corroboration']!='True':hold.append('GIG_THRESHOLD_NOT_CORROBORATED')
 elif f=='neighborhood':
  name,state,zips,source,blocked=areas[i];market=i;scope='ASSOCIATED_ZIPS_ONLY';coverage='NO_NEIGHBORHOOD_PERCENTAGE';nf=nflags[i]
  options=[k for k in parents.get(source,[]) if citydata[k][1]==state and set(citydata[k][2])&set(zips)]
  if len(options)==1:parent=options[0]
  else:parent=statepaths.get(state,'');hold.append('PARENT_IDENTITY_REVIEW')
  if blocked:hold.append('NEIGHBORHOOD_EVIDENCE_HOLD')
  if nf['scope_treatment']=='MAPPED_GEOGRAPHY_VERIFY_EVIDENCE_BEFORE_LOCAL_CLAIMS':hold.append('POLYGON_SCOPE_NOT_VALIDATED')
  if legacyMatch:
   match=legacy_n.get(u)
   if not match or match['match_status']!='ZIP_CORROBORATED_UNIQUE' or match['fin_candidates']!=i or not set(split(match['linked_zips']))&set(zips):hold.append('LEGACY_IDENTITY_REVIEW')
 elif f=='zip':
  name,state,_=zipdata[i];zips=[i];market=i;scope='ZIP';coverage='ZIP_SCOPE_REVIEW';zf=zflags[i];source=ziproles[i]['primary_research_destination'];parent=statepaths.get(state,'')
  # Only use a known city containing the ZIP; do not choose arbitrarily among multiple cities.
  if zf['status']=='HOLD_COVERAGE_REVIEW':hold.append('COVERAGE_DISAGREEMENT')
  if zf['strict_gig_threshold_corroboration']!='True':hold.append('GIG_THRESHOLD_NOT_CORROBORATED')
 elif f=='provider-city':
  pid,url=i.split('|',1);market=path(url);provider=catalog[pid];name,state,zips=citydata[market];parent=market;scope='ZIP_CLUSTER';coverage='ZIP_CLUSTER_NO_MUNICIPAL_PERCENTAGE'
  if cflags[market]['evidence_status']=='MODEL_DISAGREEMENT_REVIEW':hold.append('COVERAGE_DISAGREEMENT')
  if cflags[market]['strict_gig_threshold_corroboration']!='True':hold.append('GIG_THRESHOLD_NOT_CORROBORATED')
 elif f=='provider-state':
  pid,state=i.split('|',1);provider=catalog[pid];parent=providerpaths[pid];market=state;scope='STATE';coverage='NO_NUMERIC_COVERAGE';name=state
 elif f=='state':state=i;market=i;name=state;scope='STATE';coverage='NO_NUMERIC_COVERAGE'
 elif f=='provider':provider=catalog[i];market=provider;name=next(p['name'] for p in raw['catalog'] if p['program']==i);scope='NATIONAL'
 assert all(z in zipdata for z in zips), (u,[z for z in zips if z not in zipdata])
 if state and zips and any(zipdata[z][1]!=state for z in zips):hold.append('CROSS_STATE_ZIP_REVIEW')
 if f in ('city','zip','neighborhood','provider-city') and not any(zipdata[z][2] for z in zips):hold.append('NO_POSITIVE_ZIP_EVIDENCE')
 if f=='provider-city':assert any(any(raw['catalog'][idx]['slug']==provider for idx,_,_ in zipdata[z][2]) for z in zips),u
 # Internal staging status: holds are not deleted; scope/coverage claims not cleared by route creation.
 status='REVIEW' if hold else 'STAGED';manifest[u]={'family':f,'identity':i,'market':market,'name':name,'state':state,'parent':parent,'provider':provider,'scope':scope,'coverage':coverage,'status':status,'holds':sorted(set(hold)),'legacy':legacyMatch,'source':source}
# Preserve 22 evidence-backed comparisons; retain other supporting pages for template review.
for r in rows(inv/'national_comparison_pages.csv'):
 u=path(r['url']);assert u not in manifest;manifest[u]={'family':'comparison','identity':r['program_a']+'|'+r['program_b'],'market':'','name':'','state':'','parent':'','provider':'','scope':'NATIONAL','coverage':'NONE','status':'STAGED','holds':[],'legacy':u in old,'source':''}
# Explicit legacy disposition, with no automatic redirects. No blanket noindex.
for r in legacy:
 u=r['path'];m=manifest.get(u);f=r['page_family'];n=legacy_n.get(u);dest='';decision=''
 if m:
  decision='RETAIN_EXISTING_PATH_REVIEW' if m['status']=='REVIEW' else 'RETAIN_EXISTING_PATH_STAGED';dest=u
 elif f=='zip':
  z=u.rsplit('/',1)[-1];role=ziproles.get(z,{});decision='PRESERVE_ZIP_LOOKUP_REVIEW';dest=role.get('primary_research_destination','') # FIN evidence identifier, NOT a redirect
 elif f=='neighborhood':
  if n and n['qualifying_zips']:
   decision='PRESERVE_TARGET_NEIGHBORHOOD_IDENTITY_REVIEW';dest=n['fin_candidates']
  else:decision='PRESERVE_LEGACY_GEOGRAPHY_REVIEW';dest=n['fin_candidates'] if n else ''
 elif f=='city':decision='PRESERVE_LEGACY_GEOGRAPHY_REVIEW'
 else:decision='PRESERVE_SUPPORTING_CONTENT_REVIEW'
 audit.append({'path':u,'family':f,'disposition':decision,'candidate_or_research_reference':dest,'linked_zips':r['linked_zips'],'known_positive_clicks':r['known_positive_clicks'],'redirect_authorized':False})
# All FIN postal roles preserved; resolve references only when exact staged city identity and matching ZIP exists.
byzip=collections.defaultdict(list)
for u,v in citydata.items():
 for z in v[2]:byzip[z].append(u)
area_paths={v['identity']:u for u,v in manifest.items() if v['family']=='neighborhood'}
postal={}
for z,rz in ziproles.items():
 if z not in zipdata:continue
 u='/internet-providers/zip/'+z;refs=[];research=rz['primary_research_destination'];dest=''
 if u in manifest:dest=u
 elif research in parents:
  matches=[p for p in parents[research] if p in byzip[z]]
  if len(matches)==1:dest=matches[0]
 for ref in split(rz['all_research_destinations']):
  refs.extend(k for k in parents.get(ref,[]) if z in citydata[k][2])
  area_path=area_paths.get(ref)
  if area_path and z in areas[ref][2]:refs.append(area_path)
 postal[z]={'role':rz['locked_role'],'destination':dest,'related':sorted(set(refs)),'lookup':True}
for z in zipdata:postal.setdefault(z,{'role':'LOOKUP_ONLY','destination':'','related':[],'lookup':True})
# Preserve actual original page templates independently; supporting content is reviewed in Phase 5/8.
original_templates=json.loads((pre/'original_template_inventory.json').read_text())
static_paths=sorted('/'+f[:-6].removesuffix('/index') if f!='index.astro' else '/' for f in original_templates if '[' not in f)
(o/'original-template-inventory.json').write_text(json.dumps({'templates':original_templates,'staticPaths':static_paths,'legacySupportingReview':[r['path'] for r in audit if r['disposition']=='PRESERVE_SUPPORTING_CONTENT_REVIEW']},indent=2)+'\n')
assert len(manifest)==30439 and len(audit)==69803 and len(postal)==41209
assert all(not v['parent'] or v['parent'] in manifest for v in manifest.values())
assert all(not v['destination'] or v['destination'] in manifest for v in postal.values())
assert all(u in manifest for v in postal.values() for u in v['related'])
assert all(not r['redirect_authorized'] for r in audit)
assert all(m['status'] in ('STAGED','REVIEW') for m in manifest.values())
dump('route-manifest.json.gz',manifest);dump('legacy-dispositions.json.gz',{r['path']:[r['family'],r['disposition'],r['candidate_or_research_reference'],r['linked_zips'],r['known_positive_clicks']=='True'] for r in audit});dump('postal-roles.json.gz',postal)
writecsv('route_manifest_review.csv',[{'path':u,**{**m,'holds':'|'.join(m['holds'])}} for u,m in manifest.items()]);writecsv('legacy_dispositions.csv',audit)
summary={'source_commit':'9f8308c400151e32c6117f188a7eb5ef7cb981d0','routes':len(manifest),'families':dict(collections.Counter(v['family'] for v in manifest.values())),'status':dict(collections.Counter(v['status'] for v in manifest.values())),'holds':dict(collections.Counter(h for v in manifest.values() for h in v['holds'])),'legacy':len(audit),'legacy_dispositions':dict(collections.Counter(r['disposition'] for r in audit)),'legacy_positive_clicks':sum(r['known_positive_clicks']=='True' for r in audit),'postal_records':len(postal),'postal_roles':dict(collections.Counter(v['role'] for v in postal.values())),'postal_destinations':sum(bool(v['destination']) for v in postal.values()),'named_conversion_qualified':sum(r['qualifies_30_1000']=='True' and r['locked_role']=='NAMED_GEOGRAPHY_REVIEW_AND_ZIP_LOOKUP' for r in ziproles.values()),'named_conversion_qualified_with_area':sum(r['qualifies_30_1000']=='True' and r['locked_role']=='NAMED_GEOGRAPHY_REVIEW_AND_ZIP_LOOKUP' and any(manifest[u]['family']=='neighborhood' for u in postal[z]['related']) for z,r in ziproles.items() if z in postal),'legacy_unmatched_qualifying_neighborhoods':sum(bool(r['qualifying_zips']) and r['match_status']=='UNMATCHED' for r in legacy_n.values()),'original_templates':len(original_templates),'static_template_paths':len(static_paths),'automatic_redirects':0,'release_authorized':False,'sha256':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in o.glob('*.gz')}}
(o/'manifest-summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
