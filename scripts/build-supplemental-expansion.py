import csv, gzip, json, base64, hashlib, zipfile, pathlib, re, collections, sys
from urllib.parse import urlsplit
import argparse
parser=argparse.ArgumentParser(description='Rebuild supplemental source from exact archived inputs; outputs go to a separate directory.')
parser.add_argument('--repo',type=pathlib.Path,required=True);parser.add_argument('--source-dir',type=pathlib.Path,required=True);parser.add_argument('--baseline-paths',type=pathlib.Path,required=True);parser.add_argument('--old-zip-mask',type=pathlib.Path,required=True);parser.add_argument('--output',type=pathlib.Path,required=True)
args=parser.parse_args();ROOT=args.repo;SOURCE=args.source_dir;OUT=args.output; (OUT/'src/data/commercial').mkdir(parents=True,exist_ok=True);(OUT/'planning').mkdir(parents=True,exist_ok=True)
raw=SOURCE/'Internet4ALL_COMPLETE_NATIONAL_FCC_ALL_PROVIDERS_DATA_2026-10-24.zip'
city_file=SOURCE/'02_ALL_19184_EXISTING_CITIES_WITH_PROVIDER_ZIP_COUNTS.csv'; screen_file=SOURCE/'I4A_Wireless_Starlink_Territory_Screen.csv'
state_names=dict(re.findall(r"([A-Z]{2}):'([^']+)'",(ROOT/'src/lib/providers.ts').read_text().split('export const stateNames')[1].split(';')[0])); state_names['DC']='District of Columbia'
state_slug=lambda st:state_names[st].lower().replace(' ','-')
market=json.load(gzip.open(ROOT/'src/data/commercial/market-input.json.gz')); registry=json.load(gzip.open(ROOT/'src/data/geography/route-manifest.json.gz')); baseline=json.load(open(args.baseline_paths)); old_index=set(baseline['index']); old_render=set(baseline['render']); postal=market['zip']; old_evidence=json.load(open(args.old_zip_mask)); old_mask=gzip.decompress(base64.b64decode(old_evidence['masks'])); mask=bytearray(old_mask)
# FRNs and technology codes identify the filed NETWORK, not a retail eligibility claim.
identity={('AT&T','0005937974',71):0,('Starlink','0026043968',61):1,('T-Mobile','0006945950',71):2}; slugs=['att-air','starlink','tmobile-5g']; bits=[1,2,8]; records={}; source_count=0; rawcounts=[0]*3; wired=collections.defaultdict(dict)
with zipfile.ZipFile(raw) as arc:
 member=next(n for n in arc.namelist() if '424080' in n)
 import io
 with arc.open(member) as f:
  for r in csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig')):
   source_count+=1; z=r['zcta']; t=int(r['technology_code']); total=int(r['zip_total_bsls']); ptotal=int(r['provider_total_bsls']); served=int(r['provider_served_bsls']); name=r['provider_as_filed']; k=identity.get((name,r['frn'],t))
   if k is not None and ptotal>0:rawcounts[k]+=1
   if z not in postal or postal[z][1] not in state_names or total<=0:continue
   row=records.setdefault(z,[total,[0,0],[0,0],[0,0],[]]); assert row[0]==total,(z,total,row[0])
   if k is not None and ptotal>0:
    assert row[k+1]==[0,0],(z,k);row[k+1]=[ptotal,served]
    mask[int(z)]|=bits[k]
   if t in (10,40,50,70,71,72) and ptotal>0:
    # retain strongest report for an exact as-filed name and technology; never sum overlapping FRNs.
    entry=wired[z].get((name,t),[0,0]);wired[z][(name,t)]=max(entry,[ptotal,served],key=lambda a:(a[1],a[0]))
assert source_count==424080
# Air and Starlink are exact reproductions of their old masks, not new guesses.
assert all((b&3)==(a&3) for a,b in zip(old_mask,mask))
for z,row in records.items():
 competitors=wired[z]; top=sorted(((name,t,ptotal,served) for (name,t),(ptotal,served) in competitors.items() if t in (40,50)),key=lambda x:(-x[3],-x[2],x[0],x[1]))[:3]
 # compare all wired reporters including DSL in distinct count, and all terrestrial records by tech.
 row[4]=[list(x) for x in top];row.append(len({n for (n,t) in competitors if t in (10,40,50)}));row.append(len({n for (n,t) in competitors if t in (70,71,72)}));row.append(int(any(t in (40,50) and (served>=1000 or served/row[0]>=.25) for (n,t),(ptotal,served) in competitors.items())))
