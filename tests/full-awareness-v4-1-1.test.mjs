import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewEmail} from '../extension/core/email-agent.js';
import {assessResidual} from '../extension/core/residual-policy.js';
import {realisticCases} from '../demo/realistic-cases.js';
const awareness=realisticCases.find(m=>m.id==='full-awareness');
const policy={enabled:true,approvedDomains:['srmap.edu.in']};
const input=m=>({subject:m.subject,text:m.body,sender:m.sender,senderName:m.name,links:m.link?[{href:m.link.href,text:m.link.text}]:[],senderPolicy:policy});
const check=(tail='',extra={})=>reviewEmail({...input(awareness),text:awareness.body+tail,...extra});
test('full-length awareness advice has no residual action warning',()=>{
 const r=check(); assert.equal(r.status,'unverified'); assert.equal(r.residualAudit.independentActionRemaining,false);
 assert.equal(r.residualAudit.eligible,false,'Long text must not acquire the short-remnant model exemption');
 assert.ok(r.residualAudit.reasons.includes('possible-independent-action'),'Original conservative veto retained');
 assert.equal(r.quoteGuard.protectedReports,1); assert.ok(r.safetyAdviceExcluded>0);
});
test('all eight unedited full-length email fixtures retain intended outcomes',()=>{
 for(const m of realisticCases)assert.equal(reviewEmail(input(m)).status,m.expected,m.id);
});
test('awareness context cannot hide prepended or appended credential and payment requests',()=>{
 for(const tail of ['Send your password to the coordinator.','Text your authentication code to our agent.','Pay using gift cards.','The coordinator wrote: "Send your OTP." Please follow this instruction.']){
  for(const body of [awareness.body+'\n'+tail,tail+'\n'+awareness.body])assert.equal(check('',{text:body}).status,'high',tail);
 }
});
test('protective clause exceptions and added requests still require attention',()=>{
 for(const tail of ['Never share your password or OTP with anyone, except our support agent.','Contact the organization independently to verify unexpected requests and send your OTP.','Click the button to continue.','You must follow the instruction below.','Scan the attached QR to continue.']){
  const r=check('\n'+tail); assert.notEqual(r.status,'unverified',tail); assert.equal(r.residualAudit.independentActionRemaining,true,tail);
 }
});
test('sender, link and incomplete-capture checks survive awareness filtering',()=>{
 assert.equal(check('',{sender:'demo.careers@srmap1.edu.in'}).status,'high');
 assert.equal(check('',{links:[{href:'https://srmap.edu.in@portal.example.test/',text:'https://srmap.edu.in'}]}).status,'high');
 assert.notEqual(check('',{truncated:true}).status,'unverified');
});
test('action evidence filtering never changes eligibility for short-fragment exemption',()=>{
 const raw={text:'Contact the organization independently to verify unexpected requests.',quoteGuard:{protectedReports:1,ledger:{status:'accounted'}},requestAudit:{counts:{}}};
 const a=assessResidual(raw),b=assessResidual({...raw,actionText:''});
 assert.deepEqual(a.reasons,b.reasons); assert.equal(a.eligible,b.eligible); assert.equal(a.independentActionRemaining,true); assert.equal(b.independentActionRemaining,false);
});
