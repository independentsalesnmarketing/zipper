import {readdirSync,readFileSync,writeFileSync,existsSync,unlinkSync} from 'node:fs';
import {join,relative} from 'node:path';
import {getPhase5CandidatePaths,getWithheldPaths} from '../src/lib/phase3-dispositions.mjs';
const dir='dist',site='https://internet-4-all.com';
if(!existsSync(dir))throw Error('Missing Astro output');
const expected=new Set(getPhase5CandidatePaths()),held=new Set(getWithheldPaths()),seen=new Map();
function walk(folder){for(const entry of readdirSync(folder,{withFileTypes:true})){const p=join(folder,entry.name);if(entry.isDirectory())walk(p);else if(entry.name==='index.html'){const path='/'+relative(dir,folder).split('\\').join('/');if(seen.has(path))throw Error('Duplicate path '+path);const html=readFileSync(p,'utf8');const blocked=[...html.matchAll(/<meta\b[^>]*>/gi)].some(([tag])=>/name\s*=\s*["']robots["']/i.test(tag)&&/\bnoindex\b/i.test(tag));seen.set(path,{blocked});}}}
walk(dir);
const missing=[...expected].filter(p=>!seen.has(p));
const unexpected=[...held].filter(p=>seen.has(p)&&!seen.get(p).blocked);
if(missing.length||unexpected.length)throw Error(JSON.stringify({missing:missing.slice(0,30),missingCount:missing.length,unexpected:unexpected.slice(0,30),unexpectedCount:unexpected.length}));
for(const name of readdirSync(dir))if(/^sitemap(?:[-_].*)?\.xml$/.test(name))unlinkSync(join(dir,name));
const authorized=process.env.I4A_RELEASE_AUTHORIZED==='true';
const urls=authorized?[...seen].filter(([path,v])=>!v.blocked&&path!=='/404'&&!held.has(path)).map(([path])=>site+path.split('/').map(encodeURIComponent).join('/')+(path==='/'?'':'/')).sort():[];
if(authorized&&[...expected].some(p=>seen.get(p).blocked))throw Error('Release requested but candidate routes remain noindex');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const parts=[];for(let i=0;i<urls.length;i+=10000){const name='sitemap-'+(parts.length+1)+'.xml';parts.push(name);writeFileSync(join(dir,name),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.slice(i,i+10000).map(url=>'<url><loc>'+esc(url)+'</loc></url>').join('')+'</urlset>');}
writeFileSync(join(dir,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+parts.map(p=>'<sitemap><loc>'+site+'/'+p+'</loc></sitemap>').join('')+'</sitemapindex>');
console.log(JSON.stringify({expected:expected.size,rendered:seen.size,missing:missing.length,heldIndexable:unexpected.length,sitemapUrls:urls.length,releaseAuthorized:authorized}));
