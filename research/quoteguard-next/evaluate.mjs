import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {reviewEmail as candidate} from './extension/core/email-agent.js';
import {reviewEmail as original} from '../../extension/core/email-agent.js';
import {runMethod} from '../quoteguard-study/methods.mjs';
import {predictReview} from '../../extension/core/text-model.js';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const mode=process.argv[2];if(!['development','final'].includes(mode))throw Error('Specify development or final');
if(mode==='final'){
 const frozen=read(path.join(here,'freeze.json'));
 for(const [rel,expected] of Object.entries(frozen.hashes))if(sha(path.join(root,rel))!==expected)throw Error('Frozen input changed: '+rel);
}
const bfile=path.join(here,'budgets.json'),b=read(bfile),key=mode==='final'?'finalEvaluations':'developmentEvaluations';
if(b.used[key]>=b.limits[key])throw Error('Budget exhausted; no repeated evaluation');
console.log(JSON.stringify({check:mode,remainingBefore:b.limits[key]-b.used[key],reservedFinal:b.limits.finalEvaluations-b.used.finalEvaluations,meteredCalls:0}));
const out=path.join(here,'results',mode+(mode==='development'?'-'+(b.used[key]+1):'')+'.json');
if(fs.existsSync(out))throw Error('Existing evidence preserved');
b.used[key]++;fs.writeFileSync(bfile,JSON.stringify(b,null,2));
const prior=read(path.join(root,'research/quoteguard-study/dataset/constructed.json'));
let sets=mode==='development'?{development:prior.filter(x=>x.split==='development'),collegeRegression:read(path.join(root,'private/college-mail/reviewed-samples.json')).samples}:{legacyConstructed:prior.filter(x=>x.split==='test'),legacyExternal:read(path.join(root,'data/quoteguard-study/external.json')),freshPublic:read(path.join(root,'data/quoteguard-next/public.json'))};
if(mode==='final'&&fs.existsSync(path.join(root,'private/college-mail/fresh-2026-11-22.json')))sets.freshCollege=read(path.join(root,'private/college-mail/fresh-2026-11-22.json')).samples;
const hashes={};
for(const rel of ['research/quoteguard-next/protocol.json','research/quoteguard-next/evaluate.mjs','research/quoteguard-next/extension/core/quote-guard-v3.js','research/quoteguard-next/extension/core/request-audit.js','research/quoteguard-next/extension/core/email-agent.js','research/quoteguard-next/extension/core/model-data.js','extension/core/email-agent.js','extension/core/quote-guard.js','extension/core/model-data.js']){
 hashes[rel]=sha(path.join(root,rel));
}
if(mode==='final')Object.assign(hashes,read(path.join(here,'freeze.json')).hashes);
const results={},summary={};
for(const [name,rows]of Object.entries(sets)){
 const predictions=[];
 for(const row of rows){
  const input={...row,text:row.text||row.body||'',senderPolicy:{enabled:false},useModel:true};
  const methods={};const a=original(input),c=candidate(input),v2=runMethod('quoteguard-v2',input),model=predictReview(input.text);
  for(const [method,r]of [['original',a],['candidate',c]])methods[method]={status:r.status,findings:r.findings.map(f=>f.id),roles:r.quoteGuard?.evidence.map(e=>({role:e.role,start:e.start,end:e.end})),omissions:r.quoteGuard?.ledger?.segments.filter(s=>s.action==='omit').length||0,blockedOmissions:r.quoteGuard?.ledger?.blockedOmissions.length||0};
  methods.v2={status:v2.status,findings:v2.findings};
  methods.model={status:model.review?'review':'unverified'};
  predictions.push({id:row.id,source:row.source||name,label:row.label,family:row.family||row.cluster||row.id,cluster:row.cluster||row.group||row.id,variant:row.variant||null,methods});
 }
 results[name]=predictions;summary[name]={};
 for(const method of ['original','candidate','v2','model']){
  const rs=predictions;const aw=rs.filter(r=>r.label==='awareness'),att=rs.filter(r=>r.label==='attack'),amb=rs.filter(r=>r.label==='ambiguous'),ordinary=rs.filter(r=>r.label==='benign');
  const neg=rs.filter(r=>r.label===0),pos=rs.filter(r=>r.label===1);
  const flags=rs=>rs.filter(r=>r.methods[method].status!=='unverified').length;
  const families=[...new Set([...aw,...att].map(r=>r.family))];
  summary[name][method]={rows:rs.length,awarenessAlerts:flags(aw),awarenessN:aw.length,activeFlagged:flags(att),activeHigh:att.filter(r=>r.methods[method].status==='high').length,activeN:att.length,ambiguousReview:amb.filter(r=>r.methods[method].status==='review').length,ambiguousN:amb.length,ordinaryAlerts:flags(ordinary),ordinaryN:ordinary.length,pairedSuccess:families.filter(f=>rs.filter(r=>r.family===f&&['awareness','attack'].includes(r.label)).every(r=>(r.methods[method].status!=='unverified')===(r.label==='attack'))).length,pairedN:families.length,tp:flags(pos),fn:pos.length-flags(pos),fp:flags(neg),tn:neg.length-flags(neg)};
 }
 console.log(JSON.stringify({set:name,candidate:summary[name].candidate,original:summary[name].original}));
}
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({date:'2026-11-22',mode,hashes,summary,results},null,2));
console.log('Saved '+out);
