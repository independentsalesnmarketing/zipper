/** Internet 4 ALL search copy: shopping intent, truthful offers, exact geography. Build-only. */
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {getRouteRecord} from './geographic-routes.mjs';
import {getTemplateMarket} from './template-market.mjs';
import {getNationalAdvertisedMarket} from './commercial-market.mjs';
import {supplementalLocalContext,getSupplementalExpansionFamily,expansionStateDirectory} from './supplemental-local.mjs';
import {historicalEditorialGuide} from './historical-editorial-guides.mjs';
import {historicalLocationGuide} from './historical-location-guides.mjs';
import {getSeoDisposition,normalizePath} from './seo-publication.mjs';
const providers=new Map(getNationalAdvertisedMarket().map(x=>[x.slug,x]));
const label=s=>s.split('-').map(w=>w? w[0].toUpperCase()+w.slice(1):'').join(' ');
const price=p=>Number.isFinite(p?.startingPrice)&&p.startingPrice>0?'$'+p.startingPrice.toFixed(2).replace(/\.00$/,'')+'/mo':null;
const desc=(...sentences)=>sentences.filter(Boolean).join(' ');
const meta=(title,description)=>({title,description});
const staticPages={
 '/': ['Shop Home Internet Plans Near You | Internet 4 ALL','Find a better home internet plan. Compare prices and speeds from fiber, cable, 5G and satellite providers, then check your ZIP to get connected.'],
 '/providers':['Compare Internet Providers & Home Internet Plans','Shop plans from our internet provider network. Compare monthly rates, speed tiers and connection types before choosing service for your home.'],
 '/internet-providers':['Internet Providers by City, State & ZIP Code','Find your local internet shopping guide. Browse by state, city or ZIP code to compare provider plans and narrow your choices for your home.'],
 '/check-availability':['Check Internet Availability by ZIP Code','Enter your ZIP to compare home internet options, advertised rates and available connection types. Request help checking service at your address.'],
 '/get-connected':['Get Connected | Request Home Internet Service','Choose your internet provider and plan, enter your service address and submit a request. Get help confirming the offer and installation timing.'],
 '/deals':['Home Internet Deals & Plan Offers','Explore advertised internet offers, monthly rates and plan benefits. Compare participating fiber and cable providers before choosing a package.'],
 '/compare':['Compare Internet Plans Side by Side','Compare home internet providers by price, speed, connection type and service terms. Narrow your choices before checking your address.'],
 '/cheap-internet':['Cheap Internet Plans & Affordable Home Wi-Fi','Shop lower-cost home internet options and compare entry-level speeds, monthly charges and payment terms. Find a package that fits your budget.'],
 '/affordable-internet':['Affordable Home Internet | Shop on a Budget','Explore home internet options for a smaller monthly bill. Compare entry-level plans, payment discounts and eligibility-based assistance.'],
 '/best-internet':['Choose the Right Home Internet Plan','Compare internet options for streaming, working from home and busy households. Check prices and speed tiers before selecting a plan.'],
 '/fastest-internet':['High-Speed Internet Plans | Compare Gigabit Options','Explore gigabit and multi-gig home internet plans. Compare advertised speeds, monthly costs and the connection options for your service address.'],
 '/high-speed-internet':['High-Speed Home Internet | Plans & Speeds','Shop faster internet for streaming, video calls and connected devices. Compare fiber and cable plan options and check service in your ZIP.'],
 '/home-internet':['Home Internet Plans | Shop Fiber, Cable & More','Find internet for your household, whether you are moving, switching providers or upgrading. Compare monthly rates and request service.'],
 '/broadband-internet':['Broadband Internet Plans & Connection Types','Learn how broadband reaches your home and compare fiber, cable and other connection types. Explore speed tiers and monthly plan prices.'],
 '/internet-types':['Internet Types Compared | Fiber, Cable, 5G & More','Learn the differences between home internet connections, including speed, equipment and installation. Compare the right technology for your home.'],
 '/wireless-internet':['Wireless Home Internet | Compare 5G & Satellite','Explore T-Mobile Home Internet, AT&T Internet Air and Starlink. Compare monthly plans and equipment for a home without a wired connection.'],
 '/internet-for':['Home Internet for Your Household | Find a Plan','Compare internet options for renters, families, students, seniors and people working from home. Choose speeds and costs for your needs.'],
 '/low-income-internet':['Low-Income Internet | Assistance & Affordable Plans','Learn about internet assistance eligibility and affordable home internet options. Compare lower-cost plans and check application requirements.'],
 '/no-contract-internet':['No-Contract Internet Plans | Flexible Home Service','Compare home internet plans without annual commitments. Review monthly prices, cancellation terms and equipment requirements before switching.'],
 '/movers':['Moving? Set Up Internet at Your New Home','Plan internet service before moving day. Compare providers for your new ZIP, request service and coordinate installation with your move.'],
 '/quiz':['What Internet Plan Fits Your Home? Take the Quiz','Answer questions about how you use internet at home and compare suitable speed and plan options for your household.'],
 '/coverage-map':['Internet Coverage Map | Explore Provider Service Areas','Explore reported provider footprints and find local internet options. Use your ZIP to narrow the search and check service at your address.'],
 '/disconnected-internet':['Disconnected Internet | Finding Home Service','Explore the challenges of getting broadband and ways to compare service options when your home lacks an internet connection.'],
 '/internet-monopoly-report':['Internet Provider Choice | Local Broadband Report','Explore differences in broadband provider choice and learn how local network options affect households shopping for internet.'],
 '/resources':['Home Internet Shopping Resources & Guides','Find practical guides for choosing internet, comparing speeds, moving, saving on your monthly bill and setting up your home connection.'],
 '/blog':['Internet Shopping Guides, Tips & Plan Comparisons','Read practical home internet guides about providers, prices, speed needs, switching service and setting up Wi-Fi.'],
 '/about':['About Internet 4 ALL | Home Internet Shopping','Learn about Internet 4 ALL, our provider comparison service and how we help households explore plans and request internet service.'],
 '/why-us':['Why Shop with Internet 4 ALL?','Learn how Internet 4 ALL helps customers compare partner internet plans, review offer details and request service for their home.'],
 '/contact':['Contact Internet 4 ALL | Customer Support','Contact our team for help with internet plan questions, service requests and next steps.'],
 '/methodology':['How Internet 4 ALL Compares Internet Plans','Learn how our site uses reported broadband footprints, advertised offers and partner information to present home internet shopping options.'],
 '/privacy':['Privacy Policy | Internet 4 ALL','Read how Internet 4 ALL handles personal information, privacy choices and service request data.'],
 '/terms':['Terms of Service | Internet 4 ALL','Review the terms governing Internet 4 ALL, our comparison service and customer service requests.'],
};
const blog=new Map();for(const file of readdirSync(resolve('src/content/blog')).filter(f=>f.endsWith('.md'))){const f=readFileSync(resolve('src/content/blog',file),'utf8').split('---')[1];const val=k=>f.match(new RegExp('^'+k+':\\s*(.+)$','m'))?.[1].trim().replace(/^['"]|['"]$/g,'');const t=val('title'),d=val('description');if(t&&d)blog.set('/blog/'+file.slice(0,-3),meta(t.replace(/\s+(?:in|for) 2027\b/g,'').replace(/2027 buyer's guide/g,'buyer’s guide').replace(/2027 guide/g,'buyer’s guide').replace(/\s{2,}/g,' ').trim(),d));}
const categories={guides:['Internet Buying & Setup Guides','Find practical help choosing a provider, comparing plan prices and getting your home connected.'],comparisons:['Internet Provider & Technology Comparisons','Compare connection types, plan costs and speed needs before choosing your next home internet service.'],deals:['Internet Deals Articles & Savings Guides','Explore plan offers, ways to reduce your internet bill and questions to ask before ordering.'],moving:['Moving & Internet Setup Guides','Get ready for moving day with tips for ordering internet, scheduling setup and testing your new connection.'],technology:['Home Internet Technology Explained','Learn how different internet connections work and compare equipment, speeds and installation needs.'],tips:['Home Internet Tips & Troubleshooting','Get practical tips for Wi-Fi, household speed needs and making better use of your internet plan.'],news:['Internet Industry News & Updates','Read updates about broadband and home internet services.']};
function localMeta(f,place,rows,{provider,zip,area}={}){
 const names=rows.map(x=>x.name), first=names.slice(0,2).join(names.length>2?', ':' and '),rate=price(provider||rows.filter(x=>price(x)).sort((a,b)=>a.startingPrice-b.startingPrice)[0]);
 if(provider)return meta(`${provider.name}${/internet/i.test(provider.name)?'':' Internet'} in ${place} | Shop Plans`,desc(`Shop ${provider.name} in ${place}.`,rate?`Listed plans from ${rate} where eligible.`:'Explore plan options for your address.','Compare packages and check service.'));
 const title=zip?`Internet Providers in ZIP ${zip} | ${place}`:area?`Internet Plans in ${place}`:f==='state'?`${place} Internet Providers | Shop Local Plans`:`Internet Providers in ${place} | Shop Plans`;
 const location=zip?'ZIP '+zip+' ('+place+')':place;
 const full=desc(`Shopping for internet in ${location}?`,first?`Compare ${first}${names.length>2?' and more':''}.`:'Explore home internet options.',rate?`Listed rates from ${rate} where eligible.`:null,'Check your address.');
 const short=desc(`Shop internet in ${location}.`,first?`Compare ${first}${names.length>2?' and more':''}.`:'Compare plans.','Check your address.');
 return meta(title,full.length<=170?full:short);
}
export function internet4AllMetadata(input,fallback={}){
 const path=normalizePath(input), family=getSeoDisposition(path)?.family, slug=path.split('/').at(-1);
 if(staticPages[path])return meta(...staticPages[path]);if(blog.has(path))return blog.get(path);if(path.startsWith('/blog/category/')&&categories[slug])return meta(...categories[slug]);
 if(getSupplementalExpansionFamily(path)){
  const c=supplementalLocalContext(path),p=c.provider;
  if(c.location)return localMeta(c.family,c.family==='provider-state'||c.family==='state'?c.location:`${c.name}, ${c.st}`,p?[p]:[...c.wired,...c.options],{provider:p});
  if(c.family==='comparison')return meta(`${c.options.map(o=>o.name).join(' vs. ')} | Plans Compared`,`Compare ${c.options.map(o=>o.name).join(' and ')} by monthly cost, equipment and connection type. Find a plan for your home.`);
  if(p)return meta(`${p.name} ${c.family==='deals-provider'?'Deals & Offers':'Plans & Pricing'}`,`Shop ${p.name} ${c.family==='deals-provider'?'offers':/internet/i.test(p.name)?'plans':'home internet plans'} from ${price(p)} where eligible. Compare packages, equipment and service options for your home.`);
 }
 if(family==='cheap-state'){const st=expansionStateDirectory().find(x=>x.state===slug.toUpperCase())?.name||slug.toUpperCase();return meta(`Affordable Internet Plans in ${st}`,`Compare affordable home internet plans in ${st}. Review entry-level speeds, published prices and ways to lower your bill before checking your address.`);}
 const r=getRouteRecord(path);if(r&&['city','neighborhood','zip','state','provider-city','provider-state'].includes(family)){
  const m=getTemplateMarket(path);if(m){const p=family.startsWith('provider-')?m.providers[0]:null;const place=family.endsWith('state')?label(slug):family==='neighborhood'?`${m.name}, ${getRouteRecord(r.parent)?.name||m.name}, ${r.state}`:`${m.name}, ${r.state}`;return localMeta(family,place,m.providers,{provider:p,zip:family==='zip'?r.market:null,area:family==='neighborhood'});}
 }
 if((family==='provider'||family==='deals-provider')&&providers.has(slug)){const p=providers.get(slug);return meta(`${p.name} ${family==='deals-provider'?'Deals & Offers':'Internet Plans & Pricing'}`,`Shop ${p.name} ${family==='deals-provider'?'offers':'internet plans'}${price(p)?' from '+price(p)+' where eligible':''}. Compare speed tiers, monthly costs and service terms for your home.`);}
 if(family==='comparison'||family==='historical-comparison'){const h=historicalEditorialGuide(path),names=h?h.options.map(o=>o.name):r.identity.split('|').map(x=>providers.get(x==='verizon'?'verizon-fios':x==='t-mobile-fiber'?'tmobile-fiber':x)?.name||label(x));return meta(`${names.join(' vs. ')} | Compare Internet Plans`,`Compare ${names.join(' and ')} by connection type, plan choices and service terms. Find out what to check before switching internet.`);}
 if(family==='historical-provider'){const h=historicalEditorialGuide(path);if(h){const n=h.options[0].name;return meta(`${n}${/internet/i.test(n)?'':' Internet'} | Service Guide`,`Explore ${n} internet service, connection types and what to check before choosing a plan for your home.`);}}
 if(family==='historical-location'){const h=historicalLocationGuide(path);if(h)return meta(`Check Internet Near ${h.name}, ${h.state}`,`Explore home internet options near ${h.name}, ${h.state}. Check your service ZIP to compare providers and plans.`);}
 return meta(String(fallback.title||label(slug)||'Internet 4 ALL'),String(fallback.description||`Explore ${label(slug).toLowerCase()} and home internet shopping information from Internet 4 ALL.`));
}