counts=[sum(1 for b in mask if b&bit) for bit in bits];assert counts[:2]==[27173,32742]
source={'period':'2025-12-31','archive':'Internet4ALL_COMPLETE_NATIONAL_FCC_ALL_PROVIDERS_DATA_2026-10-24.zip','sha256':hashlib.sha256(raw.read_bytes()).hexdigest(),'sourceRows':source_count,'rawProviderRows':dict(zip(slugs,rawcounts)),'matchedUSPostalCounts':dict(zip(slugs,counts)),'definition':'Exact FCC reporter + FRN + technology, positive modeled provider BSL. H3-to-ZCTA modeled estimates include non-residential locations and are not retail address qualification. Served BSL is at least 100/20, not plan maximum.','sourceUrl':'https://hub.arcgis.com/maps/e1343efcefc344709057260ee57290a0','historicalPopulation':'Archived Census 2022 ACS/USPS associations as recorded in I4A_Wireless_Starlink_Territory_Screen.csv; exclude fallback or unknown populations from publication.'}
# Exact archived city-path to associated postal codes; do not manufacture identities from approximate labels.
cross={}
with city_file.open(encoding='utf-8-sig') as f:
 for r in csv.DictReader(f):
  p=urlsplit(r['existing_city_url']).path.rstrip('/');cross[p]=r['site_zip_codes'].split(';')
