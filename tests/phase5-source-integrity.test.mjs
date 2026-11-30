import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
const read=p=>readFileSync(p,'utf8');
const all=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?all(dir+'/'+x.name):[dir+'/'+x.name]);
const inventory=JSON.parse(read('src/data/geography/original-template-inventory.json'));
test('all 58 original page templates remain, provider-local and historical lookup templates added and all 37 articles retained',()=>{
 assert.equal(inventory.templates.length,58);for(const p of inventory.templates)assert.ok(existsSync('src/pages/'+p),p);
 assert.equal(all('src/pages').filter(p=>p.endsWith('.astro')).length,60);
 assert.ok(existsSync('src/pages/provider/[slug]/[market].astro'));
 assert.equal(all('src/content/blog').filter(p=>p.endsWith('.md')).length,37);
});
test('local imports resolve and original page templates do not consume legacy geographic tables or statewide fallback helpers',()=>{
 const paths=all('src').filter(p=>/\.(astro|ts|mjs)$/.test(p));
 const legacy=/(?:^|\/)(?:locations|neighborhood-pages|neighborhoods|census|zip-coverage|location-providers|zip-lookup)(?:\.ts)?$/;
 for(const p of paths){const s=read(p);for(const match of s.matchAll(/(?:\bfrom\s*|\bimport\s*)(['"])([^'"\n]+)\1/g)){
  const spec=match[2];let base;
  if(/^@(?:lib|data|components|layouts|styles)?\//.test(spec))base=resolve('src',spec.slice(1).replace(/^\//,''));
  else if(spec.startsWith('.'))base=resolve(dirname(p),spec);else continue;
  const candidates=[base,...['.ts','.mjs','.js','.astro','.json','.css'].map(e=>base+e),base+'/index.ts',base+'/index.mjs'];
  assert.ok(candidates.some(f=>existsSync(f)&&statSync(f).isFile()),p+' imports '+spec);
  if(p.endsWith('.astro'))assert.doesNotMatch(spec,legacy,p+' consumes a legacy geography table');
 }
 if(p.endsWith('.astro'))assert.doesNotMatch(s,/\bgetProvidersByState\b/,p+' uses statewide fallback');
 }
});
