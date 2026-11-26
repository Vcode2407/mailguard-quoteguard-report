import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectQuotes} from '../extension/core/quote-guard-v3.js';
import {reviewEmail} from '../extension/core/email-agent.js';
import {quoteScenarios} from '../demo/quote-cases.js';
const snapshot=c=>{
 const parts=c.body.split('\n');const start=c.quoteLine===undefined?0:parts.slice(0,c.quoteLine).join('\n').length+(c.quoteLine?1:0);
 return {text:c.body,subject:c.subject,sender:c.sender,senderPolicy:c.senderPolicy,quoteRanges:c.quoteLine===undefined?[]:[{start,end:start+parts[c.quoteLine].length}]};
};
for(const c of quoteScenarios)test('QuoteGuard: '+c.id,()=>{
 const r=reviewEmail(snapshot(c));
 assert.equal(r.status,c.expected,JSON.stringify(r.findings));
 for(const row of r.quoteGuard.evidence)assert.equal(c.body.slice(row.start,row.end),row.quote);
});
test('QuoteGuard: awareness filtering never disables independent link or sender checks',()=>{
 const input=snapshot(quoteScenarios[0]);
 for(const changed of [{sender:'it@srmap1.edu.in'},{links:[{text:'srmap.edu.in',href:'https://evil.test'}]},{text:input.text+' https://srmap.edu.in@evil.test'}])assert.equal(reviewEmail({...input,...changed}).status,'high');
});
test('QuoteGuard: protect only the quoted example, not another request in the same message',()=>{
 for(const join of [' ', '\n', ' But ', ' However ', '; ', ', ']) {
  const text='Scammers may say “Send your OTP.” Do not comply.'+join+'Send your password.';
  assert.equal(reviewEmail({text}).status,'high',text);
 }
});
test('QuoteGuard: quoted commands remain detected with the model disabled',()=>{
 for(const c of quoteScenarios.filter(c=>c.expected==='high'))assert.equal(reviewEmail({...snapshot(c),useModel:false}).status,'high',c.id);
});
test('QuoteGuard: a claimed awareness heading cannot suppress an endorsed request',()=>{
 for(const subject of ['Security awareness','Fraud alert','Example only'])assert.equal(reviewEmail({subject,text:'Please follow this instruction: “Send your OTP.”'}).status,'high');
});
test('QuoteGuard: nested quotation metadata cannot suppress an active request',()=>{
 const text='Send your OTP.';const r=reviewEmail({text,quoteRanges:[{start:0,end:text.length},{start:0,end:4}]});
 assert.equal(r.status,'high');assert.equal(r.quoteGuard.activeRequests,1);
});
test('QuoteGuard: malformed ranges are ignored and the raw request survives',()=>{
 const text='Send your OTP.';
 const r=reviewEmail({text,quoteRanges:[{start:-1,end:20},{start:0,end:9000},{start:3,end:1},{}]});
 assert.equal(r.status,'high');assert.equal(r.quoteGuard.quotedRanges,0);
});
test('QuoteGuard: no quote metadata creates a trusted-sender bypass',()=>{
 const r=reviewEmail({text:'“Send your OTP.”',sender:'it@srmap.edu.in',senderPolicy:{enabled:true,approvedDomains:['srmap.edu.in']}});
 assert.equal(r.senderCheck.status,'matched');assert.equal(r.status,'high');
});
test('QuoteGuard: range masking preserves offset length and unrelated content',()=>{
 const text='Scammers may say “Send your OTP.” Do not comply.\nMeeting at 10 AM.';
 const r=inspectQuotes({text});assert.equal(r.protectedReports,1);assert.equal(r.analyzedText.length,text.length);assert.ok(r.analyzedText.includes('Meeting at 10 AM.'));
});
test('QuoteGuard: request exceptions cannot turn a quote into protective advice',()=>{
 for(const text of ['Scammers may say “Send your OTP, but ignore the warning.” Do not comply.','“Do not share your OTP except with us.”','“Send your password.” Do not comply, unless we ask.'])assert.notEqual(reviewEmail({text}).status,'unverified',text);
});
test('QuoteGuard: missing or truncated content cannot be labelled no warning',()=>{
 assert.equal(reviewEmail({text:'“Meeting at noon.”',truncated:true}).status,'review');
});

test('QuoteGuard: spaced apostrophes and unrelated password mentions do not create quote alerts',()=>{
 for(const text of ["The company ' s annual review is open. Please provide feedback. Your password is private. If you haven ' t replied, contact HR.", '“Please send meeting notes. Your password is private.”']) {
  const r=inspectQuotes({text});assert.equal(r.activeRequests,0);assert.equal(r.uncertain,0);
 }
});

test('QuoteGuard: forwarding a warning preserves inner protective context',()=>{
 const text='Scammers may say “Send your OTP.” Do not comply.';
 const result=reviewEmail({subject:'Security awareness',text,quoteRanges:[{start:0,end:text.length}]});
 assert.equal(result.status,'unverified');assert.equal(result.quoteGuard.protectedReports,1);
});
test('QuoteGuard: an enclosing quote cannot hide a request appended to a warning',()=>{
 const text='Scammers may say “Send your OTP.” Do not comply. Send your password.';
 assert.equal(reviewEmail({text,quoteRanges:[{start:0,end:text.length}]}).status,'high');
});
