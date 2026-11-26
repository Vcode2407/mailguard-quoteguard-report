// Selective model-context filtering for third-person reports of extortion.
// Original text always remains available to rules, URL checks and QuoteGuard.
// No sender, subject, institution name or example ID can grant an exemption.
import {instructionSpans} from './residual-policy.js';
const rejection=/\b(?:do not|never)\s+(?:pay(?:\s+any)?\s+money|make(?:\s+any)?\s+payments)\b/i;
const report=/\b(?:reported|reportedly|allegedly|falsely claiming)\b/i;
const harm=/\b(?:threatening|intimidating|demanding|unauthorized payments|fraudulent|faking)\b/i;
const thirdPerson=/^(?:it has been reported that|they are allegedly|(?:furthermore,\s*)?they are threatening|these (?:individuals|callers|people) are reportedly|it is particularly concerning that some (?:students|users|people) have reportedly)\b/i;
const veto=/\b(?:you|your|we|our|please|kindly|must|should|need to|follow|comply|obey|except|unless|however|instead|send|share|provide|submit|enter|type|give|copy|transmit|paste|pay|transfer|deposit|buy|purchase|click|open|visit|scan|call|contact|reply|respond|confirm|verify|download|install|enable|disable|run|upload|attach)\b|https?:|www\.|@|["“”]/i;
// Complete protective statements. Anchors deliberately reject added requests,
// exceptions, destinations and unrecognised endings.
const protectivePayment = [
 /^Do not entertain, negotiate with, or make payments to anyone demanding money in the name of [A-Za-z][A-Za-z -]{1,80} or its [A-Za-z/ -]{1,80} Department without official verification[.!]?$/i,
 /^(?:please )?do not pay(?: any money)?[.!]?$/i,
 /^(?:please )?do not entertain such calls, respond to these demands, or make (?:any )?payments based on such threats[.!]?$/i,
 /^(?:[1-9]\.\s*)?DO NOT PAY ANY MONEY: The (?:university|organization|company) does not authorize individuals or external entities to collect money from (?:students|users|employees) by threatening their (?:placement eligibility|employment) or promising (?:placement|employment) opportunities[.!]?$/i,
 /^(?:[1-9]\.\s*)?DO NOT TRUST THREATS: No unauthorized individual can decide, threaten, or influence your (?:placement eligibility|employment) through personal phone calls or payment demands[.!]?$/i,
 /^Your placement eligibility, internship opportunities, and career prospects must never be used as a means to intimidate or extort money from you[.!]?$/i
];
export function filterReportedThreats(clauses,{enabled=true,truncated=false,links=[]}={}){
 const all=clauses.join('\n'), strongFrame=enabled&&!truncated&&!links.length&&rejection.test(all)&&report.test(all)&&harm.test(all);
 const omitted=[];
 const kept=clauses.filter((clause,index)=>{
  const text=clause.trim().replace(/^Dear (?:Students|Users|Colleagues),\s*/i,'');
  if(enabled&&protectivePayment.some(pattern=>pattern.test(text))){omitted.push({index,kind:'complete-payment-prohibition'});return false;}
  if(!strongFrame||!thirdPerson.test(text)||!/(?:payment|paid|money|penalty)/i.test(text)||veto.test(text)||instructionSpans(text).length)return true;
  omitted.push({index,kind:'third-person-extortion-report'});return false;
 });
 return {text:kept.join('\n'),omitted,version:'1.0',scope:'Model input only; original evidence retained'};
}
