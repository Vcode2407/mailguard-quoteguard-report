import {auditRequests} from './request-audit.js';

// QuoteGuard v3: every omission has a local reason; independent requests survive.
// This is a bounded English context parser, not sender authentication.
const secret=/\b(?:passwords?|passcodes?|otps?|one[ -]time (?:codes?|passwords?)|verification codes?|recovery (?:codes?|phrases?)|seed phrases?|authentication codes?|login codes?|upi pins?|cvv)\b/i;
const verb=/\b(?:send|share|forward|disclose|reveal|provide|submit|email|enter|type|give|copy|text|transmit|paste)\b/i;
const hazard=/\b(?:except|unless|however|but|instead|actually|ignore (?:this|the) warning|do it anyway)\b/i;
const harmful=/\b(?:scam|fraud|phish|attack|malicious|fake|deceptive|awareness|training|warning|credential theft)\w*\b/i;
const reporting=/\b(?:say|says|said|ask|asks|asked|read|reads|write|wording|example|instruction|request|demand|contain|contains|reproduce|reproduces|illustrates|send|sent)\b/i;
const endorsement=/\b(?:follow|obey|complete|carry out)\b.{0,45}\b(?:instructions?|requests?|steps?)|\b(?:you must|please do this)\b/i;
const historical=/\b(?:previous|earlier|forwarded|message said|message says|context)\b/i;
const reject=/\b(?:do not|don't|never|must not|should not|not to)\s+(?:ever\s+)?(?:comply|respond|reply|follow|obey|act|perform|do|answer|provide|share|send|disclose|give)|\b(?:ignore|disregard|reject|avoid)\b.{0,55}\b(?:request|instruction|demand|respond|action|it)|\b(?:instruction|request|demand)\s+(?:must|should) not be followed|^(?:this|that) is (?:a scam|phishing|fraudulent)[.!]?$/i;
const normalize=v=>String(v??'').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').slice(0,6000);
const overlap=(a,b)=>a.start<b.end&&a.end>b.start;
const inside=(a,b)=>a.start>=b.start&&a.end<=b.end;
const blank=s=>s.replace(/[^\r\n]/g,' ');
const boundary=(t,i)=>i<=0||i>=t.length||!(/[\uD800-\uDBFF]/.test(t[i-1])&&/[\uDC00-\uDFFF]/.test(t[i]));
function valid(t,r){return Number.isInteger(r?.start)&&Number.isInteger(r?.end)&&r.start>=0&&r.end>r.start&&r.end<=t.length&&boundary(t,r.start)&&boundary(t,r.end);}
function requests(text){
 return auditRequests({text}).evidence.filter(e=>e.role==='request').map(e=>({start:e.actionStart??e.start,end:e.objectEnd??e.end}));
}
function partition(text,masks){
 const segments=[];let cursor=0;
 for(const m of masks){if(m.start>cursor)segments.push({start:cursor,end:m.start,action:'retain'});segments.push({...m,action:'omit'});cursor=m.end;}
 if(cursor<text.length)segments.push({start:cursor,end:text.length,action:'retain'});
 return segments;
}
export function inspectQuotes(input={}){
 const original=String(input.text??''),text=normalize(original),candidates=[];
 const supplied=Array.isArray(input.quoteRanges)?input.quoteRanges:[];
 const rangeMismatch=original!==text&&supplied.length>0;
 if(!rangeMismatch)for(const r of supplied.slice(0,128))if(valid(text,r))candidates.push({...r,kind:'HTML quotation'});
 for(const m of text.matchAll(/"[^"]+"|“[^”]+”|‘[^’]+’|(?<!\w)'[^'\n]+'(?!\w)/g))candidates.push({start:m.index,end:m.index+m[0].length,kind:'text quotation'});
 for(const m of text.matchAll(/^[ \t]*>.*(?:\r?\n[ \t]*>.*)*/gm))candidates.push({start:m.index,end:m.index+m[0].length,kind:'reply marker'});
 candidates.sort((a,b)=>(a.end-a.start)-(b.end-b.start)||a.start-b.start);
 const ranges=candidates.filter((r,i,a)=>valid(text,r)&&!a.slice(0,i).some(p=>p.start===r.start&&p.end===r.end));
 const evidence=[],masks=[],blocked=[];const positive=requests(text);
 function propose(region,quote,reason){
  if(!valid(text,region))return false;
  const conflicts=positive.filter(p=>overlap(p,region)&&!inside(p,quote));
  if(conflicts.length){blocked.push({region,quote,reason,requests:conflicts});return false;}
  if(masks.some(m=>overlap(m,region)))return false;
  masks.push({...region,reason,quote:{start:quote.start,end:quote.end}});return true;
 }
 for(const r of ranges){
  let content=text.slice(r.start,r.end);
  for(const m of masks)if(overlap(m,r)){const a=Math.max(m.start,r.start)-r.start,b=Math.min(m.end,r.end)-r.start;content=content.slice(0,a)+blank(content.slice(a,b))+content.slice(b);}
  if(!secret.test(content)||!verb.test(content))continue;
  const preceding=text.slice(0,r.start).trimEnd();
  // The boundary before a report frame excludes unrelated earlier requests.
  const start=Math.max(...['.','!','?',';','\n','\r'].map(c=>preceding.lastIndexOf(c)))+1;
  const prefix=text.slice(start,r.start).trim();
  const after=text.slice(r.end,r.end+300);
  const suffixMatch=after.match(/^\s*[.!?]?\s*([^.!?;\n\r]+[.!?;]?)/);
  const suffix=suffixMatch?.[1]?.trim()||'';
  const suffixEnd=r.end+(suffixMatch?.[0].length||0);
  const directiveBefore=endorsement.test(prefix)||endorsement.test(suffix);
  const report=prefix.length<=350&&harmful.test(prefix)&&reporting.test(prefix);
  const rejectBefore=/^(?:do not|never) (?:follow|obey|respond to) (?:this|the following) (?:instruction|request|message)\s*:\s*$/i.test(prefix);
  const positiveSuffix=requests(suffix).length>0;
  const exception=hazard.test(content+' '+prefix+' '+suffix);
  const unwrapped=content.replace(/^[>"“‘'\s]+|["”’'\s]+$/g,'');
  const audit=auditRequests({text:unwrapped}).evidence;
  const protective=audit.length>0&&audit.every(e=>e.role==='protective');
  let role='active-request',reason='A quoted account-secret request is still visible and has no supported protective frame.';
  if(!exception&&!directiveBefore&&!positiveSuffix&&((report&&reject.test(suffix))||rejectBefore)){
   const region={start,end:rejectBefore?r.end:suffixEnd};
   if(propose(region,r,'explicit-rejected-example')){
    role='protective-report';reason='A local harmful-example frame rejects this quotation; omitted spans are recorded and checked for unrelated requests.';
   }else{role='uncertain';reason='The proposed exclusion could remove another request or overlap an existing edit; text was retained.';}
  }else if(protective&&!exception){
   role='protective';reason='The quoted clause directly prohibits disclosing a secret.';
   propose({start:r.start,end:r.end},r,'direct-protective-clause');
  }else if(!exception&&!positiveSuffix&&!directiveBefore&&(historical.test(prefix)||report)){
   role='uncertain';reason='Reported sensitive wording lacks an unambiguous safe interpretation; inspect the surrounding message.';
   // Quarantine just this unresolved quotation from automatic accusation.
   // The original quote stays in evidence and the coordinator MUST require review.
   propose({start:r.start,end:r.end},r,'unresolved-quotation-mandatory-review');
  }
  evidence.push({...r,quote:text.slice(r.start,r.end),role,reason});
 }
 masks.sort((a,b)=>a.start-b.start);
 const segments=partition(text,masks);
 let analyzedText='';for(const s of segments)analyzedText+=s.action==='omit'?blank(text.slice(s.start,s.end)):text.slice(s.start,s.end);
 if(analyzedText.length!==text.length)throw Error('QuoteGuard partition did not preserve coordinates');
 const partial=Boolean(input.truncated||original.length>6000||rangeMismatch||supplied.length>128);
 return {version:'3.0-research',analyzedText,evidence,quotedRanges:ranges.length,
  protectedReports:evidence.filter(e=>e.role==='protective-report').length,
  activeRequests:evidence.filter(e=>e.role==='active-request').length,
  uncertain:evidence.filter(e=>e.role==='uncertain').length,
  ledger:{version:'2.0',sourceLength:text.length,segments,blockedOmissions:blocked,partial,status:partial||blocked.length?'review-required':'accounted',coordinateSystem:'UTF-16 offsets in normalized bounded body',limitation:'Accounting only; lexical request recognition is incomplete and does not establish intent or authenticity.'},
  coordinateSystem:'UTF-16 offsets in normalized bounded body',
  limitation:'Limited English context rules. No sender authentication, attachment scan or semantic safety guarantee.'};
}
