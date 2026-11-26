import {mountConversation} from './conversation-view.js';
import {createReviewMotion, paintReview, installClickFeedback} from './review-motion.js';
import { renderQuoteGuard } from './quote-guard-view.js';
import {verifyPassport} from './core/request-passport.js';
import {passportTrust} from './core/passport-trust.js';
import {collectRequestForm} from './passport-collector.js';
import {renderPassport} from './passport-view.js';
import { renderRequestAudit } from './request-audit-view.js';
import { analyze } from './core/analyzer.js';
import { parseApprovedSenders, parseApprovedDomains } from './core/sender-policy.js';
import { emailSummary } from './core/email-agent.js';
import { reviewWithStress as reviewEmail } from './core/stress-test.js';
import { collectOpenEmail } from './email-collector.js';
import { collectPageEvidence } from './collector.js';

const el = id => document.getElementById(id);
const motion = createReviewMotion(el('progress'));
installClickFeedback();
const conversation = mountConversation(document);
window.addEventListener('pagehide',()=>conversation.dispose());
const icons = () => globalThis.lucide?.createIcons();
let savedSenderPolicy = {enabled:true, approvedSenders:[], approvedDomains:['srmap.edu.in']};
try {
  const stored = JSON.parse(localStorage.getItem('mailguard.senderPolicy') || 'null');
  if (stored && !Array.isArray(stored.approvedSenders)) throw new Error('Invalid saved sender settings');
  if (stored) savedSenderPolicy = {enabled:stored.enabled !== false, approvedSenders:parseApprovedSenders(stored.approvedSenders.join('\n')), approvedDomains:parseApprovedDomains((stored.approvedDomains||[]).join('\n'))};
} catch { savedSenderPolicy = {enabled:true,approvedSenders:[],approvedDomains:[]}; }
el('strict-sender').checked = savedSenderPolicy.enabled;
el('approved-senders').value = savedSenderPolicy.approvedSenders.join('\n');
el('approved-domains').value = savedSenderPolicy.approvedDomains.join('\n');
function senderPolicyInput() {
  return {enabled:el('strict-sender').checked, approvedSenders:parseApprovedSenders(el('approved-senders').value), approvedDomains:parseApprovedDomains(el('approved-domains').value)};
}
let currentResult = null;
let revision = 0;
let busy = false;
window.addEventListener('DOMContentLoaded', icons);
function error(text = '') { el('error').textContent = text; el('error').hidden = !text; }
function invalidate() { conversation.reset(null); revision++; currentResult=null; el('results').hidden=true; motion.reset(); error(); }
function setBusy(value, message='') {
  busy=value; conversation.setChecking(value);
  for(const id of ['review','email-check','page-check','email-tab','paste-tab','use-model','strict-sender','approved-senders','approved-domains','save-senders','message','subject','sender','sender-name','address','passport-check']) el(id).disabled=value;
  document.body.classList.toggle('reviewing', value);
  el('results').setAttribute('aria-busy', String(value));
  if(value) motion.start(message);
  else if(currentResult) motion.finish();
  else motion.stop();
}
function paragraph(parent,text) { const p=document.createElement('p'); p.textContent=text; parent.append(p); }
function render(result) {
  currentResult=result; conversation.reset(result);
  el('results').dataset.status=result.status;
  el('result-title').textContent=result.title;
  el('result-summary').textContent=result.summary;
  el('status-symbol').textContent=result.status==='unverified'?'i':result.status==='high'?'!':'?';
  el('reviewed-subject').textContent=result.subject || 'Subject unavailable';
  el('reviewed-sender').textContent=result.sender ? 'From: '+result.sender+' · not authenticated' : 'Sender address unavailable';
  el('email-context').hidden=!result.subject&&!result.sender;
  const findings=el('findings'); findings.replaceChildren();
  el('findings-heading').textContent=result.findings.length?'What the assistant found':'No strong indicators found';
  for(const finding of result.findings) {
    const item=document.createElement('li'); const h=document.createElement('h4'); h.textContent=finding.title;
    const badge=document.createElement('span'); badge.className='severity'; badge.textContent={high:'Priority',review:'Check',info:'Context'}[finding.severity];
    h.append(badge); item.append(h); paragraph(item,finding.detail); findings.append(item);
  }
  let auditPanel=el('request-audit-panel');
  if(!auditPanel){auditPanel=document.createElement('div');auditPanel.id='request-audit-panel';el('findings').after(auditPanel);}
  auditPanel.replaceChildren();renderQuoteGuard(auditPanel,result.quoteGuard);renderRequestAudit(auditPanel,result.requestAudit);
  const steps=el('next-steps'); steps.replaceChildren();
  for(const text of result.nextSteps) { const item=document.createElement('li'); item.textContent=text; steps.append(item); }
  const stages=el('agent-steps'); stages.replaceChildren();
  for(const stage of result.stages) { const item=document.createElement('li'); const name=document.createElement('strong'); name.textContent=stage.name+': '; item.append(name,document.createTextNode(stage.detail)); stages.append(item); }
  const evidence=el('evidence'); evidence.replaceChildren();
  paragraph(evidence,'Scope: '+result.scope+'.');
  if(result.destinationHosts.length) paragraph(evidence,'Link destinations: '+result.destinationHosts.join(', ')+'.');
  if(result.messageCount>1) paragraph(evidence,'Only the last expanded message was checked. Collapse the others to choose a specific message.');
  paragraph(evidence,result.limitation);
  if(result.senderCheck) paragraph(evidence,'Sender policy: '+result.senderCheck.status+'. Exact spelling is not authentication.');
  if(result.modelUsed) paragraph(evidence,'AI model: '+result.modelVersion+'. Public email benchmark model; mixed spam/phishing labels and historical data. This signal is not a fraud probability.');
  el('stress-section').hidden=!result.stressTest;
  const stress=el('stress-results');stress.replaceChildren();
  for(const row of result.stressTest||[]) {
    const item=document.createElement('li');
    paragraph(item,row.label+': '+row.result+(row.statusChanged?' — verdict changes':''));
    if(row.removedFindings.length)paragraph(item,'Signals removed: '+row.removedFindings.join(', '));
    stress.append(item);
  }
  el('results').hidden=false; icons();
}
function mode(name) {
  invalidate();
  for(const item of ['email','paste']) {
    el(item+'-mode').hidden=item!==name;
    el(item+'-tab').classList.toggle('active',item===name);
    el(item+'-tab').setAttribute('aria-pressed',String(item===name));
  }
  if(name==='paste') el('message').focus();
}
el('email-tab').addEventListener('click',()=>mode('email'));
el('paste-tab').addEventListener('click',()=>mode('paste'));
for(const id of ['message','subject','sender','sender-name','address']) el(id).addEventListener('input',invalidate);
el('use-model').addEventListener('change',invalidate);
el('strict-sender').addEventListener('change',invalidate);
el('approved-senders').addEventListener('input',invalidate);
el('approved-domains').addEventListener('input',invalidate);
el('save-senders').addEventListener('click',()=>{
  if(busy)return;
  try {
    const policy=senderPolicyInput();
    localStorage.setItem('mailguard.senderPolicy',JSON.stringify(policy));
    invalidate();
    el('sender-settings-status').textContent=policy.enabled ? (policy.approvedSenders.length+' addresses and '+policy.approvedDomains.length+' exact domains saved locally.') : 'Strict sender policy is off.';
  } catch(e) {error(e.message);}
});
el('review').addEventListener('click',async()=>{
  if(busy)return; invalidate();
  const text=el('message').value; const url=el('address').value.trim();
  if(!text.trim()&&!url)return error('Paste an email or add a destination URL first.');
  if(el('sender').value.trim()&&!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(el('sender').value.trim())) return error('Enter the sender’s full email address, or leave it blank.');
  setBusy(true,'Preparing the pasted message');
  try { await paintReview(); motion.analyze(); await paintReview(); render(reviewEmail({text,url,subject:el('subject').value,sender:el('sender').value,senderName:el('sender-name').value,useModel:el('use-model').checked,senderPolicy:senderPolicyInput()})); } catch(e) {error(e.message);} finally {setBusy(false);}
});
async function capture(collector) {
  if(!globalThis.chrome?.scripting||!chrome.tabs)throw new Error('Open MailGuard using its Chrome toolbar icon to check an email. You can use Paste email in this preview.');
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!tab?.id||!/^https?:\/\//i.test(tab.url||''))throw new Error('Open Gmail or a normal webpage, then reopen MailGuard from the toolbar.');
  const captured=await chrome.scripting.executeScript({target:{tabId:tab.id},func:collector});
  const snapshot=captured[0]?.result;
  if(!snapshot)throw new Error('The page could not be read. Use Paste email instead.');
  if(snapshot.error)throw new Error(snapshot.error);
  return snapshot;
}
el('email-check').addEventListener('click',async()=>{
  if(busy)return; invalidate(); const token=revision; setBusy(true,'Reading the open message on this computer…');
  try { await paintReview(); const snapshot=await capture(collectOpenEmail); if(token!==revision)return; motion.analyze(); await paintReview(); if(token!==revision)return; render(reviewEmail({...snapshot,useModel:el('use-model').checked,senderPolicy:senderPolicyInput()})); }
  catch(exception) { error(exception.message?.includes('Cannot access')?'Chrome could not access this message. Reopen the toolbar on Gmail, or use Paste email.':exception.message||'Unable to read the email. Use Paste email.'); }
  finally { setBusy(false); }
});
el('page-check').addEventListener('click',async()=>{
  if(busy)return; invalidate(); const token=revision; setBusy(true,'Checking the current webpage locally…');
  try {
    await paintReview(); const snapshot=await capture(collectPageEvidence); if(token!==revision)return;
    if(new URL(snapshot.url).hostname==='mail.google.com')return error('Use Open email → Check open email for Gmail. A general page check does not analyze the message.');
    motion.analyze(); await paintReview(); if(token!==revision)return;
    const result=analyze({...snapshot,useModel:el('use-model').checked});
    render({version:'2.2.0',status:result.status,title:{high:'Suspicious page indicators',review:'Page needs review',unverified:'No warning found'}[result.status],summary:'This result covers the page address, visible field categories and selected text. It does not certify safety.',findings:result.findings,subject:'',sender:'',destinationHosts:result.destinations.map(d=>new URL(d.origin).hostname),nextSteps:['Verify the destination independently before entering sensitive information.'],scope:result.scope+(snapshot.iframeCount?'; embedded frames not inspected':''),source:'Webpage',modelUsed:Boolean(result.model),modelVersion:result.model?.modelVersion,stages:[{name:'Inspect page',detail:'Address, visible field categories and selected text; no field values'},{name:'Explain result',detail:result.title}],limitation:'Top-level page only. Selected links are inspected without opening them. Legitimate forms can request sensitive information.',truncated:Boolean(snapshot.truncated)});
  } catch(exception) { error(exception.message||'Unable to inspect this page. Paste the relevant text instead.'); }
  finally { setBusy(false); }
});
el('clear').addEventListener('click',()=>{
  invalidate(); for(const id of ['message','subject','sender','sender-name','address'])el(id).value='';
  el('findings').replaceChildren(); el('evidence').replaceChildren(); el('agent-steps').replaceChildren();
});
el('download').addEventListener('click',()=>{
  if(!currentResult)return;
  const blob=new Blob([JSON.stringify(emailSummary(currentResult),null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob); const link=document.createElement('a'); link.href=url; link.download='mailguard-review-summary.json'; link.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
});

// Explicitly initiated metadata-only check; no automatic link following or input capture.
el('passport-check').addEventListener('click',async()=>{
 el('passport-check').disabled=true;el('passport-output').textContent='Checking the current form metadata locally…';
 try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!tab?.id)throw Error('No active tab');
  const [{result:captured}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:collectRequestForm});
  const [active]=await chrome.tabs.query({active:true,currentWindow:true});
  if(active?.id!==tab.id||active.url!==tab.url)throw Error('The page changed during review');
  let previous=null;try{previous=JSON.parse(localStorage.getItem('mailguard.passportReceipt')||'null');}catch{}
  const result=await verifyPassport(captured?.envelope,captured?.evidence,passportTrust,{previous});
  renderPassport(el('passport-output'),result);
  if(result.receipt)localStorage.setItem('mailguard.passportReceipt',JSON.stringify(result.receipt));
 }catch{el('passport-output').textContent='The current form could not be verified. Open the local Request Passport demo or a supported page and retry. No approval is implied.';}
 finally{el('passport-check').disabled=false;}
});
