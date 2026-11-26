import {reviewEmail} from './email-agent.js';
// Local evidence ablation. These hypothetical reviews never replace the actual verdict.
export function reviewWithStress(input={}) {
  const result=reviewEmail(input);
  const strip=value=>String(value||'').replace(/https?:\/\/[^\s<>"']+/gi,'');
  const variants=[
    ['Without AI model',{...input,useModel:false}],
    ['Without link evidence',{...input,text:strip(input.text),subject:strip(input.subject),quoteRanges:[],links:[],url:''}],
    ['Without sender details',{...input,sender:'',senderName:'',replyTo:''}]
  ];
  const original=new Set(result.findings.map(f=>f.id));
  result.stressTest=variants.map(([label,changed])=>{
    const alternative=reviewEmail(changed);
    const remaining=new Set(alternative.findings.map(f=>f.id));
    return {label,result:alternative.title,statusChanged:alternative.status!==result.status,
      removedFindings:[...original].filter(id=>!remaining.has(id))};
  });
  result.stressLimitation='Hypothetical evidence removal, not proof of cause or safety. Multiple signals can overlap; text may still contain sender clues. Removing evidence can hide a threat.';
  return result;
}
