import {auditRequests} from './request-audit.js';

// Quotation markup is evidence about layout, never authority to suppress a warning.
// Only a bounded, explicit reported-example + protective frame can be discounted.
const secret = /\b(?:passwords?|passcodes?|otps?|one[ -]time (?:codes?|passwords?)|verification codes?|recovery (?:codes?|phrases?)|seed phrases?|upi pins?|cvv)\b/i;
const action = /\b(?:send|share|forward|disclose|reveal|provide|submit|email|enter|type|give)\b/i;
const hazard = /\b(?:except|unless|however|but|instead|actually|ignore (?:the |this )?warning|do it anyway)\b/i;
const reported = /^(?:(?:scammers?|fraudsters?|attackers?) (?:may |often |sometimes )?(?:say|ask|write|send)(?: you)?(?: (?:messages?|emails?) (?:saying|like))?|(?:the |a |this )?(?:scam|phishing|fraudulent|fake) (?:email|message) (?:may say|says|said|reads|read|asks|asked)|(?:an? )?example of (?:an? )?(?:phishing|scam|fraudulent) (?:request|message|email))\s*:?\s*$/i;
const rejectPrefix = /^(?:do not|never) (?:follow|obey|respond to) (?:this|the following|requests such as this) (?:instruction|request|message)\s*:\s*$/i;
const protectiveAfter = /^(?:\s*[.!?]?\s*)(?:(?:do not|never) (?:comply|respond|reply|follow (?:this|these) instructions|send (?:your |any )?(?:password|otp|verification code)|share (?:your |any )?(?:password|otp|verification code))|(?:this|that) is (?:a scam|phishing|fraudulent))(?:[.!?]|$)/i;
const endorsed = /\b(?:follow|obey|complete|carry out) (?:the |these |this )?(?:instructions?|steps?|request)(?: below)?\s*:?\s*$|\b(?:you must|please do this)\s*:?\s*$/i;
const normalized = value => String(value ?? '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').slice(0,6000);

export function inspectQuotes(input={}) {
  const text=normalized(input.text);
  const candidates=[];
  // Textual quotes also work for pasted messages. Apostrophes inside words are not delimiters.
  for(const match of text.matchAll(/"([^"\n]*(?:\n[^"\n]*)*)"|“([^”]+)”|‘([^’]+)’|(?<![\w])'([^\s'][^'\n]*[^\s']|[^\s'])'(?![\w])/g)) {
    candidates.push({start:match.index,end:match.index+match[0].length,kind:'text quotation'});
  }
  // DOM ranges are coordinates, not a trusted claim that content is benign.
  for(const r of (Array.isArray(input.quoteRanges)?input.quoteRanges:[]).slice(0,128)) {
    if(Number.isInteger(r.start)&&Number.isInteger(r.end)&&r.start>=0&&r.end>r.start&&r.end<=text.length)
      candidates.push({start:r.start,end:r.end,kind:'HTML quotation'});
  }
  // Resolve inner quotations first so a forwarded warning does not lose its local context.
  candidates.sort((a,b)=>(a.end-a.start)-(b.end-b.start)||a.start-b.start);
  const ranges=[];
  for(const c of candidates)if(!ranges.some(r=>c.start===r.start&&c.end===r.end))ranges.push(c);
  const evidence=[], masks=[];
  for(const r of ranges) {
    const quote=text.slice(r.start,r.end);
    let contextual=quote;
    for(const mask of masks){const start=Math.max(0,mask.start-r.start),end=Math.min(contextual.length,mask.end-r.start);if(start<end)contextual=contextual.slice(0,start)+contextual.slice(start,end).replace(/[^\n\r]/g,' ')+contextual.slice(end);}
    const content=contextual.replace(/^["“‘']|["”’']$/g,'').trim();
    if(!secret.test(content)||!action.test(content))continue;
    // Start at the preceding sentence boundary; line breaks can be HTML block boundaries.
    const before=text.slice(0,r.start).trimEnd();
    const start=Math.max(before.lastIndexOf('.'),before.lastIndexOf('!'),before.lastIndexOf('?'),before.lastIndexOf(';'),before.lastIndexOf('\n'))+1;
    const prefix=text.slice(start,r.start).trim();
    const suffix=text.slice(r.end);
    const protection=suffix.match(protectiveAfter);
    const explicitReport=reported.test(prefix);
    const neutralReport=/^(?:the|this|a) (?:message|email) (?:said|says|reads)\s*:?\s*$/i.test(prefix);
    const localRejection=rejectPrefix.test(prefix);
    const nextSentence=suffix.replace(/^\s*[.!?]?\s*/,'').split(/[.!?\n]/)[0];
    const riskyException=hazard.test(content)||hazard.test(prefix)||hazard.test(nextSentence);
    const recognized=auditRequests({text:content}).evidence;
    const giveSecret=/\bgive\s+(?:(?:me|us)\s+)?(?:your\s+|the\s+)?(?:password|otp|verification code|recovery phrase)\b/i.test(content);
    // An action elsewhere in a long quote is not necessarily a request for the secret.
    if(!recognized.length&&!giveSecret)continue;
    const positive=recognized.some(e=>e.role==='request')||/^\s*(?:please |kindly )?(?:give|provide|send|share|forward|disclose|reveal|email|submit|enter|type)\b/i.test(content);
    const protective=recognized.length>0&&recognized.every(e=>e.role==='protective');
    let role,reason;
    if(!riskyException&&((explicitReport&&protection)||localRejection)) {
      role='protective-report';
      reason='This bounded quotation is explicitly presented as an example to reject. Other instructions, links and sender checks still apply.';
      masks.push({start,end:r.end+(protection?.[0].length||0)});
    } else if(protective&&!riskyException) {
      role='protective'; reason='The quoted instruction directly says not to disclose an account secret.';
      // Unwrap textual delimiters so the existing exact advice filter can read it.
      if(r.kind==='text quotation'){masks.push({start:r.start,end:r.start+1},{start:r.end-1,end:r.end});}
    } else if(positive&&((!explicitReport&&!neutralReport)||endorsed.test(prefix)||riskyException)) {
      role='active-request'; reason='The quotation contains an actionable account-secret request without a supported protective frame. Formatting does not cancel the request.';
    } else {
      role='uncertain';
      // Defer only this bounded quotation; the mandatory review finding prevents a clean verdict.
      masks.push({start:r.start,end:r.end});
      reason='A sensitive request is quoted, but its intent is not clear enough to dismiss. Check the surrounding conversation independently.';
    }
    evidence.push({...r,quote,role,reason});
  }
  let analyzedText=text;
  for(const mask of masks.sort((a,b)=>b.start-a.start)) analyzedText=analyzedText.slice(0,mask.start)+analyzedText.slice(mask.start,mask.end).replace(/[^\n\r]/g,' ')+analyzedText.slice(mask.end);
  return {version:'1.0',analyzedText,evidence,quotedRanges:ranges.length,
    protectedReports:evidence.filter(e=>e.role==='protective-report').length,
    activeRequests:evidence.filter(e=>e.role==='active-request').length,
    uncertain:evidence.filter(e=>e.role==='uncertain').length,
    coordinateSystem:'UTF-16 offsets in normalized, bounded body text',
    limitation:'Limited English rules, not a trained intent model. Visible quotes are retained. Hidden or collapsed content, attachments and unrecognized wording can be missed.'};
}
