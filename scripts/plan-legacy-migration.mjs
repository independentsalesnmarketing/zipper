/** Review-only migration ledger. No HTTP rules or index decisions are changed here. */
import {readFileSync,writeFileSync} from 'node:fs';
import {listLegacySeoDispositions} from '../src/lib/seo-publication.mjs';
import {getZipEvidence} from '../src/lib/commercial-market.mjs';
import {getSupplementalMask} from '../src/lib/supplemental-market.mjs';
export function classifyLegacyMigration(rows, expansionPaths){
 const candidates=new Set(expansionPaths), output=[];
 for(const row of rows){
  const {path,action,baseline,recent,historicalPositiveClick,destination}=row;
  const impressions=(baseline?.[1]||0)+(recent?.[1]||0), observed=Boolean(baseline||recent||historicalPositiveClick);
  let decision,reason,proposedTarget=null;
  if(action==='RETAIN_INDEXABLE'){decision='KEEP_INDEXABLE';reason='Existing approved page';}
  else if(action==='EXACT_REDIRECT'){decision='KEEP_PREPARED_301';reason='Exact replacement already validated by source ledger';proposedTarget=destination;}
  else if(candidates.has(path)){decision='RESTORATION_CANDIDATE';reason='Exact path in expansion research inventory; local evidence and content QA required';}
  else if(action==='RETAIN_SHOPPING_OR_REVIEW'){decision='KEEP_ACCESSIBLE_REVIEW_INDEXING';reason='Existing accessible route; review content before changing index status';}
  else if(action==='ZIP_LOOKUP_REVIEW'){
   const zip=path.split('/').at(-1);const commercial=Boolean(getZipEvidence(zip).length||getSupplementalMask(zip));
   decision=impressions||commercial?'EXACT_ZIP_LOOKUP_CANDIDATE':'LOW_SIGNAL_ZIP_LOOKUP_CANDIDATE';reason='Exact postal search equivalent; validate hosting rule budget and actual results before 301';proposedTarget=destination;
  }else if(observed){decision='REVIEW_HISTORICAL_VISIBILITY';reason='Historical search signal; recover or redirect only with proven equivalent';}
  else{decision='NO_PROVEN_REPLACEMENT_REVIEW_404';reason='No recorded visibility in available samples; check links and identity before retiring';}
  output.push({...row,decision,reason,proposedTarget,impressions});
 }
 if(new Set(output.map(r=>r.path)).size!==rows.length)throw Error('Duplicate migration path');
 if(output.some(r=>r.historicalPositiveClick&&['NO_PROVEN_REPLACEMENT_REVIEW_404','REVIEW_HISTORICAL_VISIBILITY','LOW_SIGNAL_ZIP_LOOKUP_CANDIDATE'].includes(r.decision)))throw Error('Historical clicked route lost');
 return output;
}
export function summarizeMigration(rows){const groups={};for(const r of rows){const v=groups[r.decision]??={paths:0,impressions:0,clickedPaths:0};v.paths++;v.impressions+=r.impressions;v.clickedPaths+=Number(r.historicalPositiveClick);}return {status:'REVIEW_ONLY_NO_REDIRECT_AUTHORIZATION',historicalPaths:rows.length,groups};}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const input=JSON.parse(readFileSync(process.argv[2]||'planning/supplemental-expansion-candidate-ledger.json','utf8'));
 const rows=classifyLegacyMigration(listLegacySeoDispositions(),Object.values(input.families).flat());const out=process.argv[3]||'legacy-migration-review.json';writeFileSync(out,JSON.stringify({summary:summarizeMigration(rows),rows}));console.log(JSON.stringify(summarizeMigration(rows),null,2));
}
