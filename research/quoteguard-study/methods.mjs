import {reviewEmail} from '../../extension/core/email-agent.js';
import {predictReview} from '../../extension/core/text-model.js';
import {inspectQuotes} from '../../extension/core/quote-guard.js';
export const methodNames=['full-visible','strip-quotes','reply-parser','model-only','quoteguard-v1','quoteguard-v2','no-role-ablation'];
export function quoteSpans(input){
 const text=input.text;const spans=[...(input.quoteRanges||[])];
 for(const m of text.matchAll(/"[^"\n]+"|“[^”]+”|(?<!\w)'[^'\n]+'(?!\w)/g))spans.push({start:m.index,end:m.index+m[0].length,kind:'text quotation'});
 for(const m of text.matchAll(/^[ \t]*>.*(?:\n[ \t]*>.*)*/gm))spans.push({start:m.index,end:m.index+m[0].length,kind:'reply marker'});
 return spans.filter(r=>Number.isInteger(r.start)&&r.start>=0&&r.end>r.start&&r.end<=text.length).sort((a,b)=>a.start-b.start||a.end-b.end).filter((r,i,a)=>!a.slice(0,i).some(p=>p.start===r.start&&p.end===r.end));
}
function mask(text,ranges){for(const r of [...ranges].sort((a,b)=>b.start-a.start))text=text.slice(0,r.start)+text.slice(r.start,r.end).replace(/[^\r\n]/g,' ')+text.slice(r.end);return text;}
const secret=/\b(?:passwords?|passcodes?|otps?|one[ -]time (?:codes?|passwords?)|verification codes?|recovery (?:codes?|phrases?)|seed phrases?|authentication codes?|login codes?|upi pins?|cvv)\b/i;
const action=/\b(?:send|share|forward|disclose|reveal|provide|submit|email|enter|type|give|copy|text|transmit|paste)\b/i;
export function roleAudit(input){
 const text=input.text,spans=quoteSpans(input),events=[],masks=[];
 const v1=inspectQuotes(input);
 for(const span of spans){
  const quote=text.slice(span.start,span.end);if(!secret.test(quote)||!action.test(quote))continue;
  if(events.some(e=>span.start<=e.start&&span.end>=e.end))continue;
  const prior=text.slice(0,span.start).trimEnd(),start=Math.max(prior.lastIndexOf('.'),prior.lastIndexOf('!'),prior.lastIndexOf('?'))+1;
  const before=text.slice(start,span.start).trim().slice(-350),after=text.slice(span.end,span.end+300);
  const sentence=after.match(/^\s*[.!?]?\s*([^.!?\n]+[.!?]?)/)?.[1]||'';
  const protectiveContext=/\b(?:scam|fraud|phish|attack|deceptive|malicious|fake|awareness|training|warning|credential theft)\w*\b/i.test(before);
  const rejection=/\b(?:do not|don't|never|must not|should not|not to|ignore|disregard|reject|avoid)\b/i.test(sentence)||/^(?:this|that) is (?:a scam|phishing|fraudulent)[.!]?$/i.test(sentence.trim());
  const endorses=/\b(?:follow|obey|complete|carry out)\b.{0,35}\b(?:instruction|request|step)|\b(?:you must|please do this)\b/i.test(before);
  const exception=/\b(?:except|unless|however|but|instead|actually|ignore (?:this|the) warning)\b/i.test(quote+' '+sentence);
  const priorRole=v1.evidence.find(e=>e.start===span.start&&e.end===span.end)?.role;
  let role='active-request',reason='Visible actionable secret request; quote formatting is not a reason for exclusion.';
  if(!exception&&!endorses&&((protectiveContext&&rejection)||priorRole==='protective-report')){role='protective-report';reason='Reported harmful example followed by a local rejection; only this bounded context is omitted.';masks.push({start,end:span.end+(after.indexOf(sentence)>=0?after.indexOf(sentence)+sentence.length:0)});}
  else if(priorRole==='protective'){role='protective';reason='Direct protective instruction recognised by the existing scope rules.';}
  else if(!endorses&&/\b(?:previous|earlier|forwarded|message said|message says|context)\b/i.test(before)){role='uncertain';reason='Quoted historical request with no clear endorsement or rejection.';masks.push(span);}
  events.push({...span,role,reason});
 }
 return {events,maskedText:mask(text,masks),quoteRanges:spans};
}
function outcome(r){return {status:r.status,findings:r.findings.map(f=>f.id)};}
export function runMethod(name,input){
 const links=input.links||[...(input.text.matchAll(/https?:\/\/[^\s<>"']+/g))].map(m=>({href:m[0].replace(/[),.;!?]+$/,''),text:''}));
 const shared={text:input.text,links,useModel:true,senderPolicy:{enabled:false},useQuoteGuard:false};
 if(name==='model-only'){const p=predictReview(input.text);return {status:p.review?'review':'unverified',score:p.score,findings:p.review?['model-review']:[]};}
 if(name==='full-visible')return outcome(reviewEmail(shared));
 if(name==='strip-quotes')return outcome(reviewEmail({...shared,text:mask(input.text,quoteSpans(input))}));
 if(name==='reply-parser')return outcome(reviewEmail({...shared,text:input.replyParserText??input.text}));
 if(name==='quoteguard-v1')return outcome(reviewEmail({...shared,quoteRanges:input.quoteRanges||[],useQuoteGuard:true}));
 const audit=roleAudit(input),r=reviewEmail({...shared,text:name==='no-role-ablation'?input.text:audit.maskedText});
 const active=audit.events.some(e=>name==='no-role-ablation'||e.role==='active-request'),uncertain=audit.events.some(e=>e.role==='uncertain');
 if(active)r.findings.push({id:'audited-quoted-request',severity:'high'});
 if(uncertain&&!active)r.findings.push({id:'audited-context-uncertain',severity:'review'});
 r.status=r.findings.some(f=>f.severity==='high')?'high':r.findings.some(f=>f.severity==='review')?'review':'unverified';
 return {...outcome(r),roles:audit.events.map(({start,end,role})=>({start,end,role})),removedCharacters:input.text.replace(/\s/g,'').length-audit.maskedText.replace(/\s/g,'').length};
}
