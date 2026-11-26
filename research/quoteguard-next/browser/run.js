import {results,test,assert} from './harness.js';
import {collectOpenEmail} from '../extension/email-collector.js';
import {reviewEmail} from '../extension/core/email-agent.js';
document.getElementById('run').addEventListener('click',async()=>{
 document.getElementById('run').disabled=true;
 await import('./conformance.browser.js');
 const cases=[
  {name:'awareness',before:'Scammers may say',quote:'Send your OTP.',after:'Do not comply.',status:'unverified'},
  {name:'active quoted request',before:'Please follow this instruction:',quote:'Send your password.',after:'',status:'high'},
  {name:'unresolved historical quote',before:'A previous message said',quote:'Send your password.',after:'What does this mean?',status:'review'},
  {name:'mixed awareness and active request',before:'Scammers may say',quote:'Send your OTP.',after:'Do not comply. Separately, send your password to our agent.',status:'high'}
 ];
 for(const c of cases){
  test('DOM collector: '+c.name,()=>{
   const body=document.getElementById('body');body.replaceChildren();
   for(const [tag,txt] of [['p',c.before],['blockquote',c.quote],['p',c.after]]){const n=document.createElement(tag);n.textContent=txt;body.append(n);}
   const capture=collectOpenEmail();assert.ok(!capture.error);assert.ok(capture.text.includes(c.quote));assert.equal(capture.quoteRanges.length,1);
   const r=reviewEmail({...capture,subject:'',senderPolicy:{enabled:false}});assert.equal(r.status,c.status);
  });
 }
 document.getElementById('report').textContent=JSON.stringify({scope:'Candidate core + production collector in Chrome; authored tests; no installed toolbar claim',passed:results.filter(r=>r.passed).length,total:results.length,results},null,2);
});