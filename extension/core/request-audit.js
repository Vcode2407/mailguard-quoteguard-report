import {SECRET_SOURCE,ACTION_SOURCE} from './request-lexicon.js';
// A bounded English rule audit, not a language model or an authentication check.
// Offsets refer to the normalized, length-limited subject/body returned here.
const actions = new RegExp(ACTION_SOURCE,'gi');
const secret = new RegExp(SECRET_SOURCE,'i');
const prohibition = /\b(?:never|do not|don't|must not|should not|not to)\s+(?:ever\s+)?$/i;
const refusal = /\b(?:never|will not|won't|do not|don't)\s+(?:ask|request|require)(?:\s+(?:you|students|users))?\s+to\s*$/i;
const directive = /(?:^|[:,]|\b(?:and|or|but|however))\s*(?:please\s+|kindly\s+)?$|\b(?:please|kindly|(?:can|could|would) you(?: please)?|you must|you need to|we need you to|we ask you to|(?:requested|instructed|required|asked) to|(?:never|do not|don't) (?:hesitate|forget) to)\s*$/i;
const context = /\b(?:if|unless|except|example|for instance|scammers? (?:say|ask|tell)|attackers? (?:say|ask|tell)|the message (?:said|says)|the email (?:said|says))\b/i;
const labels = {descriptive:'Description of an action, not an instruction',request:'Request for an account secret',protective:'Instruction not to share a secret',context:'Context needs interpretation'};
function normalized(value,max){return String(value??'').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').slice(0,max);}
export function auditRequests(input={}) {
  const fields={subject:normalized(input.subject,200),text:normalized(input.text,6000)};
  const all=[];
  for(const [field,text] of Object.entries(fields)) {
    // Fold only an action/object soft wrap; replacement preserves UTF-16 offsets.
    const working=text.replace(/\b(?:send|share|forward|disclose|reveal|provide|submit|email|enter|type|give|copy|text|transmit|paste)(?:[ \t]+(?:your|the|an?|our))?[ \t]*\r?\n[ \t]*(?=(?:(?:your|the|an?|our)[ \t]+)?(?:password|passcode|otp|authentication|verification|recovery|seed|login))/gi,m=>m.replace(/[\r\n]/g,' '));
    for(const sentence of working.matchAll(/[^.!?;\n\r]+[.!?;]?/g)) {
      const clause=sentence[0];
      const candidates=[...clause.matchAll(actions)];
      // In an object list, "email passwords" uses email as a noun modifier.
      // Keep coordinated commands such as "and email your password" as verbs.
      const verbs=candidates.filter((v,index)=>!(v[0].toLowerCase()==='email' && index>0 && /,\s*$/.test(clause.slice(0,v.index)) && !/\b(?:and|but|however)\b/i.test(clause.slice(candidates[index-1].index+candidates[index-1][0].length,v.index))));
      for(let i=0;i<verbs.length;i++) {
        const verb=verbs[i]; const after=verb.index+verb[0].length;
        const end=Math.min(clause.length,after+120,verbs[i+1]?.index??clause.length);
        const object=clause.slice(after,end).match(secret); if(!object)continue;
        const prefix=clause.slice(0,verb.index); const suffix=clause.slice(after);
        const scopedPrefix=prefix.replace(/^[\s>"“‘']+/, '');
        const directNegative=prohibition.test(scopedPrefix)||refusal.test(scopedPrefix);
        const conditional=context.test(prefix)||/\b(?:unless|except)\b/i.test(suffix);
        let role='context',reason='The wording may be conditional, descriptive or quoted. This audit does not decide its intent.';
        if(directNegative&&!conditional) {role='protective';reason='The negation directly applies to sharing the secret. This sentence alone is not a request to disclose it.';}
        else if(!directNegative&&directive.test(scopedPrefix)) {role='request';reason='The instruction asks for an account secret. A negative word about another action does not cancel this request.';}
        if(role==='context'&&!directNegative&&/\b(?:users?|people|they|he|she|we|i|software|system)\s+(?:(?:may|can|will|sometimes|usually|often)\s+)?(?:when they\s+)?$/i.test(scopedPrefix)){role='descriptive';reason='The clause describes somebody’s behaviour; it does not directly instruct the reader.';}
        const start=sentence.index+Math.max(0,verb.index-80);
        const finish=sentence.index+Math.min(clause.length,after+object.index+object[0].length+64);
        all.push({field,start,end:finish,actionStart:sentence.index+verb.index,objectEnd:sentence.index+after+object.index+object[0].length,quote:text.slice(start,finish),action:verb[0].toLowerCase(),object:object[0],role,label:labels[role],reason});
      }
    }
  }
  const counts=Object.fromEntries(['request','protective','context','descriptive'].map(role=>[role,all.filter(e=>e.role===role).length]));
  // Keep actionable evidence visible even when many earlier protective clauses exist.
  const priority={request:0,context:1,protective:2,descriptive:3};
  const evidence=all.sort((a,b)=>priority[a.role]-priority[b.role]).slice(0,24);
  return {version:'2.0',counts,evidence,positiveSpans:all.filter(e=>e.role==='request').map(e=>({field:e.field,start:e.actionStart,end:e.objectEnd})),omitted:all.length-evidence.length,
    coordinateSystem:'UTF-16 offsets in NFKC-normalized subject (200 chars) or body (6000 chars), with selected zero-width characters removed',
    limitation:'Limited English patterns. This explains recognized wording, not sender authenticity or the complete intent of an email. Unrecognized, quoted and conditional wording may need a human check.'};
}
