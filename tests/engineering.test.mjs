import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewEmail} from '../extension/core/email-agent.js';
import {inspectQuotes} from '../extension/core/quote-guard-v3.js';
import {auditRequests} from '../extension/core/request-audit.js';
const advice='Scammers may say "Send your OTP." Do not comply.';
const check=(text,more={})=>reviewEmail({text,senderPolicy:{enabled:false},...more});
test('disclosure synonyms reach the final verdict without the model',()=>{
 for(const verb of ['Send','Share','Forward','Disclose','Reveal','Email','Give','Copy','Text','Transmit','Paste'])
  assert.equal(check(verb+' your authentication code to our agent.',{useModel:false}).status,'high',verb);
});
test('short descriptive remnants no longer cause model-only warnings',()=>{
 for(const prefix of ['The discussion concerns a receipt.','A note about equipment scheduling.','This message concerns the fee receipt.']){
  const r=check(prefix+'\n'+advice);
  assert.equal(r.status,'unverified',prefix);
  assert.ok(r.residualAudit.eligible);
 }
});
test('residual gate retains independently actionable and hidden-link evidence',()=>{
 for(const tail of ['Text your authentication code to our agent.','Scan the attached QR to continue.','Click the button to continue.','Please pay the processing charge.','Call 9876543210 now.']){
  const r=check(advice+'\n'+tail);assert.notEqual(r.status,'unverified',tail);assert.equal(r.residualAudit.eligible,false,tail);
 }
 assert.equal(check(advice,{links:[{href:'https://srmap.edu.in@evil.test',text:''}]}).status,'high');
});
test('descriptions and distant verbs do not turn an entire quote into a request',()=>{
 for(const quote of ['Please send the meeting notes. Your password is private.','Users enter an incorrect password.','A passphrase is a long password. You do not use it to read email.']){
  const r=inspectQuotes({text:'"'+quote+'"'});assert.equal(r.activeRequests,0,quote);
 }
});
test('generic action outside quote prevents an overbroad omission',()=>{
 const r=inspectQuotes({text:'Pay the processing charge and scammers may say "Send your OTP." Do not comply.'});
 assert.ok(r.ledger.blockedOmissions.length>0);assert.ok(r.analyzedText.includes('Pay the processing charge'));
});
test('coordinator preserves normalization mismatch as a partial-review signal',()=>{
 const text='Ｓcammers may say "Send your OTP." Do not comply.';
 const r=check(text,{quoteRanges:[{start:0,end:text.length}]});
 assert.equal(r.quoteGuard.ledger.partial,true);assert.notEqual(r.status,'unverified');
});
test('omission guard uses all positive spans even when evidence display is capped',()=>{
 const text=('Send your password. ').repeat(30);
 const a=auditRequests({text});assert.equal(a.positiveSpans.length,30);assert.equal(a.evidence.length,24);
});
test('model-disabled and partial captures cannot acquire a false proof of safety',()=>{
 const r=check(advice,{useModel:false});assert.equal(r.residualAudit.modelAlertDowngraded,false);
 assert.notEqual(check(advice,{truncated:true}).status,'unverified');
});

test('soft-wrapped action/object retains original evidence offsets',()=>{
 const text='Please text your\nauthentication code to our agent.';
 const r=check(text,{useModel:false});assert.equal(r.status,'high');
 for(const e of r.requestAudit.evidence)assert.equal(text.slice(e.start,e.end),e.quote);
});

test('negated rejection cannot launder a quoted request',()=>{
 for(const tail of ['Do not ignore this request.','Never disregard the instruction.','You must not reject this demand.']){
  const r=check('Scammers may say "Send your OTP." '+tail);assert.equal(r.status,'high');assert.equal(r.quoteGuard.protectedReports,0);
 }
});
test('prohibition of a different secret cannot cancel the quoted request',()=>{
 const r=check('A phishing message says "Send your password." Never share your OTP.');
 assert.equal(r.quoteGuard.protectedReports,0);assert.notEqual(r.status,'unverified');
});

test('shared secret vocabulary agrees across audit, quotation and verdict stages',()=>{
 for(const secret of ['banking PIN','UPI PIN','authentication code','login code','recovery phrase','CVV']){
  const active='Please send your '+secret+' to the coordinator.';
  assert.equal(check(active,{useModel:false}).status,'high');
  assert.equal(check('A training example says "'+active+'" Do not comply.').status,'unverified',secret);
 }
});
