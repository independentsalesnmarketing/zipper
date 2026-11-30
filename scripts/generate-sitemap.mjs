import {readdirSync,readFileSync,writeFileSync,existsSync,unlinkSync} from 'node:fs';
import {join,relative} from 'node:path';
import {SITE,normalizePath,canonicalFor,listRenderablePaths,listIndexablePaths,getSeoDisposition,listProposedRedirects,listUnresolvedPositivePaths} from '../src/lib/seo-publication.mjs';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'");
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decode(m[2]??m[3])]));
export function inspectHtml(html){const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]||'';const tags=[...head.matchAll(/<(?:link|meta)\b[^>]*>/gi)].map(m=>attrs(m[0]));return {canonical:tags.filter(t=>t.rel==='canonical').map(t=>t.href),robots:tags.filter(t=>t.name==='robots').map(t=>t.content),description:tags.filter(t=>t.name==='description').map(t=>t.content),title:head.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim()||'',redirect:tags.some(t=>t['http-equiv']?.toLowerCase()==='refresh')};}
export function validatePage(path,html,authorized){const d=getSeoDisposition(path),v=inspectHtml(html);const errors=[];if(d?.decision==='REDIRECT'){if(!v.redirect)errors.push('Expected redirect');return errors;}if(!d||d.decision==='WITHHELD')errors.push('Unregistered rendered route');if(v.canonical.length!==1||v.canonical[0]!==canonicalFor(path))errors.push('Canonical mismatch');if(!v.title||v.description.length!==1||!v.description[0]?.trim())errors.push('Missing or conflicting metadata');const wanted=authorized?(d?.decision==='INDEX'?'index, follow':'noindex, follow'):'noindex, nofollow';if(v.robots.length!==1||v.robots[0]!==wanted)errors.push('Robots mismatch');return errors;}
export function generateSitemap(dir='dist',authorized=process.env.I4A_RELEASE_AUTHORIZED==='true'){
 if(!existsSync(dir))throw Error('Missing Astro output');
 const expected=new Set(listRenderablePaths()),approved=new Set(listIndexablePaths()),seen=new Map(),errors=[];
 function walk(folder){for(const e of readdirSync(folder,{withFileTypes:true})){const p=join(folder,e.name);if(e.isDirectory())walk(p);else if(e.name==='index.html'||(folder===dir&&e.name==='404.html')){const path=e.name==='404.html'?'/404':normalizePath('/'+relative(dir,folder).split('\\').join('/'));if(seen.has(path))errors.push({path,error:'Duplicate route'});seen.set(path,p);for(const error of validatePage(path,readFileSync(p,'utf8'),authorized))errors.push({path,error});}}}
 walk(dir);for(const p of expected)if(!seen.has(p))errors.push({path:p,error:'Missing expected route'});
 const unresolved=listUnresolvedPositivePaths();if(authorized&&unresolved.length)errors.push({error:'Historical positive-click routes still require explicit resolution before release',count:unresolved.length});
 if(errors.length)throw Error(JSON.stringify({count:errors.length,examples:errors.slice(0,30)}));
 for(const name of readdirSync(dir))if(/^sitemap(?:[-_].*)?\.xml$/.test(name))unlinkSync(join(dir,name));
 const urls=authorized?[...approved].map(canonicalFor).sort():[];
 const parts=[];for(let i=0;i<urls.length;i+=10000){const name='sitemap-'+(parts.length+1)+'.xml';parts.push(name);writeFileSync(join(dir,name),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.slice(i,i+10000).map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('')+'</urlset>');}
 writeFileSync(join(dir,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+parts.map(p=>'<sitemap><loc>'+SITE+'/'+p+'</loc></sitemap>').join('')+'</sitemapindex>');
 writeFileSync(join(dir,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /api/\n'+(authorized?'\nSitemap: '+SITE+'/sitemap.xml\n':''));
 if(authorized){const path=join(dir,'_redirects');if(existsSync(path))throw Error('Unexpected existing redirect rules: reconcile before release');writeFileSync(path,listProposedRedirects().map(r=>`${r.from} ${r.to} ${r.status}`).join('\n')+'\n');}
 const summary={expected:expected.size,rendered:seen.size,indexApproved:approved.size,sitemapUrls:urls.length,releaseAuthorized:authorized,unresolvedHistoricalPositive:unresolved.length};console.log(JSON.stringify(summary));return summary;
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1])generateSitemap();
