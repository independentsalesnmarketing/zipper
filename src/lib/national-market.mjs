import {getCommercialProviders,getZipMarket,listZipCodes} from './commercial-market.mjs';
import {getRouteRecord} from './geographic-routes.mjs';
import {getPhase5CandidatePaths} from './phase3-dispositions.mjs';
const ids=getCommercialProviders();
const bySlug=new Map(ids.map(p=>[p.slug,{...p,technologies:[],offers:[],startingPrice:null,checkout:{provider:p.slug,plan:null}}]));
const sets=new Map(ids.map(p=>[p.slug,new Set()]));
const zipProviders=new Map();
for(const zip of listZipCodes()){const m=getZipMarket(zip);zipProviders.set(zip,new Set(m.providers.map(p=>p.slug)));for(const p of m.providers){const target=bySlug.get(p.slug);for(const t of p.technologies)if(!target.technologies.includes(t))target.technologies.push(t);for(const o of p.offers)if(!sets.get(p.slug).has(o.name)){sets.get(p.slug).add(o.name);target.offers.push({...o,monthlyPrice:null,priceNote:'Check pricing at your address.'});}}}
const paths=getPhase5CandidatePaths();
const alias=s=>s==='t-mobile-fiber'?'tmobile-fiber':s;
export function nationalProviders(){return [...bySlug.values()].map(p=>structuredClone(p));}
export function nationalProvider(slug){const p=bySlug.get(slug);if(!p)return null;return {...structuredClone(p),stateLinks:paths.filter(u=>{const r=getRouteRecord(u);return r.family==='provider-state'&&r.provider===slug;}).map(u=>({path:u,state:getRouteRecord(u).state}))};}
export function stateDirectory(){return getPhase5CandidatePaths('state').map(path=>({path,state:getRouteRecord(path).state}));}
export function comparison(path){const r=getRouteRecord(path);if(r?.family!=='comparison'||!getPhase5CandidatePaths('comparison').includes(path))return null;const pair=r.identity.split('|').map(alias);if(pair.length!==2||pair.some(s=>!bySlug.has(s)))throw Error('Unknown comparison identity: '+path);const common=[...zipProviders].filter(([,p])=>pair.every(s=>p.has(s))).map(([z])=>z);return {path,providers:pair.map(s=>structuredClone(bySlug.get(s))),commonZips:common};}
export function comparisonDirectory(){return getPhase5CandidatePaths('comparison').map(path=>{const c=comparison(path);return {path,name:c.providers.map(p=>p.name).join(' vs. ')};});}
