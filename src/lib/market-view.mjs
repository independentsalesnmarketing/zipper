/** Compatibility projection for the original cards and modal; never fabricate unknown fields. */
export function toOriginalProvider(p){
 const plans=p.offers.map(o=>({name:o.name,speed:o.downloadMbps,uploadSpeed:null,price:o.monthlyPrice,promoPrice:o.monthlyPrice,priceNote:o.priceNote,type:o.technology??undefined,contract:null,dataCap:null,features:[]}));
 return {id:p.slug==='att-fiber'?'att':p.slug==='tmobile-fiber'?'tmobile':p.slug,slug:p.slug,name:p.name,logo:p.logo,types:p.technologies,isPartner:true,plans,description:'Check available plans and prices at your service address.',rating:null,reviewCount:null,pros:[],cons:[],coverage:[],marketEvidence:true,callForPricing:p.startingPrice===null};
}
export function advertisedPrice(p){const prices=p.plans.map(o=>o.promoPrice).filter(x=>typeof x==='number'&&Number.isFinite(x)&&x>0);return prices.length?Math.min(...prices):null;}
export function toSignupCatalog(rows){return rows.map(p=>({slug:p.slug,name:p.name,logo:p.logo,plans:p.offers.map(o=>({name:o.name,speed:o.downloadMbps,uploadSpeed:null,price:o.monthlyPrice,regularPrice:null,contract:'Confirm with provider',dataCap:'Confirm with provider',features:[],priceNote:o.priceNote}))}));}
