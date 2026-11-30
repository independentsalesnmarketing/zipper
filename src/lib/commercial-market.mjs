/** Build-time adapter. Never import into a browser script or copy its input data into public/. */
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {guideOffers,priceHeadline,programEvidence,guidePlanNames,guideCheckoutPlans} from './fin-offers.mjs';
const load = name => {
  // Astro may bundle this server-only module during static generation; source data stays in the project root.
  let bytes;try {bytes=readFileSync(resolve(process.cwd(),'src/data/commercial',name));}
  catch(e){if(e.code!=='ENOENT')throw e;bytes=readFileSync(new URL('../data/commercial/'+name,import.meta.url));}
  return JSON.parse(gunzipSync(bytes).toString('utf8'));
};
const data=load('market-input.json.gz');
const bySlug=new Map(data.catalog.map((p,i)=>[p.slug,i]));
const stateZips=new Map();
for(const [zip, row] of Object.entries(data.zip)) {if(!stateZips.has(row[1]))stateZips.set(row[1],[]);stateZips.get(row[1]).push(zip);}
const tech = mask => [mask&1?'fiber':null,mask&2?'cable':null].filter(Boolean);
import {localProviderLogo} from './provider-branding.mjs';
const identity = p => ({slug:p.slug,name:p.name,logo:localProviderLogo(p.slug,p.logo)});
const qualifiedCopy = 'Check availability at your address.';
// Keep FIN's actual published prices visible. A guide price is not an address quote.
function cards(zips,state){
 const scopes=new Map();
 for(const zip of new Set(zips))for(const [idx,mask,rule] of data.zip[zip]?.[2]||[]){
  const s=scopes.get(idx)||{mask:0,rules:new Set()};s.mask|=mask;s.rules.add(rule);scopes.set(idx,s);
 }
 return [...scopes.entries()].sort(([a],[b])=>a-b).map(([i,s])=>{
  const p=data.catalog[i];const offers=guideOffers(p,s.mask,0,state);
  return {...identity(p),technologies:tech(s.mask),offers,...priceHeadline(offers),...programEvidence(p.program),availabilityNote:qualifiedCopy,checkout:{provider:p.slug,plan:null}};
 });
}
function market(name,state,zips){return {name,state,zips:[...new Set(zips)],providers:cards(zips,state),availabilityNote:qualifiedCopy};}
export function getZipMarket(zip){if(typeof zip!=='string'||!/^\d{5}$/.test(zip)||!Object.hasOwn(data.zip,zip))return null;const [name,state]=data.zip[zip];return market(name,state,[zip]);}
export function getAssociatedMarket(name,state,zips){return market(name,state,zips.filter(z=>Object.hasOwn(data.zip,z)&&data.zip[z][1]===state));}
export function getCityMarket(path){const row=data.city[String(path).replace(/\/$/,'')];return row?market(...row):null;}
export function getNeighborhoodMarket(route){const row=data.area[String(route).replace(/\/$/,'')];if(!row||row[4])return null;return {...market(row[0],row[1],row[2]),scopeNote:'Internet options in nearby ZIP areas. Check your service address.'};}
export function getStateMarket(state){const key=String(state).toUpperCase();const zips=stateZips.get(key);return zips?market(key,key,zips):null;}
export function getProviderMarket(slug,market){return market?.providers.find(p=>p.slug===slug)||null;}
export function getCommercialProviders(){return data.catalog.map(identity);}
// Exact names for later wiring into original three-step signup's catalog, not a second checkout.
export function getCheckoutCatalog(){return data.catalog.map(p=>({...identity(p),plans:guideCheckoutPlans(p)}));}
export function getCheckoutSelection(slug,plan){const i=bySlug.get(slug);if(i===undefined)return null;return plan==null||guidePlanNames(data.catalog[i]).includes(plan)?{provider:slug,plan:plan??null}:null;}
// Build-time static ZIP coverage compatibility for original getZipCoverageSummary; consumer wording must be migrated in Phase 5.
export function getZipEvidence(zip){return (data.zip[zip]?.[2]||[]).map(([i,mask])=>({slug:data.catalog[i].slug,technologies:tech(mask)}));}
export function listZipCodes(){return Object.keys(data.zip);}
export function listCityRoutes(){return Object.keys(data.city);}
export function listNeighborhoodResearchRoutes(){return Object.keys(data.area);}
// Editorial evidence stays build-only; never directly render the raw notes or identifiers.
let editorial;
export function getCityEditorialEvidence(path){editorial??=load('city-editorial-evidence.json.gz');return editorial[String(path).replace(/\/$/,'')]??null;}

export function getNationalAdvertisedMarket(){
 const masks=new Map();
 for(const row of Object.values(data.zip))for(const [i,mask] of row[2])masks.set(i,(masks.get(i)||0)|mask);
 return data.catalog.map((p,i)=>{const mask=masks.get(i)||0;const offers=guideOffers(p,mask);return {...identity(p),technologies:tech(mask),offers,...priceHeadline(offers),...programEvidence(p.program),availabilityNote:'Compare plans and pricing; check availability for your service address.',checkout:{provider:p.slug,plan:null}};});
}
