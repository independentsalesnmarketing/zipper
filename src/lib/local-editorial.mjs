/** Public, dated editorial context, restricted to the city's own ZIP inventory. */
const allowed=new Set(['FIBER_CABLE_REPORTED_SPEED_GAP','V11_DOWNLOAD_COMPARISON','LOCAL_FIBER_CABLE_FOOTPRINT_GAP','FIBER_CABLE_ASYMMETRY','DIFFERENT_REPORTED_SPEED_TIERS','V11_UPLOAD_COMPARISON','CURRENT_NEIGHBOR_FIBER_GAP','CURRENT_NEIGHBOR_CABLE_GAP','STATE_RELATIVE_FIBER_FOOTPRINT']);
// Extract only measurable facts from the transferred record. Never render the imported prose.
function shoppingFact(f){
 const d=f.detail, speeds=[...d.matchAll(/([\d,]+) Mbps/g)].map(m=>m[1]),pct=[...d.matchAll(/([\d.]+)%/g)].map(m=>m[1]),near=d.match(/bordering ZIP (\d{5})/);
 switch(f.category){
 case 'FIBER_CABLE_REPORTED_SPEED_GAP':case 'V11_DOWNLOAD_COMPARISON':return speeds.length>=2?`Fiber and cable reports show different maximum download tiers (${speeds[0]} and ${speeds[1]} Mbps). Compare the speed you can actually order and its monthly cost.`:'Compare the fiber and cable speed tiers for your home.';
 case 'LOCAL_FIBER_CABLE_FOOTPRINT_GAP':case 'FIBER_CABLE_ASYMMETRY':return pct.length>=2?`Fiber and cable do not have the same local reach: the compared network reports show ${pct[0]}% and ${pct[1]}% of modeled locations, respectively. Check the connection offered at your address.`:'Compare connection types before choosing your plan.';
 case 'V11_UPLOAD_COMPARISON':return speeds.length>=2?`The compared networks report upload ceilings of ${speeds[0]} and ${speeds[1]} Mbps. For video calls or large files, compare upload performance as well as monthly price.`:'Compare upload performance for working from home.';
 case 'DIFFERENT_REPORTED_SPEED_TIERS':return speeds.length>=2?`Local network records distinguish ${speeds[0]} Mbps from ${speeds[1]} Mbps service. Check whether the higher tier is offered at your address before paying for it.`:'Compare the available speed tiers for your address.';
 case 'CURRENT_NEIGHBOR_FIBER_GAP':case 'CURRENT_NEIGHBOR_CABLE_GAP':return near&&pct.length>=2?`The leading ${f.category.includes('FIBER')?'fiber':'cable'} network's reported footprint differs from neighboring ZIP ${near[1]} (${pct[0]}% here versus ${pct[1]}% there). Shop with the ZIP for your own home.`:'Nearby addresses can have different service options; use your own ZIP.';
 case 'STATE_RELATIVE_FIBER_FOOTPRINT':return pct.length>=2?`The largest reported fiber footprint in this ZIP-area estimate is ${pct[0]}%, compared with a statewide ZIP-area median of ${pct[1]}%. Compare other connection types if fiber is not available at your address.`:'Check fiber and alternative connection types for your home.';
 default:return null;
 }
}
export function selectCityResearch(evidence,zips){
 const local=new Set(zips),seen=new Set(),out=[];
 for(const f of evidence?.facts||[]){
  if(!allowed.has(f.category)||f.period!=='2025-12-31'||!local.has(f.zip)||!Array.isArray(f.refs)||!f.refs.length||typeof f.detail!=='string'||!f.detail.trim()||seen.has(f.category))continue;
  seen.add(f.category);out.push({zip:f.zip,detail:shoppingFact(f),period:f.period});
  // Preserve every distinct, dated, locally supported category in the source.
 }
 return out;
}
export function summarizeZipChoices(rows){
 const states=new Map(),national={total:0,none:0,one:0,multiple:0};
 for(const row of rows){
  const {state,providers}=row;if(!state||!Array.isArray(providers))throw Error('Invalid ZIP market');
  const s=states.get(state)||{state,total:0,none:0,one:0,multiple:0};
  const category=providers.length===0?'none':providers.length===1?'one':'multiple';
  s.total++;s[category]++;national.total++;national[category]++;states.set(state,s);
 }
 return {national,states:[...states.values()].sort((a,b)=>a.state.localeCompare(b.state))};
}
