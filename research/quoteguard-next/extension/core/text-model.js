import { MODEL } from './model-data.js';
export function tokenize(text) {
 const words=String(text).normalize('NFKC').toLowerCase().match(/[a-z][a-z0-9]{1,}/g)||[];
 return [...words,...words.slice(1).map((word,i)=>words[i]+' '+word)];
}
export function predictWithModel(text,model){
 let score,matched=0,review;
 if(model.algorithm==='tfidf-logistic'){
  const normalized=Array.from(String(text).normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').toLowerCase()).slice(0,6000).join('');
  let logit=model.intercept;
  for(const block of model.blocks){
   const counts=new Map();const add=t=>{if(Object.hasOwn(block.weights,t))counts.set(t,(counts.get(t)||0)+1);};
   if(block.kind==='word'){for(const t of tokenize(normalized))add(t);}
   else {
    const chars=Array.from(normalized.replace(/\s\s+/gu,' '));
    for(let n=block.ngramRange[0];n<=block.ngramRange[1];n++)for(let i=0;i<=chars.length-n;i++)add(chars.slice(i,i+n).join(''));
   }
   let norm=0,dot=0;
   for(const [token,count]of counts){const [idf,coefficient]=block.weights[token];const tfidf=(1+Math.log(count))*idf;norm+=tfidf*tfidf;dot+=tfidf*coefficient;matched+=count;}
   if(norm)logit+=dot/Math.sqrt(norm);
  }
  score=1/(1+Math.exp(Math.max(-700,Math.min(700,-logit))));review=score>=model.threshold;
 }else{
  const features=tokenize(text),scores=[...model.classLogPrior];
  for(const token of features){const weights=Object.hasOwn(model.weights,token)?model.weights[token]:null;if(!weights)continue;matched++;scores[0]+=weights[0];scores[1]+=weights[1];}
  score=1/(1+Math.exp(Math.max(-700,Math.min(700,scores[0]-scores[1]))));review=matched>=3&&features.length>=5&&score>=model.threshold;
 }
 return {score,matched,review,modelVersion:model.version,label:'Experimental review signal, not a probability of fraud'};
}
export function predictReview(text){return predictWithModel(text,MODEL);}
