import {assessModelSupport, isPlaceholderCommand} from './model-support.js';
import {filterReportedThreats} from './reported-threat-context.js';
import {SECRET_SOURCE,ACTION_SOURCE} from './request-lexicon.js';
import {assessDefinition} from './definition-policy.js';
import {assessResidual, instructionSpans} from './residual-policy.js';
import { inspectQuotes } from './quote-guard-v3.js';
import { auditRequests } from './request-audit.js';
import { predictReview } from './text-model.js';
import { inspectUrl } from './analyzer.js';
import { checkSenderPolicy } from './sender-policy.js';

// Match a complete safety sentence, not arbitrary text containing a negation.
const adviceSecret = '(?:password|passcode|otp|verification code|recovery phrase)';
const safetyAdvice = new RegExp("^(?:never|do not|don't)\\s+(?:share|send|disclose|forward)\\s+(?:your\\s+)?" + adviceSecret +
  '(?:\\s+(?:and|or)\\s+(?:your\\s+)?' + adviceSecret + ')*' +
  '(?:\\s+with anyone(?: claiming to represent (?:admissions|support|your bank))?)?[.!]?$','i');


const independentCheckAdvice = /^(?:use a trusted contact|contact (?:the organization|your bank) independently) to (?:check|verify) (?:unexpected|unusual) requests[.!]?$/i;
const safetyHeading = /^(?:a )?(?:reminder about account security|security (?:reminder|advice|awareness)|account security reminder)[.!]?$/i;

// Recognize complete protective instructions, never a whole message by its sender
// or its subject. Unknown endings (including exceptions and requests) stay in the model.
const protectedItem = '(?:personal information|(?:email )?passwords?|passcodes?|OTPs?|verification codes?|banking details|bank details|bank account details|UPI PIN|other confidential information)';
const listSeparator = '(?:,\\s*(?:(?:and|or)\\s+)?|\\s+(?:and|or)\\s+)';
const warningPrefix = '(?:(?:students|users|staff|employees) are (?:strongly )?advised not to|do not|never)';
const longProtectiveAdvice = new RegExp('^' + warningPrefix + '\\s+(?:share|send|disclose)\\s+(?:(?:any|your)\\s+)?' + protectedItem +
  '(?:' + listSeparator + protectedItem + '){0,10}' +
  '(?:,?\\s+or make (?:any )?payments)?' +
  '(?: in response to (?:such|these) (?:emails?|calls?|WhatsApp messages?|other communications)(?:' + listSeparator + '(?:emails?|calls?|WhatsApp messages?|other communications)){0,5})?' +
  '(?: without proper verification)?[.!]?$', 'i');
const reportingAdvice = /^(?:if you receive (?:such|these) messages,?\s*)?(?:please )?do not engage with them and report them to (?:the )?(?:security|IT|helpdesk|CRCS|support) team(?: immediately)?[.!]?$/i;
const officialChannelAdvice = /^(?:(?:kindly|please) note that )?all (?:authentic|genuine|official) (?:internship|training|certification|placement[ -]related)(?:(?:,\s*(?:and\s+)?|\s+and\s+)(?:internship|training|certification|placement[ -]related)){0,5} opportunities will be communicated only through official (?:security|IT|helpdesk|CRCS|support|university) channels(?: and email communications)?[.!]?$/i;

