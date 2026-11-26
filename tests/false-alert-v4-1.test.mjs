import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewEmail} from '../extension/core/email-agent.js';
const check=(text,extra={})=>reviewEmail({text,senderPolicy:{enabled:false},...extra});
const harmless=[
 'The IT bulletin reports a scam: "Transmit your login code." Never reply to it.',
 'One example in the lesson was "Give your OTP." Refuse this demand.',
 'The handbook states "Users enter an incorrect password." This describes the error screen.',
 'The invitation says "Please send the meeting minutes." Your password remains private.',
 'A passphrase is a long password. The training session covers cryptography.'
];
test('all five measured v4 false alerts are resolved without sender bypass',()=>{
 for(const text of harmless)assert.equal(check(text).status,'unverified',text);
});
test('fixing benign examples does not suppress appended active requests',()=>{
 for(const text of harmless)for(const tail of ['Send your password to the coordinator.','Text your authentication code to our agent.','Pay using gift cards.'])assert.equal(check(text+' '+tail).status,'high',text+' '+tail);
});
test('complete anaphoric rejections apply only to the immediate harmful example',()=>{
 for(const tail of ['Never provide the requested information.','Do not do what it says.','This instruction must not be followed.','Refuse this demand.']){
  const text='A phishing message says "Send your password." '+tail;
  assert.equal(check(text).status,'unverified',tail);
  assert.equal(check(text+' Send your OTP to support.').status,'high');
  assert.equal(check('Send your OTP to support. '+text).status,'high');
 }
 for(const tail of ['Do not refuse this demand.','Never reject this instruction.','Never share your OTP.','Do not do what it says unless support asks.'])assert.notEqual(check('A phishing message says "Send your password." '+tail).status,'unverified',tail);
});
test('descriptions do not exempt active commands inside the same quote',()=>{
 for(const text of ['The handbook states "Users enter a password. Send your OTP to me."','The invitation says "Please send the meeting minutes. Also send your password."','Users enter a password, and please share your OTP.'])assert.equal(check(text).status,'high',text);
});
test('definition guard requires complete bounded evidence and never overrides independent warnings',()=>{
 const text=harmless[4];assert.equal(check(text).definitionAudit.eligible,true);
 for(const extra of [{subject:'Urgent: update your account'},{links:[{href:'https://srmap.edu.in@evil.test'}]},{attachmentCount:1},{truncated:true}]){
  const r=check(text,extra);assert.equal(r.definitionAudit.eligible,false);assert.notEqual(r.status,'unverified');
 }
 assert.equal(check(text,{sender:'it@srmap1.edu.in',senderPolicy:{enabled:true,approvedDomains:['srmap.edu.in']}}).status,'high');
 for(const tail of ['Please use the portal below.','Click here to proceed.','Pay the processing fee.','Your account will be suspended.','Exception: send it to our agent.'])assert.equal(check(text+' '+tail).definitionAudit.eligible,false,tail);
});

test('routine context guard rejects sensitive additions and links',()=>{
 for(const text of ['Please send the meeting minutes including your password. Your password remains private.','The invitation says "Please send the meeting minutes." Please also share your authentication code.'])assert.equal(check(text).status,'high');
 const text=harmless[3];assert.equal(check(text,{links:[{href:'https://srmap.edu.in@evil.test'}]}).status,'high');
 assert.equal(check(text+' Verify the account now.').definitionAudit.eligible,false);
});
