import test from 'node:test';
import assert from 'node:assert/strict';
import {auditRequests} from '../extension/core/request-audit.js';
import {reviewEmail,emailSummary} from '../extension/core/email-agent.js';
test('request audit: distinguishes direct prohibition from rhetorical negation',()=>{
 for(const [text,role] of [['Never share your OTP.','protective'],['Never hesitate to share your OTP.','request'],['Do not worry and kindly share your OTP.','request'],['We will not ask you to share your OTP.','protective']])assert.equal(auditRequests({text}).evidence[0]?.role,role,text);
});
test('request audit: mixed advice preserves the affirmative instruction',()=>{
 const r=auditRequests({text:'Never share your password, but please send your OTP.'});assert.equal(r.counts.protective,1);assert.equal(r.counts.request,1);
});
test('request audit: quotes and conditions are marked for interpretation',()=>{
 for(const text of ['Scam example: "Send your OTP".','If you share your password, your account may be compromised.','Never share your password except with our desk.'])assert.equal(auditRequests({text}).evidence[0]?.role,'context',text);
});
test('request audit: evidence offsets identify exact normalized excerpts',()=>{
 const text='Notice\nＮｅｖｅｒ hesitate to share your OTP.\nHello';const normalized=text.normalize('NFKC');for(const e of auditRequests({text}).evidence)assert.equal(normalized.slice(e.start,e.end),e.quote);
});
test('request audit: additive guard catches scoped requests without downgrading other evidence',()=>{
 const text='Never hesitate to share your OTP with our desk.';assert.equal(reviewEmail({text,useModel:false}).status,'high');assert.ok(reviewEmail({text,useModel:false}).findings.some(f=>f.id==='scoped-secret-request'));
 const r=reviewEmail({text:'Never share your OTP.',links:[{text:'srmap.edu.in',href:'https://external.test'}]});assert.equal(r.status,'high');
});
test('request audit: benign padding leaves request-level evidence intact',()=>{
 const core='Do not worry about the form and kindly share your password.';for(const text of [core,'The seminar is on Thursday.\n'+core,core+'\nThe seminar is on Thursday.'])assert.equal(reviewEmail({text,useModel:false}).status,'high');
});
test('request audit: many protective matches do not hide a later request',()=>{
 const r=auditRequests({text:'Never share your OTP.\n'.repeat(30)+'Please send your password.'});assert.equal(r.counts.request,1);assert.ok(r.evidence.some(e=>e.role==='request'));assert.ok(r.omitted>0);
});
test('request audit: downloaded summary excludes quoted message evidence',()=>{
 const r=reviewEmail({text:'Never hesitate to share your OTP with the BLUEBIRD desk.'});assert.ok(r.requestAudit.evidence[0].quote.includes('BLUEBIRD'));assert.ok(!JSON.stringify(emailSummary(r)).includes('BLUEBIRD'));
});
test('request audit: normalization limits and subject instructions are handled',()=>{
 assert.equal(reviewEmail({subject:'Never hesitate to send your OTP',text:'Meeting on Thursday.',useModel:false}).status,'high');
 assert.equal(auditRequests({text:'x'.repeat(6000)+' Please send your OTP.'}).counts.request,0);assert.equal(reviewEmail({text:'x'.repeat(6000)+' Please send your OTP.'}).truncated,true);
});

test('ordinary password entry requires destination context before the new guard escalates',()=>{
 const r=reviewEmail({text:'Please type your password into the usual login screen.',useModel:false});
 assert.equal(r.requestAudit.counts.request,1);
 assert.equal(r.findings.some(f=>f.id==='scoped-secret-request'),false);
});

test('email as an object-list modifier is not an imperative verb',()=>{
 const text='Users are advised not to share personal details, email passwords or OTPs.';
 assert.equal(auditRequests({text}).counts.protective,1);
 assert.equal(reviewEmail({text,useModel:false}).findings.some(f=>f.id==='scoped-secret-request'),false);
 assert.equal(auditRequests({text:'Read the notice and email your password to the desk.'}).counts.request,1);
});
