"""Offline import; arguments point to the audited Phase 2 source bundle, never a runtime API."""
import argparse,csv,gzip,json,hashlib,pathlib,collections,urllib.parse,zipfile
p=argparse.ArgumentParser();p.add_argument('--workspace',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args();root=a.workspace;out=a.out;out.mkdir(parents=True,exist_ok=True)
pre=root/'Internet4All_Predevelopment';final=root/'Internet4All_Final_Predev';priority=root/'Internet4All_Priority_Model';transfer=root/'Internet4All_FIN_Transfer';
def load(p):return json.loads(p.read_text())
def rows(p):
 with p.open(newline='') as f:return list(csv.DictReader(f))
def compact(o):return json.dumps(o,ensure_ascii=True,separators=(',',':'),sort_keys=True).encode()
def write(p,o):p.write_bytes(gzip.compress(compact(o),compresslevel=9,mtime=0))
cat=load(pre/'internal_catalog_fixture.json'); catalog=sorted(cat.values(),key=lambda x:x['rank']); keys={k:v['rank']-1 for k,v in cat.items()}; byslug={v['slug']:v['rank']-1 for v in catalog};
# Explicit conditions, derived from FIN's November 23 provider-advertised guide; public strings are not raw evidence notes.
terms=['AutoPay pricing at eligible addresses.','AutoPay and paperless billing in eligible markets.','Includes an eligible $5 AutoPay discount.','Eligible new customers with applicable discounts; promotional pricing for 12 months. Taxes and fees may apply.','Offers and pricing depend on your service address.','Eligible AutoPay and mobile-plan discounts may apply. Check your address for pricing.','Eligible new customers; introductory pricing may apply.','Eligible AutoPay and paperless billing; offers vary by address.','Eligible AutoPay and paperless billing; advertised five-year promotional pricing.']
# Do not infer upload speeds, equipment, savings, contract or cap from old data.
for pid,v in cat.items():
 v['program']=pid;v['terms']=terms[v['rank']-1];v['plans']=[{'name':x['checkoutPlanName'],'speed':x['downloadMbps'],'price':x['monthlyUsd'],'limited':x['marketSpecificPromotion']} for x in v['plans']]
zips=load(pre/'public_zip_fixture.json');cities=load(pre/'public_city_fixture.json');areas=load(pre/'internal_neighborhood_route_fixture.json');
pricing={(r['zip'],keys[r['program']]):r['pricing_treatment'] for r in rows(final/'zip_offer_applicability.csv')}; rules=['ADVERTISED_PLAN_GUIDE_ADDRESS_QUALIFICATION_REQUIRED','NO_STATE_PRICE_GUIDE','CABLE_ONLY_NO_FIBER_PRICE','TECHNOLOGY_AND_ADDRESS_OFFER_CHECK']
coverage={};pairs=0
for z,v in zips.items():
 providers=[]
 for provider in v['providers']:
  i=byslug[provider['slug']];mask=sum(1 if t=='fiber' else 2 for t in provider['technologies']);rule=rules.index(pricing[(z,i)]);providers.append([i,mask,rule]);pairs+=1
 coverage[z]=[v['name'],v['state'],providers]
# Use source ZIP associations, not name matches or statewide fallbacks.
city={k:[v['name'],v['state'],v['zips']] for k,v in cities.items()}; area={v['sourceRoute']:[v['name'],v['state'],v['zips'],v['parentResearchRoute'],v['status']=='HOLD'] for v in areas}
assert (len(coverage),pairs,len(city),len(area))==(41209,26283,6125,13742)
# Internal map of reviewed city research sources. Preserve data provenance separately from the UI projection.
research={}; aliases={r['city']+'|'+r['state']:r['chosen_research_source'] for r in rows(pre/'city_alias_review.csv')};archive=root/'territory/FIN_RECOVERED_CONTENT_AND_COMMERCIAL_MERGE_PACKAGE_2026-11-25.zip'; statefiles={}
with zipfile.ZipFile(archive) as z:
 for r in rows(transfer/'city_targets_FIN_crosswalk.csv'):
  route=aliases.get(r['city']+'|'+r['state']) or r['fin_city_route'];st=r['state'];path=urllib.parse.urlsplit(r['url']).path.rstrip('/')
  if not route or '|' in route:continue
  fn=f'content-overlay/frontend/public/data/city-research/{st}.json'
  if fn not in z.namelist():continue
  if st not in statefiles:statefiles[st]=json.loads(z.read(fn))['cities']
  v=statefiles[st].get(route.split('/')[-1]);
  if not v:continue
  # Retain source facts for editorial adaptation, not direct customer display.
  facts=[x for x in [v.get('lead'),*(v.get('supporting') or [])] if isinstance(x,dict)]
  relevant=[{'zip':x.get('zip'),'category':x.get('category'),'period':x.get('period'),'detail':x.get('detail'),'refs':x.get('refs')} for x in facts if str(x.get('zip')) in city[path][2]][:4]
  if relevant:research[path]={'route':route,'facts':relevant}
write(out/'market-input.json.gz',{'version':1,'catalog':catalog,'zip':coverage,'city':city,'area':area});write(out/'city-editorial-evidence.json.gz',research)
meta={'source_commit':'84c2a6da6110a2ef16335482216917f15701b0ff','fin_pricing_commit':'8ca0fd7066ba1451ee1fc50c136ec855f2288505','fin_xfinity_commit':'b3f34ec7ebaa96b0c085d39c1e3e11f36cc7362e','fin_price_guide_blob':'17c1144a3136576ca89f37a34e25fb87132512d5','counts':{'zip':len(coverage),'positive_zip':sum(bool(v[2]) for v in coverage.values()),'pairs':pairs,'city':len(city),'area':len(area),'city_editorial_sources':len(research),'plans':sum(len(v['plans']) for v in catalog)},'sha256':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in out.glob('*.gz')}}
(out/'source-manifest.json').write_text(json.dumps(meta,indent=2)+'\n');print(json.dumps(meta,indent=2))
