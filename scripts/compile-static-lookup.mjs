import {mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {getZipMarket,listZipCodes,getCommercialProviders,getCityMarket,listCityRoutes,getNeighborhoodMarket,listNeighborhoodResearchRoutes} from '../src/lib/commercial-market.mjs';
import {getSupplementalMask} from '../src/lib/supplemental-market.mjs';
import {listSupplementalNewCityRecords} from '../src/lib/supplemental-local.mjs';
import {listTemplatePaths} from '../src/lib/template-market.mjs';
const zipPages=new Set(listTemplatePaths('zip').map(path=>path.split('/').filter(Boolean).at(-1)));
const root=new URL('../public/data/markets/',import.meta.url),dir=root.pathname;
rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true});
const ids=getCommercialProviders(), index=new Map(ids.map((p,i)=>[p.slug,i]));
const shards=new Map(), names=new Map();
const key=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ').trim();
function addName(name,state,zips){const n=key(name);if(!n||!zips.length)return;const prefix=n.slice(0,2).padEnd(2,'_');const sh=names.get(prefix)||new Map();const k=n+'|'+state;const v=sh.get(k)||[name,state,new Set()];zips.forEach(z=>v[2].add(z));sh.set(k,v);names.set(prefix,sh);}
const stateCounts=ids.map(()=>({})), stateZips=ids.map(()=>new Map());
for(const zip of listZipCodes()){
 const m=getZipMarket(zip),prefix=zip.slice(0,3),sh=shards.get(prefix)||{};
 sh[zip]=[m.name,m.state,m.providers.map(p=>{const i=index.get(p.slug);stateCounts[i][m.state]=(stateCounts[i][m.state]||0)+1;if(!stateZips[i].has(m.state))stateZips[i].set(m.state,new Set());stateZips[i].get(m.state).add(zip);return [i,p.technologies.includes('fiber')?1+(p.technologies.includes('cable')?2:0):2,p.startingPrice,p.startingPriceNote,p.offers.map(o=>[o.name,o.downloadMbps,o.monthlyPrice,o.priceNote,o.technology,o.contract,o.priceScope]),p.startingPriceScope];}),getSupplementalMask(zip)];shards.set(prefix,sh);addName(m.name,m.state,[zip]);
}
// Include named cities and neighborhood ZIP associations only where the adapter has evidence.
for(const path of listCityRoutes()){const m=getCityMarket(path);if(m)addName(m.name,m.state,m.zips);}
for(const m of listSupplementalNewCityRecords())addName(m.name,m.state,m.zips);
for(const path of listNeighborhoodResearchRoutes()){const m=getNeighborhoodMarket(path);if(m)addName(m.name,m.state,m.zips);}
const metrics={zipRecords:listZipCodes().length,zipShards:shards.size,nameShards:names.size,maxZipGzip:0,maxNameGzip:0,bytes:0};
function write(name,obj,kind){const s=JSON.stringify(obj);writeFileSync(join(dir,name),s);metrics.bytes+=Buffer.byteLength(s);const bytes=gzipSync(s).length;if(kind)metrics[kind]=Math.max(metrics[kind],bytes);}
for(const [prefix,rows] of shards){const groups=[],seen=new Map();const compact={};for(const [zip,[name,state,offers,wirelessMask]] of Object.entries(rows)){const k=JSON.stringify(offers);let id=seen.get(k);if(id===undefined){id=groups.length;groups.push(offers);seen.set(k,id);}compact[zip]=[name,state,id,wirelessMask,zipPages.has(zip)?1:0];}write(`zip-${prefix}.json`,{schema:2,providers:ids,groups,rows:compact},'maxZipGzip');}
for(const [prefix,rows] of names)write(`name-${prefix}.json`,[...rows.values()].map(([name,state,zips])=>[name,state,[...zips].sort()]).sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1])),'maxNameGzip');
write('providers.json',ids);
// Maps are local state-level service-presence graphics, not address-level coverage or percentages.
const shapes=JSON.parse(readFileSync(new URL('../src/data/geography/state-map-paths.json',import.meta.url),'utf8'));
const mapdir=new URL('../public/maps/markets/',import.meta.url).pathname;rmSync(mapdir,{recursive:true,force:true});mkdirSync(mapdir,{recursive:true});
for(const [i,p] of ids.entries()){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 560" role="img"><title>States with reported ${p.name.replaceAll('&','&amp;')} service</title><rect width="960" height="560" rx="12" fill="#101927"/>${Object.entries(shapes).map(([st,d])=>`<path d="${d}" fill="${stateCounts[i][st]?'#26a8d4':'#334155'}" stroke="#101927" stroke-width=".65" fill-rule="evenodd"><title>${st}: ${stateCounts[i][st]||0} ZIP areas with reported service</title></path>`).join('')}</svg>`;
 writeFileSync(join(mapdir,p.slug+'.svg'),svg);
}
const geometry=JSON.parse(gunzipSync(readFileSync(new URL('../src/data/geography/zcta-map-paths.json.gz',import.meta.url))));
metrics.regionalMapFiles=0;metrics.regionalMapBytes=0;metrics.maxRegionalMapGzip=0;metrics.mappedPositiveZips=geometry.metadata.matchedPositiveZips;
for(const [i,p] of ids.entries())for(const [state,region] of Object.entries(geometry.regions)){
 const matched=stateZips[i].get(state)||new Set();const active=Object.entries(region.zips).filter(([zip])=>matched.has(zip));
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 560" role="img"><title>${p.name.replaceAll('&','&amp;')} — ZIP areas reporting service in ${state}</title><rect width="960" height="560" rx="12" fill="#101927"/><path d="${region.outline}" fill="#334155" fill-rule="evenodd"/>${active.map(([zip,d])=>`<path d="${d}" fill="#26a8d4" fill-rule="evenodd" stroke="#101927" stroke-width=".3"><title>ZIP ${zip}</title></path>`).join('')}<text x="20" y="32" fill="#f8fafc" font-family="sans-serif" font-size="14">${active.length.toLocaleString('en-US')} ZIP areas reporting service</text></svg>`;
 writeFileSync(join(mapdir,p.slug+'-'+state+'.svg'),svg);metrics.regionalMapFiles++;metrics.regionalMapBytes+=Buffer.byteLength(svg);metrics.maxRegionalMapGzip=Math.max(metrics.maxRegionalMapGzip,gzipSync(svg).length);
}
metrics.mapFiles=ids.length+metrics.regionalMapFiles;console.log(JSON.stringify(metrics,null,2));
