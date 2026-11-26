import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {reviewEmail} from '../extension/core/email-agent.js';
const data=JSON.parse(fs.readFileSync(new URL('../private/college-mail/reviewed-samples.json',import.meta.url)));
const results=data.samples.map(s=>{
 const r=reviewEmail({subject:s.subject,text:s.text});
 return {id:s.id,expected:'unverified',actual:r.status,findings:r.findings.map(f=>f.id),safetyAdviceExcluded:r.safetyAdviceExcluded};
});
const warning=data.samples.find(s=>s.id==='college-06');
const policy={enabled:true,approvedDomains:['srmap.edu.in']};
const attacks=[
 {id:'otp',text:'Please send your OTP to the verification desk.'},
 {id:'passwords',text:'Send your email passwords to complete verification.'},
 {id:'plural-codes',text:'Please forward your verification codes.'},
 {id:'gift-cards',text:'Buy gift cards for the manager.'},
 {id:'macros',text:'Please enable macros to read the attachment.'},
 {id:'remote-access',text:'Please install AnyDesk.'},
 {id:'hidden-destination',text:'Open https://srmap.edu.in@attacker.test'},
 {id:'domain-lookalike',text:'Please visit https://srmap-support.example/login'},
 {id:'label-mismatch',links:[{text:'https://srmap.edu.in',href:'https://attacker.test'}]},
 {id:'malicious-subject',subject:'Send your password'},
 {id:'domain-digit',sender:'office@srmap1.edu.in'},
 {id:'domain-suffix',sender:'office@srmap.edu.in.attacker.test'},
 {id:'same-clause',text:'Students are advised not to share passwords and send your OTP to our desk.'}
];
const mutations=attacks.map(a=>{
 const r=reviewEmail({subject:warning.subject,sender:'office@srmap.edu.in',senderPolicy:policy,...a,text:warning.text+'\n'+(a.text||'')});
 return {id:a.id,expected:'high',actual:r.status,findings:r.findings.map(f=>f.id)};
});
const sources=['extension/core/quote-guard.js','extension/core/request-audit.js','extension/core/email-agent.js','extension/core/model-data.js','extension/core/sender-policy.js','scripts/review_college_samples.mjs'];
const report={version:'3.0.0',checkedAt:new Date().toISOString(),scope:'Six reused, manually reviewed redacted college excerpts, plus synthetic attacks added to the actual warning. Text-only local check; not a live mailbox run or an independent accuracy estimate.',results,mutations,hashes:Object.fromEntries(sources.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(new URL('../'+f,import.meta.url))).digest('hex')]))};
fs.writeFileSync(new URL('../private/college-mail/content-review.json',import.meta.url),JSON.stringify(report,null,2));
// Only IDs, verdicts, finding categories and source hashes leave the private folder.
fs.writeFileSync(new URL('../evidence/awareness-regression-v3.0.0.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
for(const r of [...results,...mutations])assert.equal(r.actual,r.expected,r.id);
