import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
import {listSupplementalExpansionPaths,supplementalLocalContext} from '../src/lib/supplemental-local.mjs';
import {shoppingCopy,sortSupplemental,productCopy} from '../src/lib/supplemental-copy.mjs';
import {listIndexablePaths,listRenderablePaths} from '../src/lib/seo-publication.mjs';
import {supplementalOffers} from '../src/lib/supplemental-catalog.mjs';
import {providerHandoffUrl} from '../src/lib/provider-handoff.mjs';
import {toSignupCatalog} from '../src/lib/market-view.mjs';
import {checkMarketSelection} from '../src/lib/client/checkout-selection.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('all 19,947 supplemental routes have unique consumer descriptions, useful local copy, valid FAQs and reachable commercial directories',()=>{
 const paths=listSupplementalExpansionPaths(),index=new Set(listIndexablePaths()),render=new Set(listRenderablePaths()),descriptions=new Set();let local=0;
 for(const path of paths){const c=supplementalLocalContext(path),s=shoppingCopy(c);assert.ok(s.heading&&s.hero&&s.description&&s.faqs.length>=2,path);assert.ok(!descriptions.has(s.description),'Repeated description '+path);descriptions.add(s.description);
  for(const f of s.faqs){assert.ok(f.question&&f.answer,path);}
  for(const link of [c.statePath,c.generalPath,c.providerStateLink,...(c.children||[]).map(x=>x.path),...(c.providerLinks||[]).map(x=>x.path),...(c.stateLinks||[]).map(x=>x.path)].filter(Boolean))assert.ok(index.has(link),path+' → '+link);
  for(const o of [...(c.wired||[]),...c.options]){assert.ok(render.has('/provider/'+o.slug),o.slug);assert.ok(o.offers.length,path);assert.ok(existsSync(new URL('../public'+o.logo,import.meta.url)),o.logo);}
  for(const o of c.options){assert.ok(index.has('/deals/'+o.slug),o.slug);assert.ok(productCopy[o.slug].features.length>=3,o.slug);}
  if(c.location){local++;assert.ok(s.localAdvice.length>=2,path);assert.ok(s.localAdvice.join(' ').includes(c.location),path);assert.ok(s.localAdvice.join(' ').includes('ZIP'),path);if(c.provider){const count=c.scope.providerCounts.find(x=>x.slug===c.provider.slug).count;assert.ok(s.localAdvice[0].includes(count.toLocaleString('en-US')),path);}}
 }
 for(const p of ['/compare/att-air-vs-starlink','/compare/starlink-vs-tmobile-5g','/compare/att-air-vs-tmobile-5g','/check-availability','/providers','/methodology'])assert.ok(render.has(p),p);
 assert.equal(local,19938);assert.equal(descriptions.size,19947);
});
test('shopping pages keep exact price and plan identity, prefer Starlink among supplemental options and never route it to the internal form',()=>{const offers=supplementalOffers();assert.equal(sortSupplemental(offers)[0].slug,'starlink');const signup=toSignupCatalog(offers);assert.deepEqual(signup.map(p=>p.slug),['att-air','tmobile-5g']);for(const p of offers){assert.ok(p.startingPrice>0);assert.equal(shoppingCopy(supplementalLocalContext('/provider/'+p.slug)).lead.startingPrice,p.startingPrice);for(const o of p.offers)assert.equal(checkMarketSelection({providers:[],wirelessOptions:offers},p.slug,o.name).ok,!providerHandoffUrl(p.slug));}assert.equal(checkMarketSelection({providers:[],wirelessOptions:offers.filter(p=>p.slug!=='tmobile-5g')},'tmobile-5g','Rely Internet').ok,false);});
test('all supplemental templates use the existing provider card, gradient hero, plan-first navigation, visible FAQs and a direct or selected-provider sticky action',()=>{const s=read('src/components/SupplementalLanding.astro');assert.match(s,/gradient-text/);assert.match(s,/shop-price/);assert.match(s,/showPlans=\{!!p\}/);assert.match(s,/id="plans"/);assert.ok(s.indexOf('id="plans"')<s.indexOf('id="local-options"'));assert.match(s,/class="sticky-cta"/);assert.match(s,/href=\{checkout\|\|/);assert.match(s,/data-signup-provider=\{checkout\?undefined:p.slug\}/);assert.match(s,/data-provider-handoff=\{checkout\?p.slug:undefined\}/);assert.match(s,/shop-zip-grid/);assert.match(s,/max-width:600px/);assert.match(s,/min-height:44px/);assert.match(s,/faqs.map/);assert.doesNotMatch(s,/H3-to-ZCTA|positive network report|not guaranteed residential availability|Is the advertised price guaranteed/);const route=read('src/pages/[...legacy].astro');assert.match(route,/generateFAQSchema\(copy.faqs\)/);assert.match(route,/description=\{copy\?copy.description/);assert.match(route,/marketProviders=\{expansion\?\.wired/);assert.match(read('src/components/SignUpForm.astro'),/\['att-air','tmobile-5g'\].includes\(partner.slug\)/);});
