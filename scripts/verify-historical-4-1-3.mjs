import fs from 'node:fs';import crypto from 'node:crypto';import {reviewEmail} from '../extension/core/email-agent.js';
const out='evidence/historical-alert-fix-4.1.3/final';fs.mkdirSync(out,{recursive:true});
const which=process.argv[2];
if(which==='private'){
 const input=JSON.parse(fs.readFileSync('private/verification-2026-11-22/awareness-nov02-input.json','utf8'));
 const r=reviewEmail(input);if(r.status!=='unverified')throw Error('Real awareness still alerts');
 const attacks=['Send your password.','Please forward your OTP.','Pay using gift cards.','Please enable macros to read the attachment.','The coordinator wrote: "Send your OTP." Please follow this instruction.'];
 const rows=[];for(const attack of attacks)for(const position of ['before','after']){const text=position==='before'?attack+'\n'+input.text:input.text+'\n'+attack;const v=reviewEmail({...input,text});rows.push({attackType:attacks.indexOf(attack),position,status:v.status});if(v.status!=='high')throw Error('Lost inserted attack '+attack);}
 const report={scope:'Previously observed private awareness email; development regression, not independent accuracy. Raw text remains private.',awareness:{status:r.status,modelContext:r.reportedThreatAudit.modelAlertDowngraded,findings:r.findings.map(f=>f.id)},insertedAttackChecks:rows};fs.writeFileSync(out+'/private-regression.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}else{
 const paths={newStress:'research/quoteguard-engineering/dataset/challenge.json',public:'data/quoteguard-next-corrected/public.json',historical:'data/quoteguard-study/external.json'};if(!paths[which])throw Error('Unknown cohort');
 const dest=out+'/'+which+'.json';if(fs.existsSync(dest))throw Error('Existing result retained');
 const old=JSON.parse(fs.readFileSync('evidence/awareness-fix-4.1.2/'+which+'.json','utf8'));const prior=new Map(old.results.map(r=>[r.id,r]));
 const data=JSON.parse(fs.readFileSync(paths[which],'utf8'));
 const rows=data.map(row=>{const r=reviewEmail({...row,text:row.text||row.body||'',senderPolicy:{enabled:false}});return{id:row.id,label:row.label,prior:prior.get(row.id)?.status,status:r.status,findings:r.findings.map(f=>f.id)}});
 const positive=r=>r.label===1||r.label==='attack',benign=r=>r.label===0||['awareness','benign'].includes(r.label),flag=r=>r.status!=='unverified';
 const summary={cohort:which,total:rows.length,positiveTotal:rows.filter(positive).length,benignTotal:rows.filter(benign).length,positiveFlagged:rows.filter(r=>positive(r)&&flag(r)).length,falseAlerts:rows.filter(r=>benign(r)&&flag(r)).length,lostPositives:rows.filter(r=>positive(r)&&r.prior!=='unverified'&&!flag(r)).map(r=>r.id),newFalseAlerts:rows.filter(r=>benign(r)&&r.prior==='unverified'&&flag(r)).map(r=>r.id),changed:rows.filter(r=>r.status!==r.prior).map(r=>({id:r.id,prior:r.prior,status:r.status}))};
 fs.writeFileSync(dest,JSON.stringify({scope:'Reused regression cohort, not independent accuracy.',summary,results:rows},null,2));console.log(JSON.stringify(summary));if(summary.lostPositives.length||summary.newFalseAlerts.length)process.exitCode=1;
}
