import test from 'node:test';import assert from 'node:assert/strict';
import {getNationalAdvertisedMarket,getZipMarket,getZipEvidence,listZipCodes,getCheckoutSelection} from '../src/lib/commercial-market.mjs';
import {finOfferEvidence} from '../src/lib/fin-offers.mjs';
import {priceHeadline} from '../src/lib/fin-offers.mjs';
test('All nine wired national programs retain the original FIN order, 36 plan records and actual advertised rates',()=>{
 const p=getNationalAdvertisedMarket();assert.deepEqual(p.map(x=>x.slug),['tmobile-fiber','frontier','kinetic','att-fiber','brightspeed','verizon-fios','spectrum','optimum','xfinity']);assert.equal(p.flatMap(x=>x.offers).length,36);assert.ok(p.every(x=>x.startingPrice>0&&x.contract&&x.offers.every(o=>(o.monthlyPrice>0||o.monthlyPrice===null)&&getCheckoutSelection(x.slug,o.name))));
 assert.equal(p.find(x=>x.slug==='brightspeed').startingPrice,59.99);assert.equal(p.find(x=>x.slug==='brightspeed').offers.some(x=>x.downloadMbps===200),false);
});
test('Every positive ZIP-provider pair has priced offers, accurate technology and preserved eligibility notes',()=>{
 let pairs=0,select=0,regional=0;for(const zip of listZipCodes()){
  const m=getZipMarket(zip);const ev=getZipEvidence(zip);assert.equal(m.providers.length,ev.length);
  for(const p of m.providers){pairs++;assert.ok(p.startingPrice>0||p.startingPrice===null,`${zip} ${p.slug}`);assert.ok(p.contract);assert.ok(p.offers.length);assert.ok(p.offers.every(o=>(o.monthlyPrice>0||o.monthlyPrice===null)&&getCheckoutSelection(p.slug,o.name)&&o.priceNote));
   assert.deepEqual(p.technologies,ev.find(x=>x.slug===p.slug).technologies);
   if(p.slug==='optimum'&&p.technologies.join()==='cable'){select++;assert.equal(p.startingPrice,null);assert.equal(p.startingPriceScope,'select-market');assert.equal(p.offers[0].technology,'cable');assert.match(p.startingPriceNote,/Check cable plan pricing/);}
   if(p.startingPriceScope==='regional-example'){regional++;assert.equal(p.slug,'kinetic');assert.match(p.startingPriceNote,/local rates may differ/);}
  }
 }
 assert.equal(listZipCodes().length,41209);assert.equal(pairs,26283);assert.equal(select,962);assert.equal(regional,10);
 console.log(JSON.stringify({zipRecords:listZipCodes().length,pricedPositivePairs:pairs,optimumCableExamples:select,kineticRegionalExamples:regional}));
});
test('Known FIN contract, bundle and special promotion data is retained without replacing base prices',()=>{
 assert.equal(Object.keys(finOfferEvidence).length,9);assert.equal(Object.values(finOfferEvidence).reduce((s,p)=>s+p.bundles.length,0),4);assert.equal(Object.values(finOfferEvidence).reduce((s,p)=>s+p.promotions.length,0),1);
 const p=getNationalAdvertisedMarket();assert.equal(p.find(x=>x.slug==='optimum').startingPrice,35);assert.equal(p.find(x=>x.slug==='brightspeed').startingPrice,59.99);assert.equal(p.find(x=>x.slug==='brightspeed').promotions.length,0);assert.ok(p.every(x=>x.contractTerms));
});

import {toOriginalProvider,advertisedPrice,toSignupCatalog} from '../src/lib/market-view.mjs';
test('original cards and signup retain published price, exact identity and actual service term for every market',()=>{for(const zip of listZipCodes()){const m=getZipMarket(zip),signups=toSignupCatalog(m.providers);for(let i=0;i<m.providers.length;i++){const p=m.providers[i],v=toOriginalProvider(p);assert.equal(advertisedPrice(v),p.startingPrice);assert.equal(v.plans.length,p.offers.length);assert.ok(v.plans.every(x=>(x.promoPrice>0||x.promoPrice===null)&&x.contract));assert.deepEqual(signups[i].plans.map(x=>[x.name,x.price,x.contract,x.priceNote]),p.offers.map(x=>[x.name,x.monthlyPrice,x.contract,x.priceNote]));}}});
