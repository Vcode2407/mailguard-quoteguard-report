import fs from 'node:fs';import crypto from 'node:crypto';
import {reviewEmail as baseline} from '../research/baseline-v2.2.1/core/email-agent.js';
import {reviewEmail as current} from '../extension/core/email-agent.js';
const dataFile=new URL('../research/request-scope-benchmark.json',import.meta.url);
const data=JSON.parse(fs.readFileSync(dataFile));
const counts=()=>({tp:0,fp:0,tn:0,fn:0});const tally={baseline:counts(),current:counts()};let correctRole=0,spanCorrect=0,spanTotal=0;
const results=data.rows.map(row=>{
 const input={text:row.text,subject:row.subject};const before=baseline(input);const after=current(input);
 const role=after.requestAudit.evidence[0]?.role||'none';if(role===row.expectedRole)correctRole++;
 for(const e of after.requestAudit.evidence){spanTotal++;const source=(e.field==='subject'?row.subject:row.text).normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'');if(source.slice(e.start,e.end)===e.quote)spanCorrect++;}
 if(row.label!==null)for(const [key,result] of [['baseline',before],['current',after]])tally[key][row.label?(result.status==='unverified'?'fn':'tp'):(result.status==='unverified'?'tn':'fp')]++;
 return {id:row.id,family:row.family,position:row.position,label:row.label,expectedRole:row.expectedRole,actualRole:role,baseline:before.status,current:after.status,newGuard:after.findings.some(f=>f.id==='scoped-secret-request')};
});
const families=Object.fromEntries([...new Set(results.map(r=>r.family))].map(f=>{const a=results.filter(r=>r.family===f);return [f,{rows:a.length,roleMatches:a.filter(r=>r.actualRole===r.expectedRole).length,baselineFlagged:a.filter(r=>r.baseline!=='unverified').length,currentFlagged:a.filter(r=>r.current!=='unverified').length}];}));
const sources=['extension/core/request-audit.js','extension/core/email-agent.js','extension/core/model-data.js','research/baseline-v2.2.1/core/email-agent.js','research/request-scope-benchmark.json','scripts/evaluate_request_scope.mjs'];
const report={version:'2.3.0',checkedAt:new Date().toISOString(),scope:data.scope,rows:results.length,binaryRows:results.filter(r=>r.label!==null).length,roleMatches:correctRole,spanCorrect,spanTotal,counts:tally,families,results,hashes:Object.fromEntries(sources.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(new URL('../'+f,import.meta.url))).digest('hex')]))};
fs.writeFileSync(new URL('../evidence/request-scope-evaluation.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify({...report,results:undefined,hashes:undefined},null,2));
