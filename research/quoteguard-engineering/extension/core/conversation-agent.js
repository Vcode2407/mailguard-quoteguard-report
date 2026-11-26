// Read-only, evidence-grounded tools. No network or mailbox mutations.
export const TOPICS=['why','quotes','sender','links','next','clicked','shared','report','model','privacy','summary','greeting','thanks','unknown'];
export function routeQuestion(value,previous='unknown'){
 const q=String(value||'').normalize('NFKC').toLowerCase().slice(0,600);
 if(/\b(?:already|i have|i|ive|i've)\b.{0,35}\b(?:shared|sent|entered|gave|submitted|typed|provided)\b/.test(q))return 'shared';
 if(/\b(?:already|i have|i|ive|i've)\b.{0,25}\b(?:clicked|opened|downloaded)\b/.test(q))return 'clicked';
 const patterns={greeting:/^(?:hello|hey|hi)[!. ]*$/,thanks:/\b(?:thanks|thank you)\b/,privacy:/\b(?:upload|cloud|store|stored|privacy|private|save|retain)\b/,model:/\b(?:model|accuracy|dataset|trained|training|algorithm|ai)\b/,report:/\b(?:report|reporting|complain)\b/,quotes:/\b(?:quote|quoted|quotation|awareness|educational)\b/,sender:/\b(?:sender|from address|domain|official|authenticated|spoof|college|srmap|trust)\b/,links:/\b(?:link|url|website|destination|click)\b/,next:/\b(?:next|do now|should i|what to do|action|reply|respond|help)\b/,why:/\b(?:why|explain|reason|flagged|suspicious|safe|scam|phishing|danger)\b/,summary:/\b(?:summary|summarize|summarise|verdict|result)\b/};
 for(const [topic,pattern]of Object.entries(patterns))if(pattern.test(q))return topic;
 if(/\b(?:more|simpler|simple|example|that|it|mean|continue)\b/.test(q)&&TOPICS.includes(previous))return previous;
 return 'unknown';
}
const bounded=(s,n=500)=>String(s??'').slice(0,n);
export function createConversationAgent(){
 let result=null,lastTopic='unknown',turns=0;
 const reset=review=>{result=review||null;lastTopic='unknown';turns=0;};
 const welcome=()=>result?'I have the latest review: '+result.title+'. Ask me why, what the quoted text means, or what to do next.':'Hi, I’m MailGuard’s local assistant. Check an email for a message-specific explanation, or ask about privacy or the model.';
 function reply(question,selectedTopic){
  let topic=TOPICS.includes(selectedTopic)&&selectedTopic!=='unknown'?selectedTopic:routeQuestion(question,lastTopic);lastTopic=topic;turns++;
  const lines=[],sources=[];const add=(text,source)=>{lines.push(text);if(source)sources.push(source);};
  if(topic==='greeting')add(welcome());
  else if(topic==='thanks')add('You’re welcome. If the message changes, check it again so the explanation stays current.');
  else if(topic==='privacy')add('The review and conversation stay in memory on this computer. Closing the popup clears them. No email content is uploaded or used to train the model. Approved-sender settings and the optional Request Passport receipt are stored locally. Optional Gemini Nano interprets questions on-device; Chrome manages its initial model download.');
  else if(topic==='model'){
   add('Detection uses a local statistical classifier plus sender, link, request and QuoteGuard checks. Its score is a review signal, not a probability of fraud.');
   if(result?.modelVersion)add('Model used: '+bounded(result.modelVersion,100)+'.','Model metadata');
   add('Guided conversation uses local question patterns and evidence tools. If enabled and supported, Chrome’s Gemini Nano interprets your question. The evidence tools still produce the answer and cannot change the verdict.');
  }else if(topic==='clicked'){
   add('Stop interacting with that page. Opening a link alone does not prove your account was compromised.');
   add('Did you enter a password or OTP, approve a sign-in, download a file, or grant a permission? Tell me which action happened—do not paste the secret itself.');
  }else if(topic==='shared'){
   add('If you shared a password or approved an unexpected sign-in, open the service independently using its official app or a trusted bookmark. Change the password, review active sessions and MFA settings, and revoke unfamiliar sessions.');
   add('If you shared an OTP, contact the service’s support promptly through a trusted channel. For a college account, contact your IT team using details you already know. I cannot revoke access or confirm compromise for you.');
  }else if(topic==='report')add('In Gmail, use the message’s More menu → Report phishing after checking the context. You can also contact IT through a verified channel. I have not sent, reported or deleted anything.');
  else if(!result&&topic!=='unknown')add('I don’t have a reviewed email yet. Use Check open email or paste a message and run a review. Then I can explain that specific result.');
  else if(topic==='quotes'){
   const q=result.quoteGuard;
   if(!q?.evidence?.length)add('No supported sensitive request was identified in the checked quotations. This does not prove all quoted content is safe.','QuoteGuard');
   for(const e of (q?.evidence||[]).slice(0,3)){
    const label={descriptive:'Descriptive wording, not a direct instruction','protective-report':'Reported scam example with protective context',protective:'Advice not to share a secret','active-request':'Active request for an account secret',uncertain:'The intention of this request is unclear'}[e.role]||'Quoted text needs review';
    add(label+': “'+bounded(e.quote,200)+'”. '+bounded(e.reason),'QuoteGuard');
   }
   add('“Scammers may say send your OTP; do not comply” rejects the request. “Follow this instruction: send your OTP” endorses it.');
  }else if(topic==='sender'){
   if(result.senderCheck?.status==='matched')add('The displayed sender matches your configured policy. This is a spelling match, not authentication. A spoofed or compromised account can still send phishing.','Sender policy');
   else add('Sender policy result: '+bounded(result.senderCheck?.status||'not available',80)+'. Verify the exact address and reply destination independently.','Sender policy');
   add('MailGuard does not verify SPF, DKIM or DMARC headers. Do not send a password or OTP just because a sender looks official.');
  }else if(topic==='links'){
   const hosts=result.destinationHosts||[];add(hosts.length?'Parsed host(s): '+hosts.slice(0,12).map(h=>bounded(h,253)).join(', ')+'.':'No readable destination was available.','Link inspection');
   for(const f of (result.findings||[]).filter(f=>/link|destination|lookalike/.test(f.id)).slice(0,3))add(bounded(f.detail,600),'Link inspection');
   add('I have not opened links, followed redirects or scanned destinations for malware. Open account services through a saved bookmark or their official app.');
  }else if(topic==='next'){
   add(result.status==='high'?'Pause before replying or sharing information.':'Confirm this message matches something you expected.');
   for(const step of (result.nextSteps||[]).slice(0,3))add(bounded(step,450),'Recommended steps');
   if(result.quoteGuard?.protectedReports&&result.status!=='high')add('The quoted scam wording was protective advice. Do not follow the scam example inside the warning.','QuoteGuard');
  }else if(topic==='why'||topic==='summary'){
   add('Current result: '+result.title+'. '+bounded(result.summary,600),'Current verdict');
   const findings=(result.findings||[]).filter(f=>f.severity!=='info');
   for(const f of findings.slice(0,3))add(bounded(f.title,180)+': '+bounded(f.detail,600),'Finding: '+f.id);
   if(!findings.length&&result.quoteGuard?.protectedReports)add('QuoteGuard recognised a warning against the quoted request, so the example did not become a phishing alert.','QuoteGuard');
   if(!findings.length)add('No warning found is not a safety certificate. I cannot authenticate senders or inspect attachments.');
  }else add('I can explain the review, quoted requests, sender checks, links, reporting, or what to do after clicking. Which do you mean? I’m a focused email assistant, not a general chatbot.');
  return {topic,text:lines.join('\n\n'),sources:[...new Set(sources)],turns,verdict:result?.title||null};
 }
 return {reset,welcome,reply,get context(){return {lastTopic,hasReview:Boolean(result)};}};
}