for p,row in market['city'].items():cross.setdefault(p,row[2])
# Newly eligible geography is distinct from commercial lookup. Keep withheld original registry routes withheld.
# Re-evaluate the whole named-market screen with the real technology evidence; do not apply a URL quota.
cities={}; exclusions=collections.Counter(); source_match=collections.Counter(); provider_details=collections.Counter(); prior_paths=set();oldcandidate=json.load(open(ROOT/'planning/supplemental-expansion-candidate-ledger.json'))
with screen_file.open(encoding='utf-8-sig') as f:
 for r in csv.DictReader(f):
  path=r['path']; st=r['state'];name=r['city']; pop=int(float(r['population'] or '0')); fallback=r['population_estimate_or_unknown']!='False'; oldcity=path in old_index
  if st not in state_names:exclusions['outside_50_states_dc']+=1;continue
  if not oldcity and path in registry:exclusions['original_identity_hold']+=1;continue
  if fallback or pop<=0:exclusions['unverified_population']+=1;continue
  rawzips=cross.get(path)
  if not rawzips:exclusions['missing_exact_archived_path_crosswalk']+=1;continue
  zz=sorted(set(z for z in rawzips if z in postal and postal[z][1]==st)); zv=[z for z in zz if z in records]
  if not zz or not zv:exclusions['no_matching_zcta_evidence']+=1;continue
  # All associated USPS areas are the denominator; H3 evidence exists only for matched ZCTAs.
  # Do not relabel ZIP-association share as population or household coverage.
  demand=int(r['baseline_impressions'])>=25 or int(r['historical_clicks'])>0 or int(r['recent_impressions'])>=10
  rural=len([z for z in zv if records[z][7]==0])>=max(1,(len(zz)+1)//2)
  eligible=0
  for i,bit in enumerate(bits):
   pos=[z for z in zv if records[z][i+1][0]>0]; strong=[z for z in pos if records[z][i+1][0]/records[z][0]>=.25]
   hist=r[['air_provider_history','starlink_provider_history','tmobile_provider_history'][i]]=='True'
   if pop>=25000:ok=len(pos)/len(zz)>=.30 and sum(records[z][i+1][0] for z in pos)>=100
   elif pop>=5000:ok=len(pos)/len(zz)>=.50 and sum(records[z][i+1][0] for z in pos)>=100
   elif pop>=1000:ok=(len(strong)/len(zz)>=.50 and rural) or (bool(pos) and (demand or hist))
   else:ok=bool(pos) and (int(r['historical_clicks'])>0 or hist)
   if ok:eligible|=bit;provider_details[slugs[i]]+=1
  if not eligible:exclusions['insufficient_local_signal']+=1;continue
  # Local provider pages have distinct coverage, comparison and conversion details. Each must have a general city page or existing canonical.
  # Avoid reclassifying an original held identity. A historically preserved noindex route is eligible only with the exact archived identity above.
  cities[path]=[name,st,pop,zz,eligible,not oldcity];source_match['qualified']+=1
# For every state use only exact postal state, matched ZCTA. State pages are provider-specific comparison guides, not a blanket service promise.
states={}
for st in sorted(state_names):
 z=sorted(z for z in records if postal[z][1]==st);m=0
 for zz in z:m|=mask[int(zz)]&11
 if m:states[st]=[state_names[st],state_slug(st),m,('/internet-providers/'+state_slug(st)) not in old_index]
assert len(states)==51
# These 3 provider pages plus unique deals/comparison pages; preserve national Starlink and Air paths exactly.
new_paths={}; all_paths={}
def add(p,f,overwrite=False):
 assert p not in all_paths,p
 if not overwrite and p in old_index:return
 all_paths[p]=f
 if p not in old_index:new_paths[p]=f
for slug in slugs:add('/provider/'+slug,'historical-provider',True);add('/deals/'+slug,'deals-provider')
for a,b in [('att-air','starlink'),('starlink','tmobile-5g'),('att-air','tmobile-5g')]:add('/compare/'+a+'-vs-'+b,'comparison')
for st, (n,s,m,new) in states.items():
 if new:add('/internet-providers/'+s,'state')
 for slug,bit in zip(slugs,bits):
  if m&bit:add('/provider/'+slug+'/'+s,'provider-state')
for p,(name,st,pop,zips,m,new) in cities.items():
 if new:add(p,'city')
 for slug,bit in zip(slugs,bits):
  if m&bit:add('/provider/'+slug+'/'+p.rsplit('/',1)[1],'provider-city')
# Avoid collisions with original template route registry and released indexable paths.
assert not set(new_paths)&old_index
assert not set(new_paths)&set(registry),sorted(set(new_paths)&set(registry))[:5]
# Compact build-only data, not downloaded by browsers. Split ZIP and city evidence into separate gzip-base64 JSON for GitHub transport.
def gzjson(obj):return base64.b64encode(gzip.compress(json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode(),mtime=0)).decode()
manifest={'schema':2,'source':source,'counts':dict(zip(slugs,counts)),'sourceGitBlob':old_evidence['sourceGitBlob'],'sourcePeriod':source['period'],'encoding':'gzip-base64-100000-byte-bitmask','masks':base64.b64encode(gzip.compress(bytes(mask),mtime=0)).decode()}
(OUT/'src/data/commercial/supplemental-zip-evidence.json').write_text(json.dumps(manifest,separators=(',',':'))+'\n')
# Keep original archived input file unchanged. New evidence file is source only.
for name,obj in [('supplemental-local-zcta-v2.json',{'source':source,'rows':records}),('supplemental-local-city-v2.json',{'cities':cities,'states':states,'paths':all_paths})]:
 data=gzjson(obj); descriptor={'schema':2,'encoding':'gzip-base64-json'}
 if name=='supplemental-local-zcta-v2.json':
  names=[]
  for i,start in enumerate(range(0,len(data),350000),1):
   part=f'supplemental-local-zcta-v2-part-{i}.json'; names.append(part);(OUT/'src/data/commercial'/part).write_text(json.dumps({'data':data[start:start+350000]},separators=(',',':'))+'\n')
  descriptor['parts']=names
 else:descriptor['data']=data
 (OUT/'src/data/commercial'/name).write_text(json.dumps(descriptor,separators=(',',':'))+'\n')
summary={'status':'SOURCE_QUALIFIED_CANDIDATES_PENDING_FULL_RENDER_AND_RELEASE','source':source,'populationScreenRows':20716,'exclusions':dict(exclusions),'qualifiedCityIdentities':len(cities),'newGeneralCities':sum(v[5] for v in cities.values()),'providerCityCounts':dict(provider_details),'newPathsByFamily':dict(collections.Counter(new_paths.values())),'additionalIndexableCandidates':len(new_paths),'baselineIndexable':len(old_index),'revisedIndexableCandidateInventory':len(old_index)+len(new_paths),'restoredExistingAccessiblePaths':len(set(new_paths)&old_render),'releaseAuthorized':False,'stateCoverageCounts':{st:sum(1 for z in records if postal[z][1]==st) for st in states},'qualificationRules':{'25000+':'positive network evidence in ≥30% of associated postal ZIPs; ≥100 modeled BSL across distinct ZCTAs','5000–24999':'positive network evidence in ≥50% of associated postal ZIPs; ≥100 modeled BSL','1000–4999':'strong modeled evidence in ≥50% of associated ZIPs and majority lacks substantial wired 100/20 report, or historical search/provider-specific signal','<1000':'historical click or provider-specific history and positive network evidence','identity':'exact legacy city path + same-state postal crosswalk + nonfallback historical population; original unresolved registry holds never overridden'}}
(OUT/'planning/supplemental-expansion-v2-summary.json').write_text(json.dumps(summary,indent=2,ensure_ascii=False)+'\n');print(json.dumps({k:v for k,v in summary.items() if k not in ['source','stateCoverageCounts','qualificationRules']},indent=2));print('data sizes',[(p.name,p.stat().st_size) for p in (OUT/'src/data/commercial').glob('supplemental*')]);print('states per provider',dict(zip(slugs,[sum(bool(v[2]&b) for v in states.values()) for b in bits])))
