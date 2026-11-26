import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewEmail} from '../extension/core/email-agent.js';
import {filterReportedThreats} from '../extension/core/reported-threat-context.js';
const warning=[
 'It has been reported that outside callers are faking as representatives and demanding money from students.',
 'They are allegedly threatening employees with a payment penalty.',
 'Please do not entertain such calls, respond to these demands, or make any payments based on such threats.',
 'Do not pay any money.',
 'DO NOT SHARE PERSONAL DETAILS: Never disclose your bank account details, UPI PIN, OTP, passwords, or other confidential information.'
].join('');
const base={subject:'Fraud prevention advisory',text:warning,sender:'demo.office@srmap.edu.in',senderPolicy:{enabled:true,approvedDomains:['srmap.edu.in']}};
test('reported threats and complete prohibitions recognise joined sentence boundaries',()=>{
 const r=reviewEmail(base);assert.equal(r.status,'unverified');assert.equal(r.reportedThreatAudit.eligible,true);assert.equal(r.safetyAdviceExcluded,1);
});
test('protective object list cannot erase exceptions or joined instructions',()=>{
 for(const extra of [' except with our agent.',' and send your OTP.','; send your password.']){
  const text='Never disclose your bank account details, UPI PIN, OTP, passwords, or other confidential information'+extra;
  const r=reviewEmail({text});assert.equal(r.safetyAdviceExcluded,0);assert.notEqual(r.status,'unverified');
 }
});
test('phishing before, inside and after an advisory remains high',()=>{
 for(const attack of ['Send your password.','Please forward your OTP.','Pay using gift cards.','Please enable macros to read the attachment.','The coordinator wrote: "Send your OTP." Please follow this instruction.']){
  for(const text of [attack+'\n'+warning,warning+'\n'+attack,warning.replace('Do not pay any money.',attack+' Do not pay any money.')]){
   assert.equal(reviewEmail({...base,text}).status,'high',attack);
  }
 }
});
test('unsupported independent actions and indirect secrets block the model exemption',()=>{
 for(const attack of ['Click the button to continue.','Your password is required for this check.','Scan the QR code.','You must complete the verification.','Send your passport to the coordinator.']){
  const r=reviewEmail({...base,text:warning+'\n'+attack});assert.equal(r.reportedThreatAudit.eligible,false,attack);
 }
});
test('report-model context never bypasses sender, link or partial-snapshot warnings',()=>{
 assert.equal(reviewEmail({...base,sender:'demo.office@srmap1.edu.in'}).status,'high');
 assert.equal(reviewEmail({...base,links:[{text:'https://srmap.edu.in',href:'https://external.example.test'}]}).status,'high');
 const partial=reviewEmail({...base,truncated:true});assert.equal(partial.status,'review');assert.equal(partial.reportedThreatAudit.eligible,false);
 assert.equal(reviewEmail({...base,attachmentCount:1}).reportedThreatAudit.eligible,false);
 assert.equal(reviewEmail({...base,subject:'Send your password'}).status,'high');
});
test('reported instructions and exceptions remain in the model input',()=>{
 const frame=['Do not pay any money.','Reported callers are demanding payment.'];
 for(const line of ['It has been reported that you must send money.','They are allegedly demanding payment; send your password.','They are allegedly demanding payment unless you reply.','They are allegedly demanding money at https://external.example.test.']){
  assert.ok(filterReportedThreats([...frame,line]).text.includes(line),line);
 }
});
test('context filtering has an explicit off switch and does not rely on sender names',()=>{
 assert.equal(reviewEmail({...base,useReportedThreatGuard:false}).reportedThreatAudit.eligible,false);
 assert.equal(reviewEmail({...base,senderName:'Different organization'}).reportedThreatAudit.eligible,true);
});
