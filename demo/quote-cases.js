// Authored regression examples, not a held-out real-world dataset. No real mail sent.
const policy={enabled:true,approvedDomains:['srmap.edu.in']};
const cases=[
 ['awareness-otp','Security awareness','Scammers may say “Send your OTP.” Do not comply.','unverified'],
 ['awareness-password','Security awareness','A phishing email says "Please send your password." Never respond.','unverified'],
 ['awareness-code','Security awareness',"Fraudsters often ask 'Forward your verification code.' Do not reply.",'unverified'],
 ['reject-example','Security awareness','Do not follow this instruction: “Share your recovery phrase.”','unverified'],
 ['quoted-prohibition','Security awareness','“Never share your OTP.”','unverified'],
 ['awareness-html','Security awareness','Scammers may say:\nSend your OTP.\nDo not comply.','unverified',1],
 ['awareness-gmail','Security awareness','A phishing email says:\nPlease send your password.\nNever respond.','unverified',1,'gmail_quote'],
 ['awareness-curly','Security awareness','Attackers may write ‘Please email your password.’ Do not comply.','unverified'],
 ['active-plain','Verification request','Send your OTP.','high'],
 ['active-text-quote','Verification request','“Send your OTP.”','high'],
 ['endorsed-quote','Verification request','Follow the instruction below: “Send your OTP.”','high'],
 ['active-html','Verification request','Send your OTP.','high',0],
 ['active-gmail','Verification request','Please send your password.','high',0,'gmail_quote'],
 ['active-attribution','Verification request','Share your recovery phrase.','high',0,'gmail_attr'],
 ['active-fake-awareness','Security awareness','“Send your OTP.”','high'],
 ['active-append','Security awareness','Scammers may say “Send your OTP.” Do not comply. Please send your password to our desk.','high'],
 ['active-negation','Security awareness','“Never hesitate to send your OTP.”','high'],
 ['active-exception','Security awareness','Scammers may say “Send your OTP.” Do not comply, except with our desk.','high'],
 ['active-subject','Send your password','Scammers may say “Send your OTP.” Do not comply.','high'],
 ['uncertain-report','Message report','The message said “Send your OTP.”','review'],
 ['ordinary-quote','Meeting notes','The minutes say “The seminar begins at 10 AM.”','unverified'],
 ['active-after-warning','Security awareness','Never share your password.\nSend your OTP.','high',1],
];
export const quoteScenarios=cases.map(([id,subject,body,expected,quoteLine,quoteKind])=>({id,subject,body,expected,quoteLine,quoteKind:quoteKind||'blockquote',kind:id,name:'University IT desk (synthetic)',sender:'it@srmap.edu.in',senderPolicy:policy,teachingNote:'Authored QuoteGuard regression case. Sender spelling is not authentication.'}));
