/** Supplemental product guide. Geographic SEO targets and wired market statistics must not import this catalog.
 * Prices are published plan examples from the verified FIN November 23 guide, not address quotes.
 * AT&T Internet Air uses our address-check request flow; Starlink is a direct tracked handoff.
 * Verizon 5G Home is deliberately not enabled without verified online-channel/bundle approval;
 * T-Mobile Home Internet remains excluded by owner direction.
 */
import {providerHandoffUrl} from './provider-handoff.mjs';
const definitions=[
 {bit:1,slug:'att-air',name:'AT&T Internet Air',logo:'/att-air-logo.webp',technologies:['5g'],contract:'Wireless home internet',terms:'Published starting rate for eligible addresses. Confirm service, speed, equipment and payment terms.',sourceUrl:'https://www.att.com/internet/internet-air/',plans:[['AT&T Internet Air',null,55]]},
 {bit:2,slug:'starlink',name:'Starlink',logo:'/starlink-logo.webp',technologies:['satellite'],contract:'Satellite home internet',terms:'Published U.S. residential rates. Plans vary by address; hardware and installation terms are separate. Confirm sky visibility and service availability.',sourceUrl:'https://starlink.com/us/service-plans',plans:[['Residential 100 Mbps',100,55],['Residential 200 Mbps',200,85],['Residential Max',null,130]]}
];
export const ACTIVE_SUPPLEMENTAL_MASK=3;
export const SUPPLEMENTAL_PRICE_DATE='2026-11-23';
export function supplementalOffers(mask=ACTIVE_SUPPLEMENTAL_MASK){return definitions.filter(p=>mask&p.bit).map(p=>{
 const offers=p.plans.map(([name,downloadMbps,monthlyPrice])=>({name,downloadMbps,monthlyPrice,priceNote:p.terms,priceScope:'select-market',technology:p.technologies[0],contract:p.contract,uploadMbps:null,regularPrice:null,dataCap:null,features:[]}));
 return {slug:p.slug,name:p.name,logo:p.logo,technologies:[...p.technologies],contract:p.contract,startingPrice:Math.min(...offers.map(o=>o.monthlyPrice)),startingPriceNote:p.terms,startingPriceScope:'select-market',availabilityNote:'Check service at your exact address.',addressQualification:true,sourceUrl:p.sourceUrl,offers,checkout:providerHandoffUrl(p.slug)?{type:'tracked_provider_handoff',href:providerHandoffUrl(p.slug)}:{provider:p.slug,plan:null}};
});}
export function supplementalProvider(slug){return supplementalOffers().find(p=>p.slug===slug)??null;}
export function supplementalLookupOptions(mask){return supplementalOffers(mask).map(p=>({...p,technologies:p.technologies.map(t=>t==='5g'?'5G home internet':'Satellite'),price:p.startingPrice,terms:p.startingPriceNote,priceScope:p.startingPriceScope}));}
