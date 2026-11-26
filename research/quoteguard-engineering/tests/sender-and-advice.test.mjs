import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewEmail} from '../extension/core/email-agent.js';
import {parseApprovedSenders, parseApprovedDomains, checkSenderPolicy} from '../extension/core/sender-policy.js';
import {scenarios} from '../demo/cases.js';
const domainPolicy={enabled:true,approvedDomains:['srmap.edu.in']};
const exactPolicy={enabled:true,approvedSenders:['office1@srmap.edu.in']};
const ordinary='The information session is on Monday at 10 AM.';

test('combined: original mailbox cases, including harmless advice, match expected verdicts',()=>{
  for(const c of scenarios) {
    const r=reviewEmail({text:c.body,subject:c.subject,sender:c.sender,senderName:c.name,links:c.link?[c.link]:[],senderPolicy:c.senderPolicy});
    assert.equal(r.status,c.expected,c.id+': '+JSON.stringify(r.findings));
  }
});
test('advice: full safety warnings no longer create a model-only false alert',()=>{
  for(const text of ['Never share your password or OTP.','Do not send your password.','Never share your OTP or password with anyone claiming to represent admissions.\nUse a trusted contact to check unexpected requests.']) {
    const r=reviewEmail({text});
    assert.equal(r.status,'unverified',text);assert.ok(r.safetyAdviceExcluded>0);
  }
});
test('advice: appended phishing requests remain high with AI enabled',()=>{
  for(const text of [
    'Never share your password, but send your OTP to our desk.',
    'Never share your password and send your OTP to our desk.',
    'Never share your password, send your OTP to our desk.',
    'Never share your password. Please send your verification code.',
    'Never share your password. Buy gift cards for the manager.',
    'Never share your password. Please enable macros to read the attachment.',
    'Do not share your password with anyone except us. Send your OTP.',
    'Never share your password. Visit https://srmap.edu.in@external.test'
  ]) assert.equal(reviewEmail({text}).status,'high',text);
});
test('advice: safety wording never overrides unsafe link evidence',()=>{
  const r=reviewEmail({text:'Never share your password.',links:[{text:'https://srmap.edu.in',href:'https://external.test'}]});
  assert.equal(r.status,'high');assert.ok(r.findings.some(f=>f.id==='link-mismatch'));
});
test('policy: exact approved domain permits its addresses without certifying safety',()=>{
  for(const sender of ['office@srmap.edu.in','office1@srmap.edu.in','office2@SRMAP.EDU.IN']){
    const r=reviewEmail({text:ordinary,sender,senderPolicy:domainPolicy});
    assert.equal(r.status,'unverified');assert.equal(r.senderCheck.matchType,'exact-domain');assert.match(r.limitation,/does not authenticate/);
  }
});
test('policy: changed domains, subdomains and lookalikes are high',()=>{
  for(const sender of ['office@srmap1.edu.in','office@srm4p.edu.in','office@srmap.edu.in.attacker.test','office@dept.srmap.edu.in','office@srm.edu.in','office@srmap.edu.inx']) {
    const r=reviewEmail({text:ordinary,sender,senderPolicy:domainPolicy});
    assert.equal(r.status,'high',sender);assert.equal(r.senderCheck.status,'not-approved');
  }
});
test('policy: full-address mode rejects one changed local digit and aliases',()=>{
  assert.equal(reviewEmail({text:ordinary,sender:'office1@srmap.edu.in',senderPolicy:exactPolicy}).status,'unverified');
  for(const sender of ['office2@srmap.edu.in','office1+notice@srmap.edu.in','Office1@srmap.edu.in']) assert.equal(reviewEmail({text:ordinary,sender,senderPolicy:exactPolicy}).status,'high',sender);
});
test('policy: invisible or Unicode normalization cannot turn a sender into an approved address',()=>{
  for(const sender of ['office1@srma\u200bp.edu.in','office1@ｓｒｍａｐ.edu.in','office1@srmap.edu.in>','SRM <office1@srmap.edu.in>','office1@srmap.edu.in,other@evil.test'])assert.equal(reviewEmail({text:ordinary,sender,senderPolicy:exactPolicy}).status,'high',sender);
});
test('policy: approved sender remains suspicious for credential theft',()=>{
  const r=reviewEmail({text:'Please send your password and OTP.',sender:'office@srmap.edu.in',senderPolicy:domainPolicy});
  assert.equal(r.status,'high');assert.ok(r.findings.some(f=>f.id==='secret-request'));assert.equal(r.senderCheck.status,'matched');
});
test('policy: missing sender, invalid configuration and missing list fail closed',()=>{
  assert.equal(reviewEmail({text:ordinary,senderPolicy:domainPolicy}).status,'high');
  for(const senderPolicy of [{enabled:true},{enabled:true,approvedDomains:['*.srmap.edu.in']},{enabled:true,approvedSenders:['not an address']}]) {
    const r=reviewEmail({text:ordinary,sender:'office@srmap.edu.in',senderPolicy});
    assert.equal(r.status,'review');assert.equal(r.senderCheck.status,'unconfigured');
  }
});
test('policy: unapproved reply destination cannot inherit sender approval',()=>{
  const r=reviewEmail({text:ordinary,sender:'office@srmap.edu.in',replyTo:'office@other.test',senderPolicy:domainPolicy});
  assert.equal(r.status,'high');assert.equal(r.senderCheck.status,'reply-not-approved');
});
test('policy: validation rejects wildcards and stores normalized domains only',()=>{
  assert.deepEqual(parseApprovedDomains('SRMAP.EDU.IN'),['srmap.edu.in']);
  assert.deepEqual(parseApprovedSenders('office1@SRMAP.EDU.IN'),['office1@srmap.edu.in']);
  for(const raw of ['*.srmap.edu.in','@srmap.edu.in','srmap.edu.in/'])assert.throws(()=>parseApprovedDomains(raw));
  assert.equal(checkSenderPolicy({sender:'office@srmap.edu.in'}).status,'disabled');
});