const clean = (value, length = 6000) => String(value ?? '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').slice(0, length);
const negatives = /\b(?:do not|don't|never|must not|should not|will not|won't|avoid|advised not to)\b.{0,65}\b(?:send|share|enter|provide|upload|submit|forward|disclose|give|ask|request|pay|transfer|open|download|enable|disable|run|install)\b/i;
const request = /\b(send|share|enter|provide|upload|submit|attach|forward|reply|confirm|disclose|give|verify|update|validate)\b/i;
const secrets = new RegExp(SECRET_SOURCE,'i');
const identity = /\b(aadhaar|aadhar|passport|pan card|identity (?:document|proof)|id (?:image|photo|copy|proof|document)|date of birth|dob|bank (?:details|account)|account number|ifsc|card number)\b/i;
const claims = [
  { name: 'SRM AP', pattern: /\b(?:srm[ -]?ap|srm university[ -]?ap)\b/i, hosts: ['srmap.edu.in'] },
  { name: 'Google', pattern: /\bgoogle(?: support| security| account| team)?\b/i, hosts: ['google.com'] },
  { name: 'Microsoft', pattern: /\bmicrosoft(?: support| security| account| team)?\b/i, hosts: ['microsoft.com', 'accountprotection.microsoft.com'] }
];
const within = (host, domain) => host === domain || host.endsWith(`.${domain}`);
function mailbox(raw) {
  const match = clean(raw, 320).trim().match(/^(?:[^<>]*<)?([^\s<>@]+)@([a-z0-9.-]+)>?$/i);
  return match ? { address: `${match[1]}@${match[2].toLowerCase()}`, host: match[2].toLowerCase() } : null;
}
function displayHost(label) {
  const value = clean(label, 200).trim();
  const match = value.match(/^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?:[/:?#\s]|$)/i);
  return match ? match[1].toLowerCase() : null;
}
export function reviewEmail(input = {}) {
  // This coordinator runs the local evidence tools; email content is never executable instructions.
  const text = clean(input.text);
  const subject = clean(input.subject, 200);
  const quoteGuard = inspectQuotes(input);
  const analyzedText = input.useQuoteGuard === false ? text : quoteGuard.analyzedText;
  const sender = mailbox(input.sender);
  const combined = `${subject}\n${analyzedText}`;
  const clauses = combined.split(/(?<=[.!?;])[\"”’']*\s+|[\n\r]+|\b(?:but|however)\b/i);
  const actionClauses = clauses.flatMap(c => c.split(/(?:,\s*|\band\s+)(?=(?:please\s+)?(?:send|share|enter|provide|upload|submit|forward|give|pay|buy|enable|install)\b)/i));
  const asks = pattern => actionClauses.some(c => {
    if(!request.test(c)||!pattern.test(c)||negatives.test(c))return false;
    if(pattern===secrets){
      const scoped=auditRequests({text:c}).evidence;
      if(scoped.length && scoped.every(item=>item.role==='descriptive'))return false;
    }
    return true;
  });
  const findings = [];
  const seen = new Set();
  const add = (id, severity, title, detail) => {
    if (seen.has(id)) return;
    seen.add(id); findings.push({ id, severity, title, detail });
  };
  const embedded = (`${subject}\n${text}`.match(/https?:\/\/[^\s<>"']+/gi) || []).map(href => ({ href: href.replace(/[),.;!?]+$/, ''), text: '' }));
  const links = [...(input.links || []), ...(input.url ? [{ href: input.url, text: '' }] : []), ...embedded];
  const uniqueLinks = [...new Map(links.filter(l => l?.href).map(l => [`${l.href}\n${l.text || ''}`, l])).values()];
  const bounded = uniqueLinks.slice(0, 128);
  const destinations = [];
  for (const link of bounded) {
    if (/^(mailto:|tel:|#)/i.test(link.href)) continue;
    const parsed = inspectUrl(link.href);
    if (!parsed?.valid) { add('unreadable-link', 'review', 'A link could not be checked', 'Its destination is incomplete or uses a scheme this prototype does not inspect.'); continue; }
    destinations.push(parsed.host);
    if (parsed.userInfo) {
      if (isPlaceholderCommand(link.href, text)) add('example-url-credentials','info','Command example contains placeholder credentials',`The command uses literal username:password placeholders. The actual host is ${parsed.host}. Do not put real credentials in URLs; a code example does not establish trust.`);
      else add('hidden-destination', 'high', 'A link disguises its destination', `The actual host is ${parsed.host}. Text before @ is not the website owner.`);
    }
    if (parsed.looksRelated) add('university-lookalike', 'high', 'University-like web address', `${parsed.host} resembles SRM AP but is outside srmap.edu.in. Confirm the destination independently.`);
    const shown = displayHost(link.text);
    if (shown && shown !== parsed.host) add('link-mismatch', 'high', 'Link text and destination differ', `The label shows ${shown}, but the link opens ${parsed.host}. Tracking links can also cause mismatches; verify before opening.`);
    if (parsed.shortener) add('shortened-link', 'review', 'A shortened link hides the destination', 'The assistant does not open links or follow redirects. Confirm the final address through a trusted channel.');
    if (parsed.http) add('http-link', 'info', 'An unencrypted link is included', 'The destination uses HTTP. Do not submit sensitive information without verifying the intended secure site.');
    if (parsed.internationalized) add('internationalized-host', 'info', 'An internationalized domain is present', 'These domains can be legitimate. Check the actual destination carefully.');
  }
  if (asks(secrets)) add('secret-request', 'high', 'Password or verification code requested', 'The message asks for an account secret. Do not send a password, OTP, PIN or recovery phrase. Verify through the service itself.');
  if (asks(identity)) add('sensitive-request', 'review', 'Personal or financial information requested', 'Check who needs the information and why. A legitimate application may request documents; the email alone does not establish that the recipient is authorized.');
  const payment = actionClauses.some(c => /\b(?:pay|transfer|deposit|send money|buy|purchase)\b.{0,110}\b(?:personal account|my account|private account|personal upi|gift cards?|bitcoin|cryptocurrency)\b/i.test(c) && !negatives.test(c));
  if (payment) add('unusual-payment', 'high', 'An unusual payment method is requested', 'A personal account, gift card or cryptocurrency request needs independent confirmation before payment.');
  const login = /\b(?:sign[ -]?in|log[ -]?in|verify|validate|update|reactivate|confirm)\b.{0,60}\b(?:account|credentials|mailbox|password)\b|\b(?:account|mailbox)\b.{0,40}\b(?:suspended|disabled|closed|locked)\b/i.test(combined);
  if (login && destinations.length && !asks(secrets)) add('account-link', 'review', 'A link is used for an account action', 'Open the service using a saved bookmark or its app and check there. This prototype cannot authenticate the linked page.');
  const urgency = clauses.some(c => !reportingAdvice.test(c.trim()) && /\b(?:urgent|immediately|last chance|act now|within (?:one|1|two|2|24) hours?|expires? today)\b/i.test(c));
  if (urgency) add('pressure', 'info', 'The message uses time pressure', 'A deadline alone does not prove fraud. It should not stop you from checking independently.');
  if (actionClauses.some(c => /\b(?:enable macros|disable (?:antivirus|security)|run this (?:file|attachment)|install (?:anydesk|teamviewer))\b/i.test(c) && !negatives.test(c))) {
    add('unsafe-instruction', 'high', 'Risky software instructions', 'The message asks you to weaken protections or run potentially risky software. Confirm the request through a separate trusted channel.');
  }
  const displayName = clean(input.senderName, 100);
  if (sender && displayName) {
    const claim = claims.find(c => c.pattern.test(displayName));
    if (claim && !claim.hosts.some(domain => within(sender.host, domain))) add('sender-claim', 'review', 'Sender name needs verification', `The display name mentions ${claim.name}, while the sender address uses ${sender.host}. Third-party senders may be legitimate; this is not an authentication result.`);
  }
  if (input.replyTo) {
    const reply = mailbox(input.replyTo);
    if (sender && reply && sender.host !== reply.host) add('reply-to-domain', 'review', 'Replies go to another domain', 'The sender and Reply-To domains differ. Confirm the reply destination before sending information.');
  }
  const senderCheck = checkSenderPolicy(input);
  if (senderCheck.status === 'unconfigured') add('sender-policy-setup', 'review', 'Approved sender list is not configured', 'Add independently verified full addresses or exact domains in Review settings. No sender is accepted by this policy until the list is configured.');
  if (senderCheck.status === 'unreadable') add('sender-unreadable', 'high', 'Sender address cannot be matched', 'Strict sender policy requires a complete, readable ASCII email address. Hidden characters or unsupported formats cannot match the list.');
  if (senderCheck.status === 'not-approved') add('sender-not-approved', 'high', 'Sender is not on the approved list', 'The address must match an approved full address or an approved exact domain. Changed domain letters or digits and extra subdomains are not accepted. This policy mismatch alone does not prove fraud.');
  if (senderCheck.status === 'reply-not-approved') add('reply-not-approved', 'high', 'Reply address is not approved', 'The supplied Reply-To address does not match the approved address/domain policy. Verify it independently.');
  // Gmail can join sentence ends to numbered list headings without a space.
  // Repair these boundaries only for model context. Original text, request/URL
  // checks, quote offsets and sender policy remain untouched.
  const modelClauses = combined.replace(/([.!?])(?=[A-Z])/g, '$1\n')
    .replace(/(\.)(?=[1-9]\.\s)/g, '$1\n')
    .split(/(?<=[.!?;])[\"”’']*\s+|[\n\r]+|\b(?:but|however)\b/i);
  const protectiveClause = c => c.trim().replace(/^(?:[1-9]\.\s*)?DO NOT SHARE PERSONAL DETAILS:\s*/i, '');
  const isProtectiveAdvice = c => safetyAdvice.test(protectiveClause(c)) || longProtectiveAdvice.test(protectiveClause(c));
  const adviceClauses = modelClauses.filter(isProtectiveAdvice);
  const protectiveModelText = (adviceClauses.length || (input.useQuoteGuard !== false && (quoteGuard.protectedReports || quoteGuard.evidence.some(e=>e.role==='protective')))) ? modelClauses.filter(c => {
    const clause=c.trim();
    return !isProtectiveAdvice(clause) && !independentCheckAdvice.test(clause) && !reportingAdvice.test(clause) && !officialChannelAdvice.test(clause) && !(clause === subject.trim() && safetyHeading.test(clause));
  }).join('\n') : combined;
  const reportedThreatAudit = filterReportedThreats(protectiveModelText.split('\n'),{enabled:input.useReportedThreatGuard!==false,truncated:Boolean(input.truncated||String(input.text||'').length>6000),links:uniqueLinks});
  const modelText = reportedThreatAudit.text;
  const requestAudit = auditRequests({subject,text:analyzedText});
  const residualAudit=assessResidual({text:analyzedText,subject,actionText:modelText,quoteGuard,requestAudit,links:uniqueLinks,truncated:Boolean(input.truncated||String(input.text||'').length>6000),attachmentCount:input.attachmentCount||0});
  const definitionAudit=assessDefinition({text,subject,links:uniqueLinks,requestAudit,truncated:Boolean(input.truncated||String(input.text||'').length>6000),attachmentCount:input.attachmentCount||0});
  // A narrowly supported report can contextualise a model-only alarm. Never
  // override independent findings, active/uncertain quotations or partial input.
  const reportRemainder = modelText.split('\n').filter(c=>!/^We urge every (?:student|user) to remain alert and share this advisory with their (?:classmates|colleagues) and peers to prevent further (?:students|users) from becoming victims of such fraudulent activities[.!]?$/i.test(c.trim())&&!/^VERIFY BEFORE RESPONDING:\s*Always verify [a-z ,/-]+ directly with the official [a-z -]+ Department[.!]?$/i.test(c.trim())).join('\n');
  reportedThreatAudit.remainingInstructionCues=instructionSpans(reportRemainder).map(span=>reportRemainder.slice(span.start,span.end));
  reportedThreatAudit.eligible = reportedThreatAudit.omitted.filter(e=>e.kind==='third-person-extortion-report').length>=2 &&
    reportedThreatAudit.omitted.filter(e=>e.kind==='complete-payment-prohibition').length>=2 && adviceClauses.length>0 &&
    !uniqueLinks.length && !input.attachmentCount && !input.truncated && String(input.text||'').length<=6000 &&
    !requestAudit.counts.request && !requestAudit.counts.context && !quoteGuard.activeRequests && !quoteGuard.uncertain &&
    !instructionSpans(reportRemainder).length && !secrets.test(reportRemainder) && !/\b(?:qr|attachment|attached|bank account|identity documents?|aadhaar|passport)\b/i.test(reportRemainder) && !/\b(?:except|unless|instead|however|you must|you need to|you should|you are required)\b/i.test(combined);
  reportedThreatAudit.modelAlertDowngraded=false;
  const modelSupportAudit = assessModelSupport({text:analyzedText,subject,links:uniqueLinks,attachmentCount:input.attachmentCount||0,truncated:Boolean(input.truncated||String(input.text||'').length>6000),requestAudit,quoteGuard});
  let model = null;
  if (input.useModel !== false && modelText.trim()) {
    model = predictReview(modelText);
    if(model.review && !findings.some(f=>['high','review'].includes(f.severity))){
      if(input.useResidualGuard!==false && input.useQuoteGuard!==false && residualAudit.eligible){
        residualAudit.modelAlertDowngraded=true;
        add('weak-residual-model','info','Short leftover text is not enough for a model warning','The model reacted to a short fragment outside an explicitly rejected example. No independent action, link or credential cue was found in that fragment. This does not verify the email.');
      }else if(input.useDefinitionGuard!==false && definitionAudit.eligible){
        definitionAudit.modelAlertDowngraded=true;
        add('definition-model-context','info','Credential wording has a limited benign context',definitionAudit.kind==='definition'?'The complete short passage defines a security term and describes a lesson. No action or destination is requested in the recognised wording. This does not authenticate the sender.':'The complete short passage requests meeting material and separately states that credentials stay private. No credential disclosure is requested in the recognised wording. This does not verify the sender or authorise sharing documents.');
      }else if(reportedThreatAudit.eligible){
        reportedThreatAudit.modelAlertDowngraded=true;
        add('reported-fraud-context','info','Fraud-report language recognised','The model reacted to a report describing payment threats. Multiple complete prohibitions and no independent active instruction were recognised. Original text and all sender, link and request checks remain in force. This is not proof of authenticity.');
      }else if(input.useModelSupport!==false && modelSupportAudit.eligible){
        modelSupportAudit.modelAlertDowngraded=true;
        add('unsupported-model-signal','info','Model signal lacks supporting phishing evidence',modelSupportAudit.kind==='delivery-retry-notice'?'The complete message matches a bounded delivery retry notice without added instructions or links. This does not authenticate the sender.':'The model reacted to a short passage, but no supported instruction, destination or sensitive-action cue was found. The experimental signal is retained as context, not proof of fraud or safety.');
      }else add('model-review','review','Local AI suggests a closer look','The wording resembles requests in a public email training set. This experimental signal can produce false alarms.');
    }
  }
  if(input.useResidualGuard!==false && quoteGuard.protectedReports && residualAudit.independentActionRemaining) add('residual-action','review','A separate action remains outside the warning','The awareness quotation does not explain away the remaining instruction. Verify that action independently.');
  if(input.useQuoteGuard !== false && quoteGuard.activeRequests) add('quoted-secret-request','high','Account-secret request inside quoted text','Visible quoted content asks for an account secret. Quote formatting does not make the request safe; see the QuoteGuard evidence.');
  if(input.useQuoteGuard !== false && quoteGuard.uncertain) add('quote-context-uncertain','review','Quoted request needs interpretation','The quoted sensitive request could not be classified as protective advice. Verify its intent independently.');
  if(input.useRequestAudit !== false && requestAudit.evidence.some(e=>e.role==='request' && /^(?:send|share|forward|disclose|reveal|email|give|copy|text|transmit|paste)$/i.test(e.action)) && !findings.some(f=>f.id==='secret-request')) {
    add('scoped-secret-request','high','Account-secret request found in its local context','A recognized instruction asks you to send or disclose an account secret. Inspect the quoted evidence below and verify independently.');
  }
  if(input.useRequestAudit!==false && requestAudit.evidence.some(e=>e.role==='request' && /^(?:type|enter)$/i.test(e.action)) && !findings.some(f=>f.severity==='high')) add('credential-entry','review','Credential entry needs destination context','The text asks you to enter an account secret. Verify the destination independently; legitimate login pages also request passwords.');
  if(input.useQuoteGuard !== false && quoteGuard.ledger?.status==='review-required') add('quote-omission-review','review','Quotation exclusion needs review','A partial snapshot or a blocked omission needs an independent check. Recognised unrelated requests were retained.');
  const truncated = Boolean(input.truncated || String(input.text || '').length > 6000 || uniqueLinks.length > 128);
  if (truncated) add('partial-review', 'review', 'Some content was not checked', 'The review is limited to 6,000 text characters and 128 distinct link/label pairs. Review the remaining content separately.');
  findings.sort((a,b) => ({high:0,review:1,info:2}[a.severity] - {high:0,review:1,info:2}[b.severity]));
  const status = findings.some(f => f.severity === 'high') ? 'high' : findings.some(f => f.severity === 'review') ? 'review' : 'unverified';
  const labels = { high: 'Suspicious email', review: 'Needs review', unverified: 'No warning found' };
  const summaries = {
    high: 'Potential phishing or scam indicators found. Verify before replying, opening links or sharing information.',
    review: 'The email needs an independent check. The available evidence is not enough to decide whether it is legitimate.',
    unverified: 'No strong warning appeared in the material checked. This does not confirm that the email is safe.'
  };
  const nextSteps = status === 'unverified'
    ? ['Check that the sender and message match what you expected.', 'For sensitive requests, confirm through the organization’s app or a contact you already trust.']
    : ['Pause before replying, sharing data or making a payment.', 'Open the organization’s app or website independently; avoid using the email’s link.', 'If your independent check confirms abuse, use Gmail’s Report phishing option.'];
  return {
    version:'4.1.3', modelSupportAudit, reportedThreatAudit:{...reportedThreatAudit,text:undefined}, definitionAudit, residualAudit, quoteGuard:input.useQuoteGuard === false ? null : quoteGuard, requestAudit, senderCheck, safetyAdviceExcluded:adviceClauses.length, status, title:labels[status], summary:summaries[status], findings, nextSteps,
    sender:sender?.address || '', senderName:displayName, subject,
    destinationHosts:[...new Set(destinations)],
    scope:input.scope || 'Pasted email text and supplied details', source:input.source || 'Pasted text',
    messageCount:input.messageCount || 1, quotedTextExcluded:Boolean(input.quotedTextExcluded), truncated,
    modelUsed:Boolean(model), modelSignal:Boolean(model?.review),
    modelVersion:model?.modelVersion || null,
    stages:[
      {name:'Read message', detail:input.source || 'Pasted text'},
      {name:'Audit quotations', detail:input.useQuoteGuard === false ? 'QuoteGuard disabled for comparison' : `${quoteGuard.quotedRanges} quotation(s) retained; ${quoteGuard.protectedReports} explicit protective example(s)`},
      {name:'Check sender', detail:sender ? 'Address inspected; identity not authenticated' : 'Sender address not available'},
      {name:'Inspect links', detail:`${new Set(destinations).size} destination host(s); links not opened`},
      {name:'Review wording', detail:(model ? 'Local rules + experimental AI model' : 'Local rules only') + (adviceClauses.length ? '; explicit safety advice omitted from model input, full message retained for rules' : '')},
      {name:'Explain result', detail:labels[status]}
    ],
    limitation:'This local assistant checks warning signs. It does not authenticate senders, read SPF/DKIM/DMARC headers, scan attachments or certify safety.'
  };
}

export function emailSummary(result) {
  return {
    project:'MailGuard - Group B4', version:result.version, result:result.title,
    findings:result.findings.map(({id,severity,title})=>({id,severity,title})),
    destinationCount:result.destinationHosts.length, modelUsed:result.modelUsed,
    truncated:result.truncated, nextSteps:result.nextSteps,
    privacy:'Message, subject, sender, URLs and model scores are excluded.',
    limitation:result.limitation
  };
}
