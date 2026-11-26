// Shared safe text rendering for the extension popup and local demonstration.
export function renderRequestAudit(parent,audit) {
  if(!audit)return;
  const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
  const section=el('section','');section.className='request-audit';
  section.append(el('h3','Request evidence'));
  section.append(el('p','What the message asks you to do. These excerpts explain recognized wording; they do not authenticate the sender.'));
  if(!audit.evidence.length)section.append(el('p','No supported account-secret instruction was located. Other findings and the AI result still apply.'));
  for(const row of audit.evidence.slice(0,8)){
    const item=el('div','');item.className='request-evidence '+row.role;
    item.append(el('strong',row.label),el('small',row.field==='subject'?'Subject excerpt':'Message excerpt'),el('blockquote',row.quote),el('p',row.reason));section.append(item);
  }
  if(audit.omitted||audit.evidence.length>8)section.append(el('p','Additional matching excerpts are not displayed.'));
  section.append(el('p',audit.limitation));parent.append(section);
}
