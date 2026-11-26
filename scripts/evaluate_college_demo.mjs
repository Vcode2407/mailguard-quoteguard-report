import fs from 'node:fs';
import crypto from 'node:crypto';
import {collegeScenarios} from '../demo/college-cases.js';
import {reviewEmail} from '../extension/core/email-agent.js';
const results=collegeScenarios.map(m=>{const r=reviewEmail({subject:m.subject,text:m.body,sender:m.sender,senderName:m.name,senderPolicy:m.senderPolicy});return {id:m.id,pair:m.pair,expected:m.expected,actual:r.status,match:r.status===m.expected,findings:r.findings.map(f=>({id:f.id,title:f.title,severity:f.severity})),explanation:m.teachingNote};});
const files=['extension/core/request-audit.js','extension/request-audit-view.js','demo/college-cases.js','demo/mail.js','demo/mail.html','demo/mail.css','extension/core/email-agent.js','extension/core/sender-policy.js','extension/core/model-data.js','extension/email-collector.js','extension/core/stress-test.js'];
const hashes=Object.fromEntries(files.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(new URL('../'+f,import.meta.url))).digest('hex')]));
const report={checkedAt:new Date().toISOString(),scope:'12 synthetic college-style examples in six matched pairs. Not real received mail or independent accuracy evaluation.',results,matched:results.filter(r=>r.match).length,total:results.length,hashes};
fs.writeFileSync(new URL('../evidence/realistic-college-results.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
