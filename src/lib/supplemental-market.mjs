/** Build-only supplemental network evidence. It cannot create geographic routes or change wired metrics. */
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {supplementalOffers,ACTIVE_SUPPLEMENTAL_MASK} from './supplemental-catalog.mjs';
const data=JSON.parse(readFileSync(resolve('src/data/commercial/supplemental-zip-evidence.json'),'utf8'));
const mask=gunzipSync(Buffer.from(data.masks,'base64'));
if(mask.length!==100000)throw Error('Invalid supplemental ZIP inventory');
export function getSupplementalMask(zip){return typeof zip==='string'&&/^\d{5}$/.test(zip)?mask[Number(zip)]&ACTIVE_SUPPLEMENTAL_MASK:0;}
export function getSupplementalMarket(zips){return supplementalOffers((zips||[]).reduce((m,z)=>m|getSupplementalMask(z),0));}
export function supplementalEvidenceSummary(){const counts={attAir:0,starlink:0,verizonConditional:0};for(const b of mask){if(b&1)counts.attAir++;if(b&2)counts.starlink++;if(b&4)counts.verizonConditional++;}return {...counts,sourceGitBlob:data.sourceGitBlob};}
