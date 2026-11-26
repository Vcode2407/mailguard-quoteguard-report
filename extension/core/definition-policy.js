// A complete-clause grammar, never a keyword allowlist or a claim of safety.
// Unsupported wording remains with the model. Independent findings always win.
const definition=/^(?:a |an |the )?(?:passphrase|password|otp|one-time password|authentication code|verification code) is (?:a |an )?(?:(?:long|temporary|single-use|secret|one-time|random|short) )?(?:password|phrase|code|sequence of characters|security credential)[.!]?$/i;
const lesson=/^(?:(?:the|our|this) )?(?:training session|lesson|lecture|chapter|class|seminar) (?:covers|explains|describes|discusses) (?:cryptography|password security|authentication|account security|security terminology)[.!]?$/i;
const routine=/^(?:(?:the|this) (?:invitation|message|email|notice) (?:says|reads) ["“])?(?:please )?(?:send|share|forward) (?:the )?(?:meeting minutes|meeting agenda|meeting notes)[.!]?["”]?[.!]?$/i;
const privacy=/^(?:your|the) (?:password|passphrase|authentication code) (?:remains|stays|is) private[.!]?$/i;
const neutralSubject=/^(?:security terminology|security lesson|meeting follow-up|meeting notes)[.!]?$/i;
export function assessDefinition({text='',subject='',links=[],requestAudit,truncated=false,attachmentCount=0}={}){
  const clauses=text.trim().split(/(?<=[.!?;])[\"”’']*\s+|[\r\n]+/).map(s=>s.trim()).filter(Boolean);
  const reasons=[];
  const kind=clauses.some(s=>definition.test(s))?'definition':clauses.some(s=>routine.test(s))&&clauses.some(s=>privacy.test(s))?'separate-routine-request':null;
  if(!clauses.length||clauses.length>4||!kind)reasons.push('no-bounded-context');
  if(clauses.some(s=>kind==='definition'?(!definition.test(s)&&!lesson.test(s)):(!routine.test(s)&&!privacy.test(s))))reasons.push('unrecognised-clause');
  if(subject.trim()&&!neutralSubject.test(subject.trim()))reasons.push('unrecognised-subject');
  if(links.length||attachmentCount||truncated)reasons.push('external-or-incomplete-evidence');
  if(requestAudit?.counts?.request||requestAudit?.counts?.context)reasons.push('request-evidence');
  return {version:'1.0',kind,eligible:!reasons.length,reasons,modelAlertDowngraded:false,limitation:'Only complete English definitions and neutral lesson clauses. Not a semantic classifier or authentication check.'};
}
