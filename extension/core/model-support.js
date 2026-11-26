import {instructionSpans} from './residual-policy.js';
import {SECRET_SOURCE} from './request-lexicon.js';

// A spam-trained model can react to ordinary short discussions. Retain its
// signal, but require supporting evidence before turning that signal into a
// phishing warning. This gate cannot override any independent finding.
const secret = new RegExp(SECRET_SOURCE, 'i');
const risk = /\b(?:account|mailbox|login|log[ -]?in|sign[ -]?in|security|credentials?|codes?|pins?|bank\w*|card\w*|payment\w*|pay|paid|money|cash|fee\w*|funds?|transfer\w*|deposit\w*|prize\w*|lottery|winner|won|claim\w*|reward\w*|free|profit\w*|investment\w*|earn\w*|loan\w*|credit\w*|debt\w*|offer\w*|discount\w*|sale\w*|buy|purchase\w*|order\w*|crypto\w*|bitcoin|gift\w*|job\w*|employment|recruit\w*|opportunit\w*|scholarship\w*|admission\w*|urgent\w*|immediate\w*|expire\w*|suspend\w*|lock\w*|deactivat\w*|terminat\w*|unusual|unauthori[sz]ed|verif\w*|validat\w*|confirm\w*|download\w*|install\w*|macros?|execut\w*|attachment\w*|attached|qr|scan|identity|passport|aadhaar|aadhar|dob|confidential|secret\w*|private|contact|reply|respond|call|phone|whatsapp|telegram|favo[u]?r|help|assist\w*|support|except|unless|instead|ignore|bypass|must|required|please|kindly)\b/i;
const reference = /https?:|hxxps?:|www\.|@|\b[a-z0-9-]+\.(?:com|org|net|edu|in|io|xyz|test)\b|\b(?:dot|link|website|portal)\b|\d{3}|[$€£₹]/i;
const address = '[A-Za-z0-9_.+-]+@[A-Za-z0-9.-]+';
const host = '[A-Za-z0-9.-]+';
// Whole-body grammar for a retry notice, not a subject/sender-name allowlist.
// Appended requests and links cannot match it.
const retryNotice = new RegExp('^This is the Postfix program at host '+host+'\\.\\s*'+
  '#+\\s*# THIS IS A WARNING ONLY\\.\\s+YOU DO NOT NEED TO RESEND YOUR MESSAGE\\. #\\s*#+\\s*'+
  'Your message could not be delivered for [0-9]+(?:\\.[0-9]+)? hours?\\.\\s*'+
  'It will be retried until it is [0-9]+(?:\\.[0-9]+)? days? old\\.\\s*'+
  'For further assistance, please send mail to <postmaster>\\s*The Postfix program\\s*'+
  '<'+address+'>: connect to '+host+'\\[[0-9a-fA-F:.]+\\]: Operation\\s+timed out\\s*$', 'i');

export function assessModelSupport({text='',subject='',links=[],attachmentCount=0,truncated=false,requestAudit,quoteGuard}={}) {
  const combined = (subject+'\n'+text).trim();
  const reasons = [];
  const tokenCount = (combined.match(/\b[A-Za-z]+(?:'[A-Za-z]+)?\b/g)||[]).length;
  const deliveryNotice = !subject.trim() && retryNotice.test(text.trim());
  if (links.length || attachmentCount || truncated) reasons.push('external-or-incomplete-evidence');
  if (requestAudit?.counts?.request || requestAudit?.counts?.context || quoteGuard?.activeRequests || quoteGuard?.uncertain) reasons.push('request-or-unresolved-quote');
  if (!deliveryNotice) {
    if (tokenCount < 15 || tokenCount > 120 || /[^\x00-\x7f]/.test(combined)) reasons.push('outside-short-English-scope');
    if (secret.test(combined) || risk.test(combined) || reference.test(combined)) reasons.push('supporting-risk-or-destination-cue');
    if (instructionSpans(combined).length) reasons.push('independent-instruction');
  }
  return {version:'1.0',eligible:reasons.length===0,kind:deliveryNotice?'delivery-retry-notice':'short-text-without-supporting-risk',tokenCount,reasons,modelAlertDowngraded:false};
}

export function isPlaceholderCommand(href, text) {
  // Only literal dummy credentials in an entire command line qualify. All
  // other URL checks, and every instruction in surrounding text, remain live.
  try {
    const u = new URL(href);
    if (u.username !== 'username' || u.password !== 'password') return false;
    return String(text).split(/[\r\n]+/).some(line => {
      const match = line.trim().match(/^(?:wget|curl)\s+(?:(?:--[a-z-]+|-[A-Za-z]+)\s+)*(https?:\/\/\S+)$/);
      return match?.[1] === href;
    });
  } catch { return false; }
}
