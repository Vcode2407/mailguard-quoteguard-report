// A narrow support gate for a model warning produced by short leftover text.
// It never approves a sender, removes original evidence, or overrides other warnings.
const actionWords='send|share|forward|disclose|reveal|provide|submit|email|enter|type|give|copy|text|transmit|paste|pay|transfer|deposit|buy|purchase|click|open|visit|scan|call|contact|reply|respond|confirm|verify|validate|update|reactivate|download|install|enable|disable|run|upload|attach|log|sign|use|follow|obey|complete|access|proceed';
const actions=new RegExp('\\b(?:'+actionWords+')\\b','i');
const credential=/\b(?:passwords?|passcodes?|otps?|pins?|cvv|credentials?|verification codes?|authentication codes?|recovery phrases?|seed phrases?)\b/i;
const danger=/\b(?:urgent|immediately|suspend(?:ed)?|locked|expir(?:e|es|ed)|bank|crypto(?:currency)?|bitcoin|gift cards?|payment|attachment|attached|qr|redirect|exception|unless|except|ignore|instead)\b/i;
const reference=/https?:|www\.|@|\b(?:dot|hxxps?)\b|\d{3}/i;
export function instructionSpans(text){
  const out=[];
  // Start-of-clause imperatives are enough to veto an omission, not to prove fraud.
  const re=new RegExp('(?:^|[.!?;:\\n\\r]|\\b(?:and|but|however)\\b)\\s*(?:(?:please|kindly)\\s+)?('+actionWords+')\\b','gi');
  for(const m of String(text).matchAll(re)){const at=m.index+m[0].toLowerCase().lastIndexOf(m[1].toLowerCase());out.push({start:at,end:at+m[1].length});}
  return out;
}
export function assessResidual({text='',subject='',actionText,quoteGuard,requestAudit,links=[],truncated=false,attachmentCount=0}={}){
  const residual=(subject+'\n'+text).trim(),tokens=residual.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g)||[];
  const reasons=[];
  if(!quoteGuard?.protectedReports)reasons.push('no-explicit-protective-example');
  if(quoteGuard?.uncertain||quoteGuard?.activeRequests)reasons.push('unresolved-or-active-quotation');
  if(quoteGuard?.ledger?.status!=='accounted'||truncated)reasons.push('incomplete-or-blocked-exclusion');
  if(links.length||attachmentCount)reasons.push('links-or-attachments-present');
  if(requestAudit?.counts?.request||requestAudit?.counts?.context)reasons.push('request-evidence-remains');
  if(!tokens.length||tokens.length>24)reasons.push('residual-not-short');
  if(/[^\x00-\x7f]/.test(residual))reasons.push('unsupported-residual-language');
  if(credential.test(residual)||danger.test(residual)||reference.test(residual))reasons.push('independent-risk-cue');
  if(actions.test(residual))reasons.push('possible-independent-action');
  // The broad eligibility veto above stays unchanged. For a user-facing action
  // warning, ignore only complete protective clauses filtered by the coordinator.
  // Never use this narrower field to grant the model-downgrade exemption.
  const independentActionRemaining=actions.test(actionText ?? residual);
  return {version:'1.1',independentActionRemaining,eligible:reasons.length===0,tokenCount:tokens.length,maxTokens:24,reasons,
    modelAlertDowngraded:false,
    explanation:'A short fragment left after an explicitly rejected quotation is not enough for a model-only warning. All original text and independent warnings remain available.',
    limitation:'This is a conservative lexical support rule, not a semantic safety proof. Unrecognised indirect requests can remain.'};
}
