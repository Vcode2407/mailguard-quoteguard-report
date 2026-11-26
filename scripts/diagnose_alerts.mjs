import fs from 'node:fs';import {reviewEmail} from '../extension/core/email-agent.js';
const rows=JSON.parse(fs.readFileSync(new URL('../data/public-email/validation.json',import.meta.url)));
const groups={};const sole={};let fp=0,tp=0,fn=0,tn=0;
for(const r of rows){const result=reviewEmail({text:r.text});const alert=result.status!=='unverified';
if(alert&&r.label)tp++;else if(alert){fp++;const ids=result.findings.filter(f=>f.severity!=='info').map(f=>f.id);for(const id of ids)groups[id]=(groups[id]||0)+1;if(ids.length===1)sole[ids[0]]=(sole[ids[0]]||0)+1;}else if(r.label)fn++;else tn++;
}const report={split:'validation',rows:rows.length,tp,fp,fn,tn,falseAlertFindings:groups,soleFalseAlertFindings:sole};fs.writeFileSync(new URL('../evidence/alert-diagnosis-validation.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));