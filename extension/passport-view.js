export function renderPassport(parent,result){
 parent.replaceChildren();parent.dataset.status=result.status;
 const title=document.createElement('h3');title.textContent=result.title;parent.append(title);
 for(const text of [result.issuer?'Issuer: '+result.issuer:null,result.purpose?'Purpose: '+result.purpose:null,...result.reasons.map(r=>r.text),...result.changes,result.limit]){
  if(!text)continue;const p=document.createElement('p');p.textContent=text;parent.append(p);
 }
}
