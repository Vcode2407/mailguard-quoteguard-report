// Exact mailbox policy. This checks spelling, not sender authentication.
export function exactMailbox(value) {
  const raw = String(value ?? '').trim();
  if (!raw || raw.length > 254 || /[^\x21-\x7e]/.test(raw)) return null;
  const parts = raw.split('@');
  if (parts.length !== 2) return null;
  const [local, domain] = parts;
  if (!local || local.length > 64 || !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return null;
  if (!domain.includes('.') || !domain.split('.').every(label => /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(label))) return null;
  return local + '@' + domain.toLowerCase();
}

export function parseApprovedSenders(text) {
  const lines = String(text ?? '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
  if (lines.length > 100) throw new Error('Use at most 100 approved addresses.');
  const addresses = lines.map(exactMailbox);
  if (addresses.some(a => !a)) throw new Error('Use full email addresses, one per line. Wildcards, display names and non-ASCII addresses are not supported.');
  return [...new Set(addresses)];
}

export function parseApprovedDomains(text) {
  const domains=String(text ?? '').split(/[\n,;]+/).map(s=>s.trim()).filter(Boolean);
  if(domains.length>100 || domains.some(d=>!exactMailbox('test@'+d))) throw new Error('Use exact ASCII domains, one per line. No @, wildcards or subdomain shortcuts.');
  return [...new Set(domains.map(d=>d.toLowerCase()))];
}

export function checkSenderPolicy(input) {
  const policy = input.senderPolicy;
  if (!policy?.enabled) return {status:'disabled', matched:false};
  let approved, domains;
  try {
    if (!Array.isArray(policy.approvedSenders ?? []) || !Array.isArray(policy.approvedDomains ?? [])) throw new Error('Invalid list');
    approved = parseApprovedSenders((policy.approvedSenders ?? []).join('\n'));
    domains = parseApprovedDomains((policy.approvedDomains ?? []).join('\n'));
  } catch { return {status:'unconfigured', matched:false}; }
  if (!approved.length && !domains.length) return {status:'unconfigured', matched:false};
  const sender = exactMailbox(input.sender);
  if (!sender) return {status:'unreadable', matched:false};
  const allowed = address => Boolean(address && (approved.includes(address) || domains.includes(address.split('@')[1])));
  if (!allowed(sender)) return {status:'not-approved', matched:false};
  if (input.replyTo && !allowed(exactMailbox(input.replyTo))) return {status:'reply-not-approved', matched:true};
  return {status:'matched', matched:true, matchType:approved.includes(sender)?'full-address':'exact-domain'};
}
