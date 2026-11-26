import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';import {performance} from 'node:perf_hooks';
import {reviewEmail} from './extension/core/email-agent.js';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const out=path.join(here,'results/regression.json');if(fs.existsSync(out))throw Error('Preserve saved evaluation; changed-code reruns need a new filename and reason');
console.log(JSON.stringify({check:'regression',paidCalls:0,parallelChecks:0,reusedBaselines:true}));
const old=read('research/quoteguard-next/results/final.json'),fresh=read('research/quoteguard-next/results/corrected-public.json'),learned=read('research/quoteguard-paper/results/learned-baseline.json');
const lr=new Map(learned.predictions.test.map(r=>[r.id,r]));
const sets={constructed:read('research/quoteguard-study/dataset/constructed.json').filter(r=>r.split==='test'),historical:read('data/quoteguard-study/external.json'),public:read('data/quoteguard-next-corrected/public.json'),college:read('private/college-mail/reviewed-samples.json').samples};
const baseline={constructed:new Map(old.results.legacyConstructed.map(r=>[r.id,r])),historical:new Map(old.results.legacyExternal.map(r=>[r.id,r])),public:new Map(fresh.results.correctedPublic.map(r=>[r.id,r]))};
const output={date:new Date().toISOString(),scope:'All cohorts previously inspected: regression only',results:{},summary:{},hashes:{}};
const pack=r=>({status:r.status,findings:r.findings.map(f=>f.id),roles:r.quoteGuard?.evidence.map(e=>e.role),omissions:r.quoteGuard?.ledger.segments.filter(s=>s.action==='omit').length||0,residualDowngraded:r.residualAudit.modelAlertDowngraded});
for(const [name,rows]of Object.entries(sets)){
 let results=[];const timings=[];
 for(const row of rows){const input={...row,text:row.text||row.body||'',senderPolicy:{enabled:false}};const t=performance.now(),r=reviewEmail(input);timings.push(performance.now()-t);
 const methods={candidate:pack(r)};const saved=baseline[name]?.get(row.id);if(saved){methods.original=saved.methods.original;methods.v3=saved.methods.candidate;methods.model=saved.methods.model;}
 if(name==='constructed'){methods.learned={status:lr.get(row.id).status};methods.noResidual=pack(reviewEmail({...input,useResidualGuard:false}));}
 results.push({id:row.id,label:row.label,source:row.source||name,cluster:row.cluster||row.family||row.id,variant:row.variant,methods});
 }
 output.results[name]=results;const summary={};
 for(const m of Object.keys(results[0].methods)){
 const count=(pred,flag)=>results.filter(pred).filter(flag).length;const flagged=r=>r.methods[m].status!=='unverified';
 summary[m]={rows:results.length,awarenessAlerts:count(r=>r.label==='awareness',flagged),awarenessN:count(r=>r.label==='awareness',()=>true),activeFlagged:count(r=>r.label==='attack',flagged),activeHigh:count(r=>r.label==='attack',r=>r.methods[m].status==='high'),activeN:count(r=>r.label==='attack',()=>true),ambiguousReview:count(r=>r.label==='ambiguous',r=>r.methods[m].status==='review'),ambiguousN:count(r=>r.label==='ambiguous',()=>true),tp:count(r=>r.label===1,flagged),fn:count(r=>r.label===1,r=>!flagged(r)),fp:count(r=>r.label===0,flagged),tn:count(r=>r.label===0,r=>!flagged(r))};
 }
 timings.sort((a,b)=>a-b);summary.localTimingMs={median:timings[Math.floor(timings.length/2)],p95:timings[Math.floor(timings.length*.95)],note:'Descriptive warm-process CPU timing; not a production latency benchmark'};
 output.summary[name]=summary;console.log(JSON.stringify({set:name,summary}));
}
for(const f of ['email-agent.js','quote-guard-v3.js','request-audit.js','residual-policy.js','model-data.js'])output.hashes[f]=crypto.createHash('sha256').update(fs.readFileSync(path.join(here,'extension/core',f))).digest('hex');
fs.writeFileSync(out,JSON.stringify(output,null,2));
