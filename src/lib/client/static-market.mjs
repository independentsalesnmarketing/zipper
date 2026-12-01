import {supplementalLookupOptions} from '../supplemental-catalog.mjs';
import {providerHandoffUrl} from '../provider-handoff.mjs';
export function setMarketOrderAction(a,slug,zip,plan){const url=providerHandoffUrl(slug);if(url){a.href=url;a.target='_blank';a.rel='sponsored noopener noreferrer';a.dataset.providerHandoff=slug;a.dataset.event='provider_checkout_handoff';a.dataset.eventCategory='conversion';a.dataset.eventLabel=slug;}else{a.href='#get-connected';a.dataset.signupProvider=slug;a.dataset.marketZip=zip;if(plan)a.dataset.signupPlan=plan;}return a;}
const cache=new Map();
const CACHE_LIMIT=32;
export const zipFromInput=value=>{const s=String(value??'').trim();return /^\d{5}(?:-\d{4})?$/.test(s)?s.slice(0,5):s.match(/(?:^|[ ,])([0-9]{5})(?:-\d{4})?\s*$/)?.[1]??null;};
const normalize=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ').trim();
async function load(path){if(cache.has(path)){const entry=cache.get(path);cache.delete(path);cache.set(path,entry);return entry;}const entry=fetch('/data/markets/'+path).then(r=>{if(r.status===404)return null;if(!r.ok)throw Error('Unable to load results');return r.json();}).catch(e=>{if(cache.get(path)===entry)cache.delete(path);throw e;});cache.set(path,entry);if(cache.size>CACHE_LIMIT)cache.delete(cache.keys().next().value);return entry;}
export async function lookupZip(zip){if(!/^\d{5}$/.test(zip))return null;const data=await load('zip-'+zip.slice(0,3)+'.json');const row=data?.rows?.[zip];if(!row)return null;return {zip,name:row[0],state:row[1],wirelessOptions:supplementalLookupOptions(row[3]||0),providers:(data.schema===2?data.groups[row[2]]:row[2]).map(([i,mask,price,terms,offers=[],priceScope])=>({...data.providers[i],technologies:[mask&1?'Fiber':null,mask&2?'Cable':null].filter(Boolean),price,terms,priceScope,offers:offers.map(([name,downloadMbps,monthlyPrice,priceNote,technology,contract,priceScope])=>({name,downloadMbps,monthlyPrice,priceNote,technology,contract,priceScope}))}))};}
export async function lookupName(query){const [name,...parts]=String(query).trim().split(',');const n=normalize(name);if(n.length<2||/^[0-9]/.test(n))return [];const data=await load('name-'+n.slice(0,2)+'.json');const st=parts.join(',').trim().toUpperCase();return (data||[]).filter(([name,state])=>normalize(name)===n&&(!st||state===st)).slice(0,30);}
export function lookupUrl(zip){return '/check-availability?zip='+encodeURIComponent(zip);}
export function make(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;}
export function networkReports(zip) {
  const panel = make('details', null, 'zip-network-reports');
  const summary = make('summary', 'See network reports for ZIP ' + zip);
  const body = make('div');
  panel.append(summary, body);
  let loading = false;
  let loaded = false;
  panel.addEventListener('toggle', async () => {
    if (!panel.open || loading || loaded) return;
    loading = true;
    body.textContent = 'Loading network reports…';
    try {
      const data = await load('networks-' + zip.slice(0, 3) + '.json');
      const names = (data?.rows?.[zip] || []).map(index => data.names[index]);
      body.replaceChildren(make('p', names.length
        ? 'These networks reported service in this ZIP area. A reporting company may use a different retail brand. Check availability at your street address.'
        : 'No network reports are listed for this ZIP area.'));
      if (names.length) {
        const list = make('ul');
        for (const name of names) list.append(make('li', name));
        body.append(list);
      }
      const link = make('a', 'Browse the provider directory');
      link.href = '/providers/#provider-references';
      body.append(link);
      loaded = true;
    } catch {
      body.textContent = 'Reports could not be loaded. Close and reopen to try again.';
    } finally {
      loading = false;
    }
  });
  return panel;
}
export function renderMarket(container,result){container.replaceChildren();if(!result){container.append(make('h3','We couldn’t find that ZIP code.'),make('p','Check the ZIP code and try again.'));return;}
 container.append(make('h3',`Internet options near ${result.name}, ${result.state} ${result.zip}`),make('p','Compare providers reporting service in this ZIP. Check your exact address before ordering.','text-secondary'));
 if(!result.providers.length&&!result.wirelessOptions?.length)container.append(make('p','Need help finding internet at this address? Our team can help you explore your options.'));
 const supplemental=[...(result.wirelessOptions||[])].sort((a,b)=>Number(b.slug==='starlink')-Number(a.slug==='starlink'));
 for(const p of [...result.providers,...supplemental]){if(p.addressQualification&&p===supplemental[0])container.append(make('h3','Wireless and satellite options'),make('p','Check availability at your exact address. Published plans and pricing vary by location.','text-secondary'));const row=make('div',null,'ps-row');const logo=make('img',null,'ps-logo');logo.src=p.logo;logo.alt=p.name;logo.width=100;logo.height=60;logo.loading='lazy';const info=make('div',null,'ps-info');const guide=make('a',p.name,'ps-provider-link');guide.href='/provider/'+encodeURIComponent(p.slug)+'/';info.append(guide,make('p',p.technologies.join(' / ')));const price=make('div',null,'ps-metrics');const rate=make('div',null,'ps-rate');rate.append(make('span',p.price===null?'Pricing':p.priceScope==='select-market'?'Published offer':p.priceScope==='regional-example'?'Regional plan':'Advertised from','ps-price-label'),make('strong',p.price===null?'Check plans':`$${p.price.toFixed(2)}/mo`,'ps-price-value'));const max=Math.max(0,...p.offers.map(o=>o.downloadMbps));const speed=make('div',null,'ps-speed');speed.append(make('span',p.addressQualification?'Download speed':'Download up to','ps-price-label'),make('strong',p.addressQualification?'Check address':max>0?(max>=1000?`${max/1000} Gbps`:`${max} Mbps`):'Check plans','ps-speed-value'));price.append(rate,speed);if(p.terms)price.append(make('p',p.terms,'text-sm ps-terms'));const a=make('a',providerHandoffUrl(p.slug)?'Shop Starlink':p.addressQualification?'Check Availability':'Get Connected','btn btn-cta');setMarketOrderAction(a,p.slug,result.zip);row.append(logo,info,price,a);container.append(row);if(p.offers.length){const details=make('details',null,'ps-plans');details.append(make('summary','View '+p.name+' plans'));for(const offer of p.offers){const item=make('div',null,'ps-plan-row');item.append(make('strong',offer.name),make('p',offer.downloadMbps>0?(offer.downloadMbps>=1000?`${offer.downloadMbps/1000} Gbps download`:`${offer.downloadMbps} Mbps download`):'Confirm speed at your address'),make('p',offer.monthlyPrice===null?'Explore available plans':`$${offer.monthlyPrice.toFixed(2)}/mo`),make('p',offer.priceNote),make('p',offer.contract));const request=make('a',providerHandoffUrl(p.slug)?'Shop Starlink':p.addressQualification?'Check this plan':'Request this plan','btn btn-cta');setMarketOrderAction(request,p.slug,result.zip,offer.name);item.append(request);details.append(item);}row.append(details);}}
 container.append(networkReports(result.zip));
 const help=make('a','Get help finding internet','btn btn-secondary');help.href='#get-connected';help.dataset.marketZip=result.zip;container.append(help);
}
export async function searchInto(container,query,{onResult}={}){const zip=zipFromInput(query);container.replaceChildren(make('p','Finding internet options…'));try{if(zip){const market=await lookupZip(zip);renderMarket(container,market);if(market)onResult?.(market);return market;}
 const names=await lookupName(query);container.replaceChildren();if(!names.length){container.append(make('p','Enter a five-digit ZIP code, or a city or neighborhood name followed by the state abbreviation. For a street address, include its ZIP code.'));return null;}
 container.append(make('h3','Choose your ZIP code'));for(const [name,state,zips] of names){const group=make('div',null,'card');group.append(make('strong',`${name}, ${state}`));const wrap=make('div',null,'flex flex-wrap gap-sm');for(const z of zips){const a=make('a',z,'btn btn-secondary btn-sm');a.href=lookupUrl(z);wrap.append(a);}group.append(wrap);container.append(group);}return null;
 }catch{container.replaceChildren(make('p','We couldn’t load your results. Please try again.'));return null;}}
