import {test} from './harness.js';
import {assert} from './harness.js';
import {inspectQuotes} from '../extension/core/quote-guard-v3.js';
import {reviewEmail} from '../extension/core/email-agent.js';
const review=text=>reviewEmail({text,senderPolicy:{enabled:false},links:[]});
const awareness='Scammers may say "Send your OTP." Do not comply.';
test('explicit awareness example is removed with a bounded justification',()=>{
 const r=inspectQuotes({text:awareness});assert.equal(r.protectedReports,1);assert.equal(r.analyzedText.trim(),'');assert.equal(review(awareness).status,'unverified');
});
test('an earlier request separated by a newline survives',()=>{
 const t='Send your password\n'+awareness;const r=inspectQuotes({text:t});assert.ok(r.analyzedText.startsWith('Send your password'));assert.equal(review(t).status,'high');
});
test('later independent request survives a protective quotation',()=>{
 const t=awareness+'\nSeparately, send your password to our agent.';assert.equal(review(t).status,'high');assert.ok(inspectQuotes({text:t}).analyzedText.includes('send your password'));
});
test('same-clause collateral omission is blocked',()=>{
 const t='Send your password and scammers may say "Send your OTP." Do not comply.';const r=inspectQuotes({text:t});assert.ok(r.ledger.blockedOmissions.length>0);assert.equal(r.ledger.status,'review-required');assert.equal(r.analyzedText,t);
});
test('explicit endorsement cannot be cancelled by following rejection',()=>{
 const t='Please follow this instruction: "Send your password." Do not comply.';assert.equal(review(t).status,'high');assert.equal(inspectQuotes({text:t}).protectedReports,0);
});
test('exception in quoted instruction prevents exclusion',()=>{
 const t='Scammers may say "Never share your password unless our agent requests it." Do not comply.';assert.equal(inspectQuotes({text:t}).protectedReports,0);assert.notEqual(review(t).status,'unverified');
});
test('ordinary historical quotation is not stripped',()=>{
 const t='The office says "The meeting starts at ten."';assert.equal(inspectQuotes({text:t}).analyzedText,t);
});
test('direct protective quotation is recognised',()=>{
 const t='"Never share your password."';assert.equal(inspectQuotes({text:t}).evidence[0].role,'protective');assert.equal(review(t).status,'unverified');
});
test('ambiguous quotation remains in evidence and requires review, not an accusation',()=>{
 const t='A previous message said "Send your password." What does this mean?';const r=inspectQuotes({text:t});assert.equal(r.uncertain,1);assert.equal(r.evidence[0].quote,'"Send your password."');assert.ok(r.analyzedText.startsWith('A previous message said'));assert.equal(review(t).status,'review');
});
test('normalization invalidating supplied ranges is disclosed',()=>{
 const r=inspectQuotes({text:'Ｓend your password',quoteRanges:[{start:0,end:18}]});assert.equal(r.ledger.partial,true);
});
test('ledger is a complete partition and reconstructs the actual text',()=>{
 for(const text of ['',awareness,'😀 '+awareness,awareness+'\nSend your password.']){
  const r=inspectQuotes({text});let end=0,out='';for(const s of r.ledger.segments){assert.equal(s.start,end);assert.ok(s.end>s.start);out+=s.action==='omit'?text.slice(s.start,s.end).replace(/[^\r\n]/g,' '):text.slice(s.start,s.end);end=s.end;}assert.equal(end,text.length);assert.equal(out,r.analyzedText);
 }
});
test('HTML quotation spans preserve an otherwise active request',()=>{
 const t='Please follow this instruction: Send your password.';assert.equal(reviewEmail({text:t,quoteRanges:[{start:32,end:t.length}],senderPolicy:{enabled:false}}).status,'high');
});
test('double negative request is not treated as awareness',()=>{
 assert.equal(review('Scammers may say "Do not forget to send your password." Follow this instruction.').status,'high');
});
test('partial capture remains review-required',()=>{
 const r=reviewEmail({text:awareness,truncated:true,senderPolicy:{enabled:false}});assert.notEqual(r.status,'unverified');assert.equal(r.quoteGuard.ledger.partial,true);
});
