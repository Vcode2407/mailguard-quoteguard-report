export function renderQuoteGuard(parent,audit) {
  if(!audit||!audit.quotedRanges)return;
  const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
  const section=el('section','');section.className='request-audit';
  section.append(el('h3','QuoteGuard'),el('p','Visible quoted text was kept for review. Quotation formatting is not a safety signal.'));
  const labels={descriptive:'Description inside a quotation','protective-report':'Reported scam example — protective context',protective:'Advice not to disclose a secret','active-request':'Quoted request for an account secret',uncertain:'Quoted request needs interpretation'};
  for(const row of audit.evidence.slice(0,8)) {
    const item=el('div','');item.className='request-evidence';
    item.append(el('strong',labels[row.role]),el('blockquote',row.quote),el('p',row.reason));section.append(item);
  }
  if(!audit.evidence.length)section.append(el('p','No supported account-secret request found in the quoted text. Other checks still apply.'));
  if(audit.evidence.length>8)section.append(el('p','Additional quote evidence is not displayed.'));
  if(audit.ledger){
    const details=el('details','');details.append(el('summary','What QuoteGuard excluded'));
    const omitted=audit.ledger.segments.filter(s=>s.action==='omit');
    details.append(el('p',omitted.length
      ? omitted.length+' bounded passage(s) were excluded from automatic wording checks. Their original quotations remain visible above. An unresolved quotation still requires review.'
      : 'No quotation passages were excluded from automatic wording checks.'));
    if(audit.ledger.blockedOmissions.length)details.append(el('p','An exclusion was blocked because it could remove another recognised request. That text was kept.'));
    if(audit.ledger.partial)details.append(el('p','The captured text or quotation coordinates are incomplete; review the original message.'));
    details.append(el('small','This records the text handling, not whether the message is authentic or safe.'));
    section.append(details);
  }
  section.append(el('small',audit.limitation));parent.append(section);
}
