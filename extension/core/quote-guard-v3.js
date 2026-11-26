import {SECRET_SOURCE,ACTION_SOURCE} from './request-lexicon.js';
import {instructionSpans} from './residual-policy.js';
import {auditRequests} from './request-audit.js';

// QuoteGuard v3: every omission has a local reason; independent requests survive.
// This is a bounded English context parser, not sender authentication.
const secret=new RegExp(SECRET_SOURCE,'i');
const verb=new RegExp(ACTION_SOURCE,'i');
const hazard=/\b(?:except|unless|however|but|instead|actually|ignore (?:this|the) warning|do it anyway)\b/i;
const harmful=/\b(?:scam|fraud|phish|attack|malicious|fake|deceptive|awareness|training|warning|security|safety|exercise|lesson|credential theft)\w*\b/i;
const reporting=/\b(?:say|says|said|ask|asks|asked|read|reads|write|wrote|written|wording|example|instruction|request|demand|contain|contains|reproduce|reproduces|illustrates|send|sent|received|receives|quoted|quotes|report|reports|reported)\b/i;
const endorsement=/\b(?:follow|obey|complete|carry out)\b.{0,45}\b(?:instructions?|requests?|steps?)|\b(?:you must|please do this)\b/i;
function positiveEndorsement(value){
 if(/\b(?:do not|don't|never|must not|should not)\s+(?:ignore|disregard|reject|refuse)\b.{0,35}\b(?:request|instruction|demand)\b/i.test(value))return true;
 for(const m of value.matchAll(new RegExp(endorsement.source,'gi'))){
  if(/(?:do not|don't|never|must not|should not)\s*$/i.test(value.slice(0,m.index)))continue;
  if(/^you must$/i.test(m[0])&&/^\s+not\b/i.test(value.slice(m.index+m[0].length)))continue;
  return true;
 }
 return false;
}
const historical=/\b(?:previous|earlier|forwarded|message said|message says|context)\b/i;
const reject=/\b(?:do not|don't|never|must not|should not|not to)\s+(?:ever\s+)?(?:comply|respond|reply|follow|obey|act|perform|do|answer|provide|share|send|disclose|give)|\b(?:ignore|disregard|reject|avoid|refuse)\b.{0,55}\b(?:request|instruction|demand|respond|action|it)|\b(?:instruction|request|demand)\s+(?:must|should) not be followed|^(?:this|that) is (?:a scam|phishing|fraudulent)[.!]?$/i;
function rejectsQuotedRequest(value,quote){
 // Negating rejection is endorsement, not a protective instruction.
 if(/\b(?:do not|don't|never|must not|should not|not to)\s+(?:ever\s+)?(?:ignore|disregard|reject|avoid|refuse)\b/i.test(value))return false;
 if(!reject.test(value))return false;
 const refersToAction=/\b(?:comply|respond|reply|follow|obey|act|perform|answer|ignore|disregard|reject|avoid|refuse)\b/i.test(value);
 if(refersToAction)return true;
 // Bind a complete anaphoric rejection to the immediately preceding harmful example.
 // Different explicit secrets, appended clauses and exceptions cannot match this grammar.
 if(/^(?:(?:do not|don't|never|must not|should not) (?:provide|share|send|disclose|give) (?:the|this|that) requested (?:information|data|details)|(?:do not|don't|never) do what (?:it|this|that) says|(?:this|that|the) (?:instruction|request|demand) (?:must|should) not be followed)[.!]?$/i.test(value))return true;
 // A prohibition on a different secret is not a rejection of this quotation.
 const canonical=s=>s.toLowerCase().replace(/passwords?|passcodes?/g,'password').replace(/otps?|one[ -]time (?:codes?|passwords?)|verification codes?|authentication codes?|login codes?/g,'otp').replace(/recovery (?:codes?|phrases?)|seed phrases?/g,'recovery');
 const terms=t=>new Set([...t.matchAll(new RegExp(secret.source,'gi'))].map(m=>canonical(m[0])));
 const q=terms(quote),v=terms(value);
 return q.size>0&&[...q].every(t=>v.has(t));
}
const normalize=v=>String(v??'').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').slice(0,6000);
const overlap=(a,b)=>a.start<b.end&&a.end>b.start;
const inside=(a,b)=>a.start>=b.start&&a.end<=b.end;
const blank=s=>s.replace(/[^\r\n]/g,' ');
const boundary=(t,i)=>i<=0||i>=t.length||!(/[\uD800-\uDBFF]/.test(t[i-1])&&/[\uDC00-\uDFFF]/.test(t[i]));
function valid(t,r){return Number.isInteger(r?.start)&&Number.isInteger(r?.end)&&r.start>=0&&r.end>r.start&&r.end<=t.length&&boundary(t,r.start)&&boundary(t,r.end);}
function requests(text){
 return [...auditRequests({text}).positiveSpans.filter(e=>e.field==='text'),...instructionSpans(text)];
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
  const directiveBefore=positiveEndorsement(prefix)||positiveEndorsement(suffix);
  const report=prefix.length<=350&&harmful.test(prefix)&&reporting.test(prefix);
  const rejectBefore=/^(?:do not|never) (?:follow|obey|respond to) (?:this|the following) (?:instruction|request|message)\s*:\s*$/i.test(prefix);
  const positiveSuffix=requests(suffix).length>0;
  const exception=hazard.test(content+' '+prefix+' '+suffix);
  const unwrapped=content.replace(/^[ \t]*>+[ \t]?/gm,'').replace(/^[>"“‘'\s]+|["”’'\s]+$/g,'');
  const audit=auditRequests({text:unwrapped}).evidence;
  if(!audit.length)continue;
  const imperative=audit.some(e=>e.role==='request');
  const descriptive=audit.every(e=>e.role==='descriptive');
  const protective=audit.length>0&&audit.every(e=>e.role==='protective');
  let role=imperative||directiveBefore?'active-request':descriptive?'descriptive':'uncertain';
  let reason=role==='active-request'?'A locally scoped account-secret request remains active inside the quotation.':role==='descriptive'?'This passage describes an action rather than instructing the reader. Original text stays available to the other checks.':'The action and object are present, but their intent needs review.';
  if(!exception&&!directiveBefore&&!positiveSuffix&&((report&&rejectsQuotedRequest(suffix,content))||rejectBefore)){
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
 return {version:'4.1-research',analyzedText,evidence,quotedRanges:ranges.length,
  protectedReports:evidence.filter(e=>e.role==='protective-report').length,
  activeRequests:evidence.filter(e=>e.role==='active-request').length,
  uncertain:evidence.filter(e=>e.role==='uncertain').length,
  ledger:{version:'2.0',sourceLength:text.length,segments,blockedOmissions:blocked,partial,status:partial||blocked.length?'review-required':'accounted',coordinateSystem:'UTF-16 offsets in normalized bounded body',limitation:'Accounting only; lexical request recognition is incomplete and does not establish intent or authenticity.'},
  coordinateSystem:'UTF-16 offsets in normalized bounded body',
  limitation:'Limited English context rules. No sender authentication, attachment scan or semantic safety guarantee.'};
}
