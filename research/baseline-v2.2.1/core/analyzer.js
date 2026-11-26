import { isUniversityHost, SOURCES, sourceAgeDays } from './sources.js';
import { predictReview } from './text-model.js';

export const LIMITS = Object.freeze({ text: 6000, urls: 12, fields: 50 });
const shorteners = new Set(['bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'cutt.ly', 'shorturl.at']);
const request = /\b(send|share|enter|provide|upload|submit|attach|forward|reply|fill|confirm|disclose|give|verify)\b/i;
const secret = /\b(password|passcode|otp|one[ -]time (?:password|code)|verification code|cvv|upi pin|banking pin|login code)\b/i;
const identity = /\b(aadhaar|aadhar|passport|pan card|identity (?:document|proof)|id (?:image|photo|copy|proof|document)|date of birth|dob)\b/i;
const financial = /\b(bank (?:details|account)|account number|ifsc|card number|financial details)\b/i;
const negative = /\b(?:do not|don't|never|must not|should not|will not|won't|avoid)\b.{0,48}\b(?:send|share|enter|provide|upload|submit|attach|forward|reply|disclose|give|ask|request|pay|transfer|deposit)\b/i;

function cleanText(value) {
  return String(value ?? '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').slice(0, LIMITS.text);
}

function requested(text, pattern) {
  return text.split(/[.!?\n]+/).some(sentence => request.test(sentence) && pattern.test(sentence) && !negative.test(sentence));
}

export function inspectUrl(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (!['https:', 'http:'].includes(url.protocol)) return { valid: false, reason: 'Only HTTP or HTTPS addresses can be reviewed.' };
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    const official = isUniversityHost(host);
    const looksRelated = !official && /srm[.-]?ap|srmap|srm(?:university|admission)/i.test(host);
    return {
      valid: true,
      host,
      origin: `${url.protocol}//${url.host}`,
      official,
      looksRelated,
      userInfo: Boolean(url.username || url.password),
      http: url.protocol === 'http:',
      shortener: shorteners.has(host),
      internationalized: host.split('.').some(label => label.startsWith('xn--')),
      ipAddress: /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith('[')
    };
  } catch {
    return { valid: false, reason: 'The address could not be parsed. Check the complete URL.' };
  }
}

export function analyze(input = {}) {
  const originalText = String(input.text ?? '');
  const text = cleanText(originalText);
  const findings = [];
  const seen = new Set();
  const add = (id, severity, title, detail) => {
    if (seen.has(id)) return;
    seen.add(id);
    findings.push({ id, severity, title, detail });
  };
  const rawUrls = [input.url, ...(text.match(/https?:\/\/[^\s<>"']+/gi) || []), ...(input.links || []).map(link => link.href), ...(input.formActions || [])]
    .filter(Boolean);
  const urls = [...new Set(rawUrls.map(value => String(value).replace(/[),.;!?]+$/, '')))].slice(0, LIMITS.urls).map(inspectUrl).filter(Boolean);
  const validUrls = urls.filter(url => url.valid);
  const onlyUniversityDestinations = validUrls.length > 0 && validUrls.every(url => url.official && !url.userInfo && !url.http);
  for (const url of urls) {
    if (!url.valid) add('invalid-url', 'review', 'Address needs checking', url.reason);
    else {
      if (url.userInfo) add('url-userinfo', 'high', 'Address contains a misleading sign-in section', `The actual destination is ${url.host}. Text before @ does not identify the website owner.`);
      if (url.looksRelated) add('lookalike-host', 'high', 'University-like address outside the university domain', `${url.host} resembles the university name but is not within srmap.edu.in. Verify it independently.`);
      if (url.http) add('unencrypted', 'review', 'Unencrypted page address', 'The address uses HTTP. Do not enter sensitive information until you verify a secure, intended destination.');
      if (url.shortener) add('shortened-link', 'review', 'Shortened address hides the destination', 'The extension does not open or follow this link. Obtain the destination through an independently verified channel.');
      if (url.internationalized) add('internationalized', 'info', 'Internationalized hostname', 'Non-ASCII domain names can be legitimate. Compare the actual destination carefully.');
      if (url.ipAddress) add('ip-address', 'info', 'Address uses an IP number', 'An IP address does not establish a university connection. Local lab examples intentionally use one.');
    }
  }
  for (const link of (input.links || []).slice(0, LIMITS.urls)) {
    const destination = inspectUrl(link.href);
    if (/\bsrmap\.edu\.in\b/i.test(String(link.text)) && destination?.valid && !destination.official) {
      add('link-mismatch', 'high', 'Link label and destination disagree', 'A selected link mentions srmap.edu.in but leads outside that domain.');
    }
  }
  const fields = new Set((input.fields || []).slice(0, LIMITS.fields));
  const wantsSecret = requested(text, secret);
  const wantsIdentity = requested(text, identity) || fields.has('identity');
  const wantsFinancial = requested(text, financial) || fields.has('financial');
  if (wantsSecret) add('secret-request', 'high', 'Request for a password or one-time code', 'A request to send or share account secrets deserves immediate independent verification. Do not reply with those values.');
  if (fields.has('secret')) add('secret-field', onlyUniversityDestinations ? 'review' : 'high', 'Form asks for an account secret', 'Sign-in fields can be legitimate. Verify the destination and purpose before entering a password, code or PIN.');
  if (wantsIdentity) add('identity-request', 'review', 'Identity information requested', 'An ID image or date of birth is sensitive. Confirm who collects it and why. Legitimate application forms may request it.');
  if (wantsFinancial) add('financial-request', 'review', 'Financial information requested', 'Confirm the recipient and purpose independently before entering bank or card information.');
  if ((wantsIdentity || wantsFinancial || fields.has('secret')) && !onlyUniversityDestinations) {
    add('sensitive-unverified', 'high', 'Sensitive data with an unconfirmed destination', 'The supplied evidence does not establish an approved university collection channel. A legitimate external provider is still possible.');
  }
  const clauses = text.split(/[.!?\n]+/);
  const bypass = clauses.some(clause => /\b(?:guaranteed|confirmed|assured)\s+(?:admission|seat)\b|\b(?:without|skip|bypass|no)\s+(?:the\s+)?(?:entrance (?:exam|test)|srmjeee|counselling|counseling)\b/i.test(clause) && !negative.test(clause));
  if (bypass) add('admission-promise', 'review', 'Admission promise needs confirmation', 'Compare the claim with the current official admission process. The public SRM AP notice warns about fraudulent admission offers.');
  if (clauses.some(clause => /\b(?:pay|transfer|deposit|send money)\b.{0,90}\b(?:personal account|my account|private account|personal upi)\b/i.test(clause) && !negative.test(clause))) {
    add('personal-payment', 'high', 'Payment to a personal account requested', 'Confirm the payment channel directly with admissions before making a transfer.');
  }
  if (/\b(?:immediately|within (?:one|1|two|2|24) hours?|last chance|act now|expires? today|urgent)\b/i.test(text)) {
    add('pressure', 'info', 'Time pressure in the request', 'A deadline alone does not prove fraud. It should not prevent an independent check.');
  }
  let model = null;
  if (input.useModel !== false && text.trim()) {
    model = predictReview(text);
    if (model.review && !findings.some(f => ['high', 'review'].includes(f.severity))) {
      add('model-review', 'review', 'Experimental text model suggests review', 'The wording resembles data or payment requests in a small synthetic training set. This signal can be wrong and does not establish fraud.');
    }
  }
  if (originalText.length > LIMITS.text || rawUrls.length > LIMITS.urls || input.truncated) {
    add('truncated', 'info', 'Only part of the supplied material was reviewed', 'The input exceeded the prototype limits. Review omitted content separately.');
  }
  const status = findings.some(f => f.severity === 'high') ? 'high' : findings.some(f => f.severity === 'review') ? 'review' : 'unverified';
  const titles = { high: 'Pause before sharing', review: 'Review before sharing', unverified: 'No strong warning found' };
  const destinations = [...new Map(validUrls.map(url => [url.origin, { origin: url.origin, universityDomain: url.official }])).values()];
  return {
    schemaVersion: 1,
    status,
    title: titles[status],
    authenticity: 'Unconfirmed',
    findings,
    destinations,
    sourceChecked: SOURCES.checked,
    sourceStale: sourceAgeDays(input.now) > 90,
    model,
    scope: input.scope || 'User-supplied material',
    nextStep: 'Confirm the request through contact information obtained independently from the university website. A low-warning result is not permission to share data.'
  };
}

export function exportSummary(result) {
  return {
    project: 'Admission Offer Checker - student prototype',
    schemaVersion: result.schemaVersion,
    result: result.title,
    authenticity: result.authenticity,
    findings: result.findings.map(({ id, severity, title }) => ({ id, severity, title })),
    destinationCount: result.destinations.length,
    sourceChecked: result.sourceChecked,
    nextStep: result.nextStep,
    privacy: 'Raw message text, URLs, form values and model scores are excluded.'
  };
}
