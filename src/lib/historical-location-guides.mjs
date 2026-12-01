import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {getLegacyDisposition} from './geographic-routes.mjs';
import {getZipMarket,getZipEvidence,getCommercialProviders} from './commercial-market.mjs';
const data=JSON.parse(readFileSync(resolve('src/data/geography/historical-location-guides.json'),'utf8'));
const names=new Map(getCommercialProviders().map(p=>[p.slug,p.name]));
const same=(a,b)=>[...a].sort().join('|')===[...b].sort().join('|');
for(const [path,v] of Object.entries(data)){const old=getLegacyDisposition(path);if(!old||old[0]!==v.family||!same([...v.zips,...v.missingPostal],old[3].split(';'))||v.zips.some(z=>getZipMarket(z)?.state!==v.state)||v.missingPostal.some(z=>getZipMarket(z)!==null))throw Error('Invalid historical location guide '+path);}
export function listHistoricalLocationPaths(){return Object.keys(data);}
export function historicalLocationGuide(path){const v=data[path];if(!v)return null;return {name:v.name,state:v.state,family:v.family,missingPostalCount:v.missingPostal.length,rows:v.zips.map(zip=>({zip,providers:getZipEvidence(zip).map(p=>({name:names.get(p.slug),technologies:p.technologies}))}))};}