test('advice: a malicious subject and an appended verification request are still inspected',()=>{
  assert.equal(reviewEmail({subject:'Send your password',text:'Never share your password.'}).status,'high');
  assert.equal(reviewEmail({text:'Never share your password. Use a trusted contact to check unexpected requests and send your OTP.'}).status,'high');
});

// Synthetic examples; no private college email text is distributed with tests.
const longerAdvice = [
  'Students are advised not to share personal information, passwords, OTPs, or make any payments in response to such emails without proper verification.',
  'If you receive such messages, do not engage with them and report them to the security team immediately.',
  'All official internship and training opportunities will be communicated only through official university channels.'
].join('\n');

test('long advice: protective lists and reporting instructions cause no alert',()=>{
  const r=reviewEmail({subject:'Security awareness',text:longerAdvice});
  assert.equal(r.status,'unverified');assert.ok(r.safetyAdviceExcluded>0);
});
test('long advice: phishing appended to a warning is still detected',()=>{
  for(const tail of ['Please send your password.', 'Please send your OTPs.', 'Please forward your verification codes.', 'Buy gift cards for the manager.', 'Please enable macros to read the attachment.', 'Visit https://srmap.edu.in@attacker.test']) {
    const r=reviewEmail({text:longerAdvice+'\n'+tail,sender:'office@srmap.edu.in',senderPolicy:domainPolicy});
    assert.equal(r.status,'high',tail);
  }
});
test('long advice: unsafe exceptions and joined requests are not erased',()=>{
  for(const join of [' and ', ', ', ', but ', '; ']) {
    const text='Students are advised not to share passwords'+join+'send your OTP to our desk.';
    assert.equal(reviewEmail({text}).status,'high',text);
  }
  assert.equal(reviewEmail({text:longerAdvice,subject:'Send your password for verification'}).status,'high');
});
test('long advice: sender and link checks survive an awareness message',()=>{
  assert.equal(reviewEmail({text:longerAdvice,sender:'office@srmap1.edu.in',senderPolicy:domainPolicy}).status,'high');
  assert.equal(reviewEmail({text:longerAdvice,links:[{text:'srmap.edu.in',href:'https://attacker.test'}]}).status,'high');
});
test('long advice: unknown endings stay available for model review',()=>{
  const r=reviewEmail({text:'Students are advised not to share passwords except with our verification desk.'});
  assert.equal(r.safetyAdviceExcluded,0);assert.equal(r.modelUsed,true);
  const r2=reviewEmail({text:'Never share your password. All official internship opportunities will be communicated only through official university channels and send your OTP.'});
  assert.equal(r2.status,'high');
});

test('long advice: report immediately is protective, but unrelated urgency remains visible',()=>{
  assert.ok(!reviewEmail({text:longerAdvice}).findings.some(f=>f.id==='pressure'));
  const r=reviewEmail({text:longerAdvice+'\nSend your OTP immediately.'});
  assert.equal(r.status,'high');assert.ok(r.findings.some(f=>f.id==='pressure'));
});
