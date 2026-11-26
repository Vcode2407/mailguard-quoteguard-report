import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewEmail} from '../extension/core/email-agent.js';
import {assessModelSupport} from '../extension/core/model-support.js';
const check=(text,extra={})=>reviewEmail({text,senderPolicy:{enabled:false},...extra});
const notice=`This is the Postfix program at host mx.example.test.
####################################################################
# THIS IS A WARNING ONLY.  YOU DO NOT NEED TO RESEND YOUR MESSAGE. #
####################################################################
Your message could not be delivered for 3.0 hours.
It will be retried until it is 4.0 days old.
For further assistance, please send mail to <postmaster>
The Postfix program
<user@example.test>: connect to mx2.example.test[192.0.2.20]: Operation
 timed out`;

test('link inspection covers references past the former 12-link limit',()=>{
  const links=Array.from({length:40},(_,i)=>({href:`https://reference${i}.example.test/`}));
  const r=check('Reading list for this week.',{links,useModel:false});
  assert.equal(r.truncated,false);assert.equal(r.status,'unverified');assert.equal(r.destinationHosts.length,40);
  links[39]={href:'https://srmap.edu.in@evil.test/'};
  assert.equal(check('Reading list for this week.',{links,useModel:false}).status,'high');
});
test('larger link budget still discloses incomplete review and preserves different labels',()=>{
  const links=Array.from({length:129},(_,i)=>({href:`https://reference.example.test/${i}`}));
  assert.equal(check('Reading list.',{links,useModel:false}).truncated,true);
  const repeated=Array(200).fill({href:'https://reference.example.test/',text:'Reference'});
  assert.equal(check('Reading list.',{links:repeated,useModel:false}).truncated,false);
  repeated.push({href:'https://reference.example.test/',text:'https://different.test/'});
  assert.equal(check('Reading list.',{links:repeated,useModel:false}).status,'high');
});
test('literal placeholder credentials in a command are context, not a disguised hostname',()=>{
  const text="I'm debugging a download command.\nwget --mirror https://username:password@files.example.test/docs\nAny ideas?";
  const r=check(text);assert.equal(r.status,'unverified');
  assert.ok(r.findings.some(f=>f.id==='example-url-credentials'));
  for(const bad of [text.replace('username:password','srmap.edu.in'),text.replace('username:password','alice:real-secret'),text.replace('files.example.test','srmap1.edu.in')])assert.equal(check(bad).status,'high');
  assert.equal(check(text+'\nSend your OTP.').status,'high');
  assert.equal(check('Visit https://username:password@files.example.test/docs').status,'high');
});
test('short ordinary commentary can contextualise only a model-only signal',()=>{
  for(const text of ['The theatre performance was enjoyable and the actors were excellent. The audience enjoyed the scenery and the music.','The two regions have comparable populations and industrial histories. Their cultural traditions also have several similarities and differences.']){
    const r=check(text);assert.equal(r.modelSupportAudit.eligible,true);
    assert.equal(check(text,{sender:'notice@srmap1.edu.in',senderPolicy:{enabled:true,approvedDomains:['srmap.edu.in']}}).status,'high');
    assert.equal(check(text,{truncated:true}).status,'review');
    assert.equal(check(text,{links:[{href:'https://short.example.test'}]}).modelSupportAudit.eligible,false);
    assert.equal(check(text,{attachmentCount:1}).modelSupportAudit.eligible,false);
  }
});
test('model support never suppresses direct, quoted or appended phishing instructions',()=>{
  const benign=['The latest news covers theatre and football. The editor enjoyed both events.',notice];
  const attacks=['Send your password.','Please forward your OTP.','Pay using gift cards.','Enable macros to read the attachment.','The coordinator wrote: "Send your OTP." Please follow this instruction.'];
  for(const text of benign)for(const attack of attacks)for(const mixed of [attack+'\n'+text,text+'\n'+attack]){
    const r=check(mixed);assert.equal(r.status,'high',attack);assert.equal(r.modelSupportAudit.eligible,false,attack);
  }
});
test('indirect requests, offers, sensitive content and destinations keep model support gate closed',()=>{
  for(const text of ['The scholarship payment is ready for collection.','I need a favour from you.','Your mailbox will be suspended.','The account code belongs in your reply.','Congratulations you won a cash prize.','Your next step is to visit the portal.','The library is at library.example.test.','Send me the meeting agenda.','Call the coordinator today.'])assert.equal(assessModelSupport({text}).eligible,false,text);
});
test('delivery retry grammar allows variable hosts but rejects additions, links and misleading subjects',()=>{
  assert.equal(check(notice).status,'unverified');assert.equal(check(notice).modelSupportAudit.kind,'delivery-retry-notice');
  for(const extra of [{subject:'Verify your account now'},{links:[{href:'https://example.test/login'}]},{attachmentCount:1},{truncated:true}])assert.equal(check(notice,extra).modelSupportAudit.eligible,false);
  for(const tail of [' Click here to release the message.',' Exception: reply with your verification code.',' https://example.test/'])assert.equal(check(notice+tail).modelSupportAudit.eligible,false);
});

test('sparse text and HTML-only placeholders cannot qualify as ordinary commentary',()=>{
 for(const text of ['This is an HTML Message.','Opening Minds. County Public Schools.','Exit list instructions.']) assert.equal(assessModelSupport({text}).eligible,false);
});
