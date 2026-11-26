import fs from 'node:fs';import crypto from 'node:crypto';import {performance} from 'node:perf_hooks';
import {predictReview,predictWithModel} from '../extension/core/text-model.js';import {reviewEmail} from '../extension/core/email-agent.js';
import {MODEL as baseline} from '../archive/v2.5-before-assistant/extension/core/model-data.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(new URL('../'+p,import.meta.url))).digest('hex');
const training=read('evidence/expanded-model-training.json');if(!training.promotionGatePassed||sha('extension/core/model-data.js')!==training.candidateSha256)throw Error('Model is not the frozen validation-selected candidate');
const tally=()=>({tp:0,fp:0,tn:0,fn:0});
const metric=c=>({...c,precision:c.tp/(c.tp+c.fp||1),recall:c.tp/(c.tp+c.fn||1),falsePositiveRate:c.fp/(c.fp+c.tn||1),accuracy:(c.tp+c.tn)/(c.tp+c.tn+c.fp+c.fn),f1:2*c.tp/(2*c.tp+c.fp+c.fn||1)});
const results={},errors={};let total=0;
for(const [source,folder]of [['existing','public-email'],['additional','expanded-email']]){
 const input='data/'+folder+'/test.json',rows=read(input),counts={baselineModel:tally(),newModel:tally(),combined:tally()},times=[];errors[source]=[];
 for(const row of rows){
  const old=predictWithModel(row.text,baseline).review,newModel=predictReview(row.text).review;
  const start=performance.now(),combined=reviewEmail({text:row.text}).status!=='unverified';times.push(performance.now()-start);
  for(const [name,positive]of Object.entries({baselineModel:old,newModel,combined}))counts[name][row.label?(positive?'tp':'fn'):(positive?'fp':'tn')]++;
  if(combined!==Boolean(row.label))errors[source].push({id:row.id,expected:row.label,predicted:Number(combined)});
 }
 times.sort((a,b)=>a-b);results[source]={rows:rows.length,testSha256:sha(input),metrics:Object.fromEntries(Object.entries(counts).map(([name,c])=>[name,metric(c)])),combinedLatencyMs:{median:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)]}};total+=rows.length;
 console.log(JSON.stringify({source,...results[source]},null,2));
}
const aggregate=Object.fromEntries(['baselineModel','newModel','combined'].map(name=>{const c=tally();for(const result of Object.values(results))for(const key of Object.keys(c))c[key]+=result.metrics[name][key];return [name,metric(c)];}));
const files=['extension/core/quote-guard.js','extension/core/request-audit.js','extension/core/email-agent.js','extension/core/sender-policy.js','extension/core/analyzer.js','extension/core/text-model.js','extension/core/model-data.js','scripts/evaluate-expanded-email.mjs','scripts/train_expanded_email.py','scripts/prepare_expanded_email.py'];
const report={version:'3.0.0',checkedAt:new Date().toISOString(),trainingRows:training.trainingRows,threshold:training.selected.threshold,rows:total,results,aggregate,previousCombinedExisting:read('archive/v2.5-before-assistant/evidence/public-email-evaluation.json').metrics.combined,errorIds:errors,hashes:Object.fromEntries(files.map(f=>[f,sha(f)])),limitations:['Existing 2593-message test is reused, not fresh external validation','Additional 5384-message grouped holdout was not used for fitting or threshold selection','Historical mixed spam/phishing labels, not current university phishing','Same source families as training; not external-source or prospective validation','Heuristic duplicate grouping cannot exclude all semantic near-duplicates','Aggregate results depend on this dataset mixture; no universal Gmail accuracy claim','No private messages were used for model fitting']};
fs.writeFileSync(new URL('../evidence/expanded-email-evaluation.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify({rows:total,aggregate},null,2));
