import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {reviewEmail} from './extension/core/email-agent.js';
import {reviewEmail as original} from './baseline/production-extension/core/email-agent.js';
import {reviewEmail as v3} from '../quoteguard-next/extension/core/email-agent.js';
import {predictReview} from './extension/core/text-model.js';
const here=path.dirname(fileURLToPath(import.meta.url));
const read=p=>JSON.parse(fs.readFileSync(path.join(here,p),'utf8'));
const saved=new Map(read('results/final.json').results.newStress.map(r=>[r.id,r]));
const learned=new Map(read('results/challenge-baseline.json').predictions.map(r=>[r.id,r.status]));
const out=path.join(here,'results/stress-reproduction.json');
if(fs.existsSync(out))throw Error('Existing reproduction preserved. Review it before choosing a new run and output.');
console.log('Local sequential inference. No refitting or paid services. Saved learned predictions reused.');
const results=[];
for(const row of read('dataset/challenge.json')){
 const input={...row,text:row.text||row.body||'',senderPolicy:{enabled:false}};
 const methods={candidate:reviewEmail(input).status,original:original(input).status,v3:v3(input).status,learned:learned.get(row.id),model:predictReview(input.text).review?'review':'unverified',noResidual:reviewEmail({...input,useResidualGuard:false}).status};
 const differences=Object.entries(methods).filter(([m,s])=>s!==saved.get(row.id).methods[m].status).map(([m])=>m);
 results.push({id:row.id,methods,differences});
}
const mismatches=results.filter(r=>r.differences.length);
fs.writeFileSync(out,JSON.stringify({rows:results.length,mismatches:mismatches.length,results},null,2));
console.log(JSON.stringify({rows:results.length,mismatches:mismatches.length,output:out}));
process.exitCode=mismatches.length?1:0;
