export function renderQuoteGuard(parent,audit) {
  if(!audit||!audit.quotedRanges)return;
  const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
  const section=el('section','');section.className='request-audit';
  section.append(el('h3','QuoteGuard'),el('p','Visible quoted text was kept for review. Quotation formatting is not a safety signal.'));
  const labels={'protective-report':'Reported scam example — protective context',protective:'Advice not to disclose a secret','active-request':'Quoted request for an account secret',uncertain:'Quoted request needs interpretation'};
  for(const row of audit.evidence.slice(0,8)) {
    const item=el('div','');item.className='request-evidence';
    item.append(el('strong',labels[row.role]),el('blockquote',row.quote),el('p',row.reason));section.append(item);
  }
  if(!audit.evidence.length)section.append(el('p','No supported account-secret request found in the quoted text. Other checks still apply.'));
  if(audit.evidence.length>8)section.append(el('p','Additional quote evidence is not displayed.'));
  section.append(el('small',audit.limitation));parent.append(section);
}
