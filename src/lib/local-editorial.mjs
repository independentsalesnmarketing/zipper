/** Public, dated editorial context, restricted to the city's own ZIP inventory. */
const allowed=new Set(['FIBER_CABLE_REPORTED_SPEED_GAP','V11_DOWNLOAD_COMPARISON','LOCAL_FIBER_CABLE_FOOTPRINT_GAP','FIBER_CABLE_ASYMMETRY','DIFFERENT_REPORTED_SPEED_TIERS','V11_UPLOAD_COMPARISON','CURRENT_NEIGHBOR_FIBER_GAP','CURRENT_NEIGHBOR_CABLE_GAP','STATE_RELATIVE_FIBER_FOOTPRINT']);
export function selectCityResearch(evidence,zips){
 const local=new Set(zips),seen=new Set(),out=[];
 for(const f of evidence?.facts||[]){
  if(!allowed.has(f.category)||f.period!=='2025-12-31'||!local.has(f.zip)||!Array.isArray(f.refs)||!f.refs.length||typeof f.detail!=='string'||!f.detail.trim()||seen.has(f.category))continue;
  seen.add(f.category);out.push({zip:f.zip,detail:f.detail,period:f.period});
  if(out.length===2)break;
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
