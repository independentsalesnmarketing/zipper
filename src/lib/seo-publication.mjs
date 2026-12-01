/** Source-only publication decisions. A template candidate is not automatically indexable. */
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {getRouteRecord,getPostalRole,listRoutePaths,listLegacyPaths,getLegacyDisposition} from './geographic-routes.mjs';
import {getPhase5CandidatePaths,getPublicationDisposition} from './phase3-dispositions.mjs';
import {getCityMarket,getNeighborhoodMarket,getZipEvidence,getCommercialProviders,getZipMarket} from './commercial-market.mjs';
import {listHistoricalLocationPaths} from './historical-location-guides.mjs';
import {listHistoricalEditorialPaths} from './historical-editorial-guides.mjs';
import {listSupplementalExpansionPaths,getSupplementalExpansionFamily} from './supplemental-local.mjs';
export const SITE='https://internet-4-all.com';
export const normalizePath=p=>{if(typeof p!=='string'||!p.startsWith('/')||p.startsWith('//')||/[?#\\\s]/.test(p))return null;return p==='/404.html'?'/404':p.replace(/\/+$/,'')||'/';};
export const canonicalFor=p=>{const path=normalizePath(p);if(!path)throw Error('Invalid canonical path '+p);return SITE+(path==='/'?'/':path+'/');};
const inventory=JSON.parse(readFileSync(resolve('src/data/geography/original-template-inventory.json'),'utf8'));
const decisions=new Map(), records=new Map(listRoutePaths().map(p=>[p,getRouteRecord(p)]));
const candidate=new Set(getPhase5CandidatePaths());
const set=(path,family,decision,reason)=>decisions.set(path,{path,family,decision,reason});
const index=(p,f,r)=>set(p,f,'INDEX',r),utility=(p,f,r)=>set(p,f,'NOINDEX_FOLLOW',r);
const isIndex=p=>decisions.get(p)?.decision==='INDEX';
const setKey=zips=>[...new Set(zips)].sort().join(',');
const sameSet=(a,b)=>setKey(a)===setKey(b);
const cityRows=new Map();
for(const [p,r] of records)if(r.family==='city'&&candidate.has(p))cityRows.set(p,getCityMarket(r.market));
// The commercial territory is determined by the approved all-speed targeting ledger.
// No additional ZIP-count, partial-footprint, duplicate-provider-set or gigabit gate.
// Distinct content is supplied by the exact local identity, shopping evidence and ZIP/technology guide.
for(const [p,r] of records){
 if(!candidate.has(p)){set(p,r.family,'WITHHELD','UNRESOLVED_GEOGRAPHIC_EVIDENCE');continue;}
 if(r.family==='city'){
  const m=cityRows.get(p);if(!m?.providers.length)throw Error('Missing qualified city evidence '+p);
  index(p,r.family,'APPROVED_ALL_SPEED_CITY_TARGET_WITH_LOCAL_SHOPPING');
 }else if(r.family==='neighborhood'){
  const m=getNeighborhoodMarket(r.market);if(!m?.providers.length||!m.zips.length)throw Error('Missing qualified neighborhood evidence '+p);
  index(p,r.family,'VERIFIED_FIN_NAMED_AREA_WITH_ASSOCIATED_ZIP_SHOPPING');
 }else if(r.family==='provider-city'){
  const m=cityRows.get(r.parent);if(!m?.zips.some(z=>getZipEvidence(z).some(v=>v.slug===r.provider)))throw Error('Missing qualified provider-city evidence '+p);
  index(p,r.family,'ORIGINAL_INDIVIDUAL_PROVIDER_TARGET_WITH_LOCAL_SHOPPING');
 }else if(r.family==='zip'){
  if(getPostalRole(r.market)?.role!=='INDEPENDENT_ZIP_DETAIL'||!getZipEvidence(r.market).length)throw Error('Missing independent ZIP evidence '+p);
  index(p,r.family,'ORIGINAL_FIN_INDEPENDENT_ZIP_TARGET');
 }else if(['state','provider','provider-state','comparison'].includes(r.family))index(p,r.family,'SUPPORTED_DIRECTORY_OR_COMPARISON');
 else throw Error('Unclassified route family '+r.family);
}
// Inventory of actual supporting templates, not arbitrary legacy URL guesses.
const pendingStatic=new Set(['/internet-affordability-index','/business-internet','/bill-analyzer','/bill-shock','/switch','/tv-providers','/cable-tv','/bundles','/internet-and-phone','/speed-test']);
for(const p of inventory.staticPaths){if(p==='/provider-programs'){set(p,'support','REDIRECT','EXISTING_ASSISTANCE_EQUIVALENT');continue;}if(p==='/404'||pendingStatic.has(p))utility(p,'support',p==='/404'?'ERROR_PAGE':'LEGACY_CLAIMS_REQUIRE_SOURCE_REVIEW');else index(p,'support','RETAINED_SUPPORTING_TEMPLATE');}
const blogDir=resolve('src/content/blog'),categories=new Map();
for(const file of readdirSync(blogDir).filter(f=>f.endsWith('.md'))){const body=readFileSync(resolve(blogDir,file),'utf8');const fm=body.split('---')[1]||'';if(/^draft:\s*true\s*$/m.test(fm))continue;const category=fm.match(/^category:\s*["']?([a-z-]+)/m)?.[1];if(category)categories.set(category,(categories.get(category)||0)+1);index('/blog/'+file.slice(0,-3),'blog','REVIEWED_ARTICLE');}
for(const cat of ['guides','comparisons','news','tips','deals','technology','moving']){const p='/blog/category/'+cat;if(categories.get(cat))index(p,'blog-category','NONEMPTY_ARTICLE_CATEGORY');else utility(p,'blog-category','EMPTY_CATEGORY');}
for(const p of getCommercialProviders()){index('/deals/'+p.slug,'deals-provider','AUTHORIZED_PROVIDER_OFFER_GUIDE');utility('/speed-test/'+p.slug,'speedtest-provider','LEGACY_SPEED_CLAIMS_REQUIRE_REVIEW');}
for(const p of candidate){const r=records.get(p);if(r.family==='state')index('/cheap-internet/'+r.state.toLowerCase(),'cheap-state','SUPPORTED_STATE_PRICE_GUIDE');}
for(const slug of ['seniors','low-income','rural','gaming','streaming','apartments','students','work-from-home','small-business','large-households','smart-home'])utility('/internet-for/'+slug,'audience','LEGACY_GUIDE_CLAIMS_REQUIRE_REVIEW');
for(const slug of ['fiber','cable','dsl','satellite','5g','fixed-wireless'])utility('/internet-types/'+slug,'internet-type','LEGACY_TECHNOLOGY_CLAIMS_REQUIRE_REVIEW');
for(const slug of ['spectrum','xfinity','comcast','att','cox','frontier'])utility('/switch/'+slug+'-alternatives','switch-provider','LEGACY_PRICE_AND_CONTRACT_CLAIMS_REQUIRE_REVIEW');
// Exact historically clicked location URLs remain accessible even outside the commercial target.
// These narrowly selected lookup guides are not commercial landing pages.
for(const p of listHistoricalLocationPaths()){if(['INDEX','NOINDEX_FOLLOW','REDIRECT'].includes(decisions.get(p)?.decision))throw Error('Legacy location collision '+p);utility(p,'historical-location','EXACT_LEGACY_IDENTITY_AND_POSTAL_LOOKUP');}
for(const v of listHistoricalEditorialPaths()){if(['INDEX','NOINDEX_FOLLOW','REDIRECT'].includes(decisions.get(v.path)?.decision))throw Error('Legacy editorial collision '+v.path);set(v.path,v.family,v.index?'INDEX':'NOINDEX_FOLLOW','REVIEWED_HISTORICAL_EDUCATIONAL_OR_LOOKUP_GUIDE');}
// Supplemental publication is a distinct evidence-backed expansion; the nine wired candidate rules are unchanged.
// Existing historical routes are upgraded in place, never duplicated or mass redirected.
for(const p of listSupplementalExpansionPaths()){
 const old=decisions.get(p),family=getSupplementalExpansionFamily(p);
 if(old?.decision==='INDEX'&&!(old.family==='historical-provider'&&family==='historical-provider'))throw Error('Supplemental index collision '+p);
 if(old?.decision==='REDIRECT'||old?.decision==='WITHHELD')throw Error('Supplemental original hold/redirect collision '+p);
 index(p,family,'SUPPLEMENTAL_EXACT_POSTAL_NETWORK_EVIDENCE_AND_LOCAL_COMPARISON');
}
// Same-name, same-parent neighborhood duplicates: retain both pages for shoppers.
// Prefer the original URL for organic search; do not merge ZIP evidence or redirect
// until geographic reconciliation confirms the appropriate scope.
export const metadataNeighborhoodAliases=JSON.parse(readFileSync(resolve('src/data/geography/metadata-neighborhood-aliases.json'),'utf8'));
for(const {alternate,preferred} of metadataNeighborhoodAliases){
 const a=records.get(alternate),b=records.get(preferred);
 if(a?.family!=='neighborhood'||b?.family!=='neighborhood'||a.name!==b.name||a.parent!==b.parent||a.state!==b.state||a.legacy||!b.legacy||!isIndex(alternate)||!isIndex(preferred))throw Error('Invalid metadata neighborhood alias '+alternate);
 utility(alternate,'neighborhood','SAME_NAMED_NEIGHBORHOOD_PREFER_HISTORICAL_URL');
}
export function getSeoDisposition(path){return decisions.get(normalizePath(path))||null;}
export function listSeoDispositions(){return [...decisions.values()].sort((a,b)=>a.path.localeCompare(b.path));}
export function isIndexable(path){return isIndex(normalizePath(path));}
export function listIndexablePaths(){return listSeoDispositions().filter(r=>r.decision==='INDEX').map(r=>r.path);}
export function listRenderablePaths(){return listSeoDispositions().filter(r=>['INDEX','NOINDEX_FOLLOW','REDIRECT'].includes(r.decision)).map(r=>r.path);}
// Identity-preserving replacements only; never infer equivalents from a similar name or ZIP alone.
const exactSources=new Map();
for(const [p,r] of records){if(!candidate.has(p)||!['city','neighborhood'].includes(r.family))continue;const s=r.family==='neighborhood'?r.market:r.source;if(!s)continue;const arr=exactSources.get(s)||[];arr.push(p);exactSources.set(s,arr);}
const explicitRedirects=new Map([['/provider-programs','/low-income-internet/']]);
const gsc=JSON.parse(readFileSync(resolve('src/data/geography/search-console-positive-2026-11-27.json'),'utf8'));
const observedByPath=new Map();
for(const r of gsc.urls){const u=new URL(r.url);if(!['internet-4-all.com','www.internet-4-all.com'].includes(u.hostname))throw Error('Unexpected Search Console host');const p=normalizePath(u.pathname);if(!p)throw Error('Invalid historical path');const a=observedByPath.get(p)||[];a.push(r);observedByPath.set(p,a);}
const visibility=JSON.parse(gunzipSync(Buffer.from(readFileSync(resolve('src/data/geography/search-console-visibility-2026-11-27.b64'),'utf8').trim(),'base64')));
const historicalPaths=new Set([...Object.keys(visibility.baseline.rows),...Object.keys(visibility.recent.rows)]);
const legacyRows=[];
const oldPaths=new Set(listLegacyPaths());
for(const path of new Set([...oldPaths,...observedByPath.keys(),...historicalPaths])){
 const old=getLegacyDisposition(path)||['observed_extra','','','',false],d=decisions.get(path),observed=observedByPath.get(path)||[],positive=old[4]===true||observed.length>0||(visibility.baseline.rows[path]?.[0]||0)>0||(visibility.recent.rows[path]?.[0]||0)>0;
 let action,reason,destination=null;
 if(explicitRedirects.has(path)){action='EXACT_REDIRECT';destination=explicitRedirects.get(path);reason='EXISTING_ASSISTANCE_EQUIVALENT';}
 else if(d&&['INDEX','NOINDEX_FOLLOW'].includes(d.decision)){action=d.decision==='INDEX'?'RETAIN_INDEXABLE':'RETAIN_SHOPPING_OR_REVIEW';reason=d.reason;}
 else if(old[0]==='zip'&&/^\/internet-providers\/zip\/\d{5}$/.test(path)&&getPostalRole(old[3])&&path.endsWith('/'+old[3])){destination='/check-availability/?zip='+old[3];if(positive){action='EXACT_REDIRECT';reason='HISTORICAL_POSITIVE_EXACT_ZIP_LOOKUP';}else{action='ZIP_LOOKUP_REVIEW';reason='EXACT_POSTAL_LOOKUP_REPLACEMENT_NOT_YET_RELEASED';}}
 else {const matches=(exactSources.get(old[2])||[]).filter(p=>{const r=records.get(p),m=r.family==='city'?cityRows.get(p):getNeighborhoodMarket(r.market);return old[3]&&sameSet(old[3].split(';'),m.zips);});
  if(matches.length===1){action='EXACT_REDIRECT';destination=canonicalFor(matches[0]).slice(SITE.length);reason='EXACT_FIN_IDENTITY_AND_ZIP_SET';}
  else {action='MANUAL_REVIEW';reason=d?.decision==='WITHHELD'?'GEOGRAPHIC_HOLD':'NO_PROVEN_EQUIVALENT';}}
 legacyRows.push({path,family:old[0],inLegacyInventory:oldPaths.has(path),historicalPositiveClick:positive,clickCount:observed.length?observed.reduce((n,r)=>n+r.clicks,0):null,observedUrls:observed.map(r=>r.url),baseline:visibility.baseline.rows[path]??null,recent:visibility.recent.rows[path]??null,action,reason,destination});
}
// Keep the legacy ledger complete. A proposed ZIP lookup is not a blanket HTTP redirect.
export function listLegacySeoDispositions(){return legacyRows;}
export function listProposedRedirects(){return legacyRows.filter(r=>r.action==='EXACT_REDIRECT').map(({path,destination,reason})=>({from:path,to:destination,status:301,reason}));}
export function listUnresolvedPositivePaths(){return legacyRows.filter(r=>r.historicalPositiveClick&&['MANUAL_REVIEW','ZIP_LOOKUP_REVIEW'].includes(r.action));}
export function publicationSummary(){const counts={},families={},legacy={},positive={};for(const r of decisions.values()){counts[r.decision]=(counts[r.decision]||0)+1;const f=families[r.family]??={};f[r.decision]=(f[r.decision]||0)+1;}for(const r of legacyRows){legacy[r.action]=(legacy[r.action]||0)+1;if(r.historicalPositiveClick)positive[r.action]=(positive[r.action]||0)+1;}return {counts,families,legacy,positive,knownLegacy:oldPaths.size,observedExtraPaths:legacyRows.length-oldPaths.size,observedUrlCount:gsc.urls.length,observedPathCount:observedByPath.size,observedClicks:gsc.urls.reduce((n,r)=>n+r.clicks,0),gscPeriod:{from:gsc.from,through:gsc.through},searchVisibility:{baselinePaths:Object.keys(visibility.baseline.rows).length,recentPaths:Object.keys(visibility.recent.rows).length,baselinePeriod:[visibility.baseline.from,visibility.baseline.through],recentPeriod:[visibility.recent.from,visibility.recent.through]},postalLookupCount:41209,proposedRedirects:listProposedRedirects().length,unresolvedPositive:listUnresolvedPositivePaths().length,releaseAuthorized:false};}
