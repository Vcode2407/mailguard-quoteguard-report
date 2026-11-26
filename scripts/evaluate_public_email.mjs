import fs from 'node:fs';import crypto from 'node:crypto';import {performance} from 'node:perf_hooks';
import {reviewEmail} from '../extension/core/email-agent.js';import {predictReview} from '../extension/core/text-model.js';
const split=process.argv[2]||'test';if(!['test','validation'].includes(split))throw new Error('Choose test or validation');
const inputUrl=new URL('../data/public-email/'+split+'.json',import.meta.url);
const rows=JSON.parse(fs.readFileSync(inputUrl));
const tally=()=>({tp:0,fp:0,tn:0,fn:0});
const counts={rules:tally(),model:tally(),combined:tally()};const timings=[];const errors=[];
for(const row of rows){
 const start=performance.now();
 const rules=reviewEmail({text:row.text,useModel:false}).status!=='unverified';
 const model=predictReview(row.text).review;
 const combined=reviewEmail({text:row.text}).status!=='unverified';
 timings.push(performance.now()-start);
 for(const [name,yes] of Object.entries({rules,model,combined})){
   counts[name][row.label?(yes?'tp':'fn'):(yes?'fp':'tn')]++;
 }
 if(combined!==Boolean(row.label))errors.push({id:row.id,expected:row.label,predicted:Number(combined)});
}
const metrics=c=>({...c,precision:c.tp/(c.tp+c.fp||1),recall:c.tp/(c.tp+c.fn||1),f1:2*c.tp/(2*c.tp+c.fp+c.fn||1),falsePositiveRate:c.fp/(c.fp+c.tn||1),accuracy:(c.tp+c.tn)/rows.length});
timings.sort((a,b)=>a-b);
const sourceFiles=['extension/core/quote-guard.js','extension/core/request-audit.js','extension/core/sender-policy.js','extension/core/email-agent.js','extension/core/text-model.js','extension/core/model-data.js','extension/core/analyzer.js','extension/core/stress-test.js'];
const report={dataset:'Cyber Cop / zefang-liu public email benchmark',version:'2.5.0',split,evaluation:split==='test'?'Reused v2.0 test split for before/after comparison, not a fresh independent holdout. Positive means dataset-labelled phishing/spam; review and high both count as flagged.':'Validation-only calibration. Positive means dataset-labelled phishing/spam; review and high both count as flagged.',rows:rows.length,metrics:Object.fromEntries(Object.entries(counts).map(([k,c])=>[k,metrics(c)])),threeModesLatencyMs:{median:timings[Math.floor(timings.length*.5)],p95:timings[Math.floor(timings.length*.95)]},errorIds:errors,hashes:Object.fromEntries(sourceFiles.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(new URL('../'+f,import.meta.url))).digest('hex')])),testSha256:crypto.createHash('sha256').update(fs.readFileSync(inputUrl)).digest('hex'),limitations:['Test split was previously inspected; comparison is not fresh external validation','Historical mixed spam/phishing labels','One source collection, not an external-source or prospective test','Template grouping is heuristic; near duplicates can remain','These scores do not prove accuracy on current Gmail or university phishing']};
fs.writeFileSync(new URL('../evidence/'+(split==='test'?'public-email-evaluation.json':'public-email-validation-v2.1.json'),import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,errorIds:errors.length,hashes:undefined},null,2));
