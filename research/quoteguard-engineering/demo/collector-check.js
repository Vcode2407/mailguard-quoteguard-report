import { collectOpenEmail } from '../extension/email-collector.js';
const fixture=document.querySelector('#fixture');
const report=document.querySelector('#report');
const message=(text,extra='')=>'<div class="adn"><span class="gD" email="sender@example.test" name="Test sender">Test sender</span><div class="a3s">'+text+extra+'</div></div>';
const set=(html)=>{fixture.innerHTML='<div role="main"><h2 class="hP">Test subject</h2>'+html+'</div>';};
const assert=(value,reason)=>{if(!value)throw new Error(reason);};
document.querySelector('#run').onclick=()=>{
  const results=[];
  const check=(name,fn)=>{try{fn();results.push({name,passed:true});}catch(e){results.push({name,passed:false,error:e.message});}};
  // The production adapter allows only its named fixture route. Temporarily use that local route.
  const original=location.pathname; history.replaceState(null,'','/demo/mail.html?collector-check=1');
  check('Reads the expanded body, subject and sender',()=>{set(message('VISIBLE BODY'));const r=collectOpenEmail();assert(r.text==='VISIBLE BODY'&&r.subject==='Test subject'&&r.sender==='sender@example.test','Expected message fields missing');});
  check('Skips hidden messages and editable drafts',()=>{set(message('VISIBLE BODY')+'<div hidden>'+message('HIDDEN-CANARY')+'</div><div contenteditable="true">'+message('DRAFT-CANARY')+'</div>');const r=collectOpenEmail();assert(r.text==='VISIBLE BODY'&&r.messageCount===1,'Hidden/draft content collected');});
  check('Retains quoted text and links; excludes form values',()=>{set(message('VISIBLE BODY','<blockquote>QUOTE-CANARY<a href="https://quoted.test">Quoted link</a></blockquote><textarea>VALUE-CANARY</textarea><input value="SECRET-CANARY"><div class="gmail_quote">OLD-CANARY</div>'));const r=collectOpenEmail();assert(r.text.includes('QUOTE-CANARY')&&r.text.includes('OLD-CANARY')&&!r.text.includes('VALUE-CANARY')&&!r.text.includes('SECRET-CANARY')&&r.links.length===1&&r.quoteRanges.length===2&&!r.quotedTextExcluded,'Quote retention or input privacy failed');});
  check('Selects last expanded message and reports its scope',()=>{set(message('FIRST')+message('LAST'));const r=collectOpenEmail();assert(r.text==='LAST'&&r.messageCount===2&&r.scope.includes('Last expanded'),'Ambiguous selection');});
  check('Fails closed for an inbox without an expanded message',()=>{set('<p>Inbox preview</p>');assert(Boolean(collectOpenEmail().error),'Inbox accepted as message');});
  check('Fails closed for unreadable image-only message',()=>{set(message('<img alt="Image content">'));assert(Boolean(collectOpenEmail().error),'Image treated as readable body');});
  check('Bounds text and reports truncation',()=>{set(message('a'.repeat(6100)));const r=collectOpenEmail();assert(r.text.length===6000&&r.truncated,'Text boundary failed');});
  check('Reads actual anchor destinations and bounds links',()=>{set(message('BODY',Array.from({length:13},(_,i)=>'<a href="https://destination.test/'+i+'">https://shown.test/'+i+'</a>').join('')));const r=collectOpenEmail();assert(r.links.length===12&&r.links[0].href==='https://destination.test/0'&&r.truncated,'Link boundary failed');});
  history.replaceState(null,'',original);
  fixture.replaceChildren();
  report.textContent=results.map(r=>(r.passed?'PASS':'FAIL')+' · '+r.name+(r.error?' · '+r.error:'')).join('\n')+'\n\n'+results.filter(r=>r.passed).length+'/'+results.length+' passed';
};
