/** Phase 5 build-time market projection for the original geographic templates. */
import {getRouteRecord,listRoutePaths} from './geographic-routes.mjs';
import {getPhase5CandidatePaths,getPublicationDisposition,getCandidateNavigationParent,getCandidatePostalNavigation} from './phase3-dispositions.mjs';
import {getZipMarket,getCityMarket,getNeighborhoodMarket,getStateMarket,getCheckoutSelection} from './commercial-market.mjs';
const byParent=new Map();
for(const path of getPhase5CandidatePaths()){
 const parent=getRouteRecord(path).parent;
 if(parent){const list=byParent.get(parent)||[];list.push(path);byParent.set(parent,list);}
}
const locationFamilies=new Set(['city','neighborhood','zip','state','provider-city','provider-state']);
const label=r=>r.family==='zip'?`ZIP ${r.market} — ${r.name}`:r.name||r.market;
function link(path){const r=getRouteRecord(path);return r?{path,label:label(r),family:r.family}:null;}
export function listTemplatePaths(family){return getPhase5CandidatePaths(family);}
export function getTemplateMarket(path){
 const route=getRouteRecord(path),d=getPublicationDisposition(path);
 if(!route||d?.decision!=='TEMPLATE_CANDIDATE'||!locationFamilies.has(route.family))return null;
 const {family,market,state,provider}=route;
 let value=family==='zip'?getZipMarket(market):family==='neighborhood'?getNeighborhoodMarket(market):family==='city'||family==='provider-city'?getCityMarket(market):getStateMarket(state);
 if(!value)return null;
 let providers=provider?value.providers.filter(p=>p.slug===provider):value.providers;
 // Fail closed rather than fall back to a statewide or national catalog.
 if(provider&&!providers.length)return null;
 for(const p of providers){if(!getCheckoutSelection(p.slug,null))throw Error('Unknown checkout provider');for(const o of p.offers)if(!getCheckoutSelection(p.slug,o.name))throw Error('Unknown checkout plan');}
 const parent=getCandidateNavigationParent(path);
 const children=(byParent.get(path)||[]).filter(u=>getPublicationDisposition(u)?.decision==='TEMPLATE_CANDIDATE').map(link);
 const scope=family==='neighborhood'?'Providers reporting service in associated ZIP areas, not a measured neighborhood coverage percentage.':family==='zip'?'Providers reporting service in this ZIP area.':family==='state'||family==='provider-state'?'Providers reporting service in ZIP areas across this state.':'Providers reporting service in ZIP areas associated with this city.';
 const zipLinks=family==='state'||family==='provider-state'?[]:value.zips.map(zip=>{const nav=getCandidatePostalNavigation(zip);return {zip,path:nav?.destination&&getRouteRecord(nav.destination)?.family==='zip'?nav.destination:`/check-availability?zip=${zip}`};});
 return {path,family,name:value.name,state:value.state,providers,scope,availabilityNote:value.availabilityNote,parent:parent?link(parent):null,children,zipLinks};
}
