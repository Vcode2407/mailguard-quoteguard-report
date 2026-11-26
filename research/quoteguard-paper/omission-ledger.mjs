import {roleAudit} from '../quoteguard-study/methods.mjs';
import {auditRequests} from '../../extension/core/request-audit.js';
const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(b=>b.toString(16).padStart(2,'0')).join('');
const splitSurrogate=(text,i)=>i>0&&i<text.length&&/[\uD800-\uDBFF]/.test(text[i-1])&&/[\uDC00-\uDFFF]/.test(text[i]);
function validSpan(text,r){return Number.isInteger(r?.start)&&Number.isInteger(r?.end)&&r.start>=0&&r.start<r.end&&r.end<=text.length&&!splitSurrogate(text,r.start)&&!splitSurrogate(text,r.end);}
export async function buildLedger(text,edits,{policyVersion='quote-stage-1',partial=false}={}){
 if(typeof text!=='string'||text.length>6000)throw Error('A bounded normalized snapshot of at most 6000 UTF-16 units is required');
 if(!Array.isArray(edits)||edits.length>1000)throw Error('Invalid edit list');
 const sorted=edits.map(e=>({...e})).sort((a,b)=>a.start-b.start);let cursor=0,transformed='',segments=[],risks=[];
 for(const e of sorted){
  if(!validSpan(text,e)||e.start<cursor)throw Error('Invalid, overlapping or split-surrogate edit');
  if(!validSpan(text,e.quote)||!['protective-report','uncertain'].includes(e.reason))throw Error('Missing bounded quotation justification');
  if(e.start>cursor){segments.push({start:cursor,end:e.start,action:'retain'});transformed+=text.slice(cursor,e.start);}
  segments.push({start:e.start,end:e.end,action:'omit',reason:e.reason,quote:{start:e.quote.start,end:e.quote.end}});
  transformed+=text.slice(e.start,e.end).replace(/[^\r\n]/g,' ');cursor=e.end;
 }
 if(cursor<text.length){segments.push({start:cursor,end:text.length,action:'retain'});transformed+=text.slice(cursor);}
 // Detect recognised positive requests whose source span is removed outside the cited quote.
 // This is a limited lexical check, not complete semantic recognition.
 const recognized=auditRequests({text}).evidence.filter(e=>e.role==='request');
 for(const req of recognized)for(const e of sorted){if(req.start<e.end&&req.end>e.start&&!(req.start>=e.quote.start&&req.end<=e.quote.end))risks.push({type:'collateral-request-omission',requestStart:req.start,requestEnd:req.end,editStart:e.start,editEnd:e.end});}
 const receipt={version:'1.0',policyVersion,coordinateSystem:'UTF-16 offsets in caller-supplied normalized bounded snapshot',sourceLength:text.length,sourceSha256:await digest(text),transformedSha256:await digest(transformed),segments,risks,partial:Boolean(partial),status:partial||risks.length?'review-required':'accounted',limitation:'Quote stage only. Hashes bind supplied snapshots; they do not authenticate sender, policy correctness or intent. Downstream transformations are outside this receipt.'};
 return {receipt,transformed};
}
export async function verifyLedger(text,receipt){
 try{
  if(!receipt||!Array.isArray(receipt.segments)||receipt.sourceLength!==text.length)return false;
  let cursor=0;for(const s of receipt.segments){if(s.start!==cursor||!validSpan(text,s)||!['retain','omit'].includes(s.action))return false;cursor=s.end;}
  if(cursor!==text.length)return false;
  const edits=receipt.segments.filter(s=>s.action==='omit').map(s=>({start:s.start,end:s.end,reason:s.reason,quote:s.quote}));
  const rebuilt=(await buildLedger(text,edits,{policyVersion:receipt.policyVersion,partial:receipt.partial})).receipt;
  return JSON.stringify(rebuilt)===JSON.stringify(receipt);
 }catch{return false;}
}
export async function auditQuoteStage(input){
 const text=String(input.text??'');const audit=roleAudit({...input,text});const edits=[];
 const scopes=audit.events.filter(e=>['protective-report','uncertain'].includes(e.role)).map(e=>{
  if(e.role==='uncertain')return {...e,scopeStart:e.start,scopeEnd:e.end};
  const prior=text.slice(0,e.start).trimEnd(),scopeStart=Math.max(prior.lastIndexOf('.'),prior.lastIndexOf('!'),prior.lastIndexOf('?'))+1;
  const after=text.slice(e.end,e.end+300),sentence=after.match(/^\s*[.!?]?\s*([^.!?\n]+[.!?]?)/)?.[1]||'';
  return {...e,scopeStart,scopeEnd:e.end+(after.indexOf(sentence)>=0?after.indexOf(sentence)+sentence.length:0)};
 });
 for(let i=0;i<text.length;){if(text[i]===audit.maskedText[i]){i++;continue;}const start=i;while(i<text.length&&text[i]!==audit.maskedText[i])i++;const source=scopes.find(e=>start>=e.scopeStart&&i<=e.scopeEnd);if(!source)throw Error('Unattributed omission; review required');edits.push({start,end:i,reason:source.role,quote:{start:source.start,end:source.end}});}
 const result=await buildLedger(text,edits,{partial:Boolean(input.truncated)});
 if(result.transformed!==audit.maskedText)throw Error('Transformation does not match its omission ledger');
 return result;
}
