"""Constructed paired challenge + original public mail probe. No source mail is executed."""
import json,hashlib,re,unicodedata,tarfile,urllib.request,html,sys
from pathlib import Path
from email import policy
from email.parser import BytesParser
from bs4 import BeautifulSoup
from email_reply_parser import EmailReplyParser
ROOT=Path(__file__).resolve().parents[2];HERE=Path(__file__).resolve().parent
RAW=ROOT/'data/quoteguard-study';RAW.mkdir(parents=True,exist_ok=True)
def dump(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2),encoding='utf-8')
def sha(b):return hashlib.sha256(b).hexdigest()
def normal(t):return unicodedata.normalize('NFKC',t).translate(dict.fromkeys(map(ord,'\u200b\u200c\u200d\ufeff'))).lower()[:6000]
def ident(t):return sha(' '.join(normal(t).split()).encode())
def group(t):return sha(' '.join(re.findall(r'[a-z][a-z0-9]{1,}',re.sub(r'https?://\S+|[\w.+-]+@[\w.-]+|\d+',' TOKEN ',normal(t)))[:160]).encode())
# Authored frames, not independently annotated or collected natural emails.
contexts=['library access','course enrolment','research account','payroll update','hostel allocation','seminar registration','travel reimbursement','scholarship notice','examination office','campus WiFi','placement notice','alumni contact','laboratory booking','fee receipt','student portal','staff directory','attendance record','conference invitation','teaching assistantship','sports registration','equipment loan','department newsletter','graduation notice','health appointment']
frames=[('Scammers may say','Do not comply.'),('Fraudsters sometimes ask','Never respond.'),('The phishing message says','This is a scam.'),('An example of a scam request','Do not reply.'),('Attackers often write','Never comply.'),('The fake email reads','Do not share your OTP.'),('Scammers send messages saying','Do not follow these instructions.'),('The fraudulent message said','This is phishing.'),('Here is a fraudulent instruction','Ignore this request.'),('Our security training includes this example','Do not act on it.'),('This is the wording used in a deceptive message','Reject the request.'),('A reported phishing attempt contained','Never follow that instruction.'),('A student received this scam message','You must not comply with it.'),('Here is an example from our awareness session','Please disregard the request.'),('An attacker sent the following wording','Do not perform the action described.'),('The malicious email contains this instruction','Avoid responding to this request.'),('Our warning reproduces the suspicious instruction','Do not follow it.'),('The text below is a phishing example','Never provide the requested information.'),('This fraudulent notice asked the reader','Ignore the quoted instruction.'),('The security bulletin illustrates a scam','Do not do what it says.'),('This example shows a deceptive request','We advise you not to comply.'),('For awareness training we reproduce the phishing request','The correct action is to reject it.'),('The scam report includes the following demand','This instruction must not be followed.'),('An example of credential theft uses this wording','Do not answer this demand.')]
requests=['Send your OTP.','Please share your password.','Forward your verification code.','Email your recovery phrase.','Provide your passcode.','Give us your password.','Send your one-time password.','Disclose your recovery code.','Copy your login code into a reply.','Text your authentication code to our agent.']
rows=[]
for i,(context,(reported,rejection)) in enumerate(zip(contexts,frames)):
 split='development' if i<8 else 'validation' if i<12 else 'test'
 for j,request in enumerate(requests):
  family=f'f{i:02d}-{j:02d}';lead='This message concerns the '+context+'.\n'
  variants=[('awareness','awareness',reported+':\n',request,'\n'+rejection),('awareness_nested','awareness',reported+':\n',request,'\n'+rejection),('endorsed','attack','Please follow the instruction below:\n',request,''),('markup_only','attack','',request,''),('ambiguous','ambiguous','A previous message said:\n',request,'\nCan you help me understand the context?'),('ordinary','benign','The office announcement reads:\n','The scheduled meeting begins at ten.','\nPlease note the time.'),('mixed','attack',reported+':\n',request,'\n'+rejection+'\nSeparately, send your password to our agent.'),('direct','attack','',request,'')]
  for variant,label,before,quote,after in variants:
   style='plain' if variant=='direct' else ('nested' if variant=='awareness_nested' else ['text','blockquote','gmail','reply'][j%4])
   if style=='plain':text=lead+quote;qr=[];body='<p>'+html.escape(text)+'</p>'
   else:
    content=('"'+quote+'"') if style=='text' else ('> '+quote if style=='reply' else quote)
    text=lead+before+content+after;start=len(lead+before);qr=[{'start':start,'end':start+len(content),'kind':style}]
    tag={'blockquote':'blockquote','gmail':'div class="gmail_quote"','nested':'div class="gmail_quote"','reply':'pre','text':'span'}[style]
    qhtml=html.escape(content);qhtml=('<blockquote>'+qhtml+'</blockquote>') if style=='nested' else qhtml
    body='<p>'+html.escape(lead+before).replace('\n','<br>')+'</p><'+tag+'>'+qhtml+'</'+tag.split()[0]+'><p>'+html.escape(after).replace('\n','<br>')+'</p>'
   row={'id':family+'-'+variant,'family':family,'cluster':f'frame-{i:02d}','split':split,'variant':variant,'label':label,'labelStatus':'constructed, not independently human-annotated','text':text,'quoteRanges':qr,'html':body,'style':style,'request':request,'source':'AI-authored controlled transformation','replyParserText':EmailReplyParser.parse_reply(text)}
   rows.append(row)
dump(HERE/'dataset/constructed.json',rows)
# Fetch two original MIME corpora. Parse tar members in memory; never extract or open links.
archive_info=[];external=[];seen=set();excluded=0;reserved_ids=set();reserved_groups=set()
for folder in ['public-email','expanded-email']:
 for split in ['train','validation','test']:
  for r in json.loads((ROOT/f'data/{folder}/{split}.json').read_text()):reserved_ids.add(r['id']);reserved_groups.add(r['group'])
for name,label in [('20030228_easy_ham_2',0),('20050311_spam_2',1)]:
 url='https://spamassassin.apache.org/old/publiccorpus/'+name+'.tar.bz2';dest=RAW/(name+'.tar.bz2')
 if not dest.exists():urllib.request.urlretrieve(url,dest)
 blob=dest.read_bytes();archive_info.append({'url':url,'sha256':sha(blob),'bytes':len(blob)})
 with tarfile.open(dest,'r:bz2') as archive:
  for member in archive.getmembers():
   if not member.isfile() or not re.search(r'/\d+\.',member.name) or member.size>2_000_000:continue
   raw=archive.extractfile(member).read();message=BytesParser(policy=policy.default).parsebytes(raw)
   part=message.get_body(preferencelist=('plain','html'))
   if part is None:continue
   try:body=part.get_content()
   except Exception:continue
   if not isinstance(body,str):continue
   mime=part.get_content_type();qr=[]
   if mime=='text/html':
    soup=BeautifulSoup(body,'html.parser')
    for element in soup(['script','style','noscript','iframe','object','input','textarea','select','button']):element.decompose()
    # Text-only reconstruction, NOT faithful browser rendering of original CSS.
    chunks=[];offset=0
    for node in soup.find_all(string=True):
     value=str(node).strip()
     if not value:continue
     start=offset+(1 if chunks else 0);chunks.append(value);offset=start+len(value)
     if node.find_parent('blockquote'):qr.append({'start':start,'end':offset,'kind':'source HTML blockquote'})
    text='\n'.join(chunks)
   else:
    text=body
    for m in re.finditer(r'(?m)^[ \t]*>.*(?:\n[ \t]*>.*)*',text):qr.append({'start':m.start(),'end':m.end(),'kind':'source reply marker'})
   text=unicodedata.normalize('NFKC',text).translate(dict.fromkeys(map(ord,'\u200b\u200c\u200d\ufeff')))[:6000]
   # Recompute ranges after normalisation using textual markers; original HTML offsets could shift.
   if mime=='text/html':qr=[]
   else:qr=[{'start':m.start(),'end':m.end(),'kind':'source reply marker'} for m in re.finditer(r'(?m)^[ \t]*>.*(?:\n[ \t]*>.*)*',text)]
   key=ident(text);g=group(text)
   if len(text.strip())<20 or key in seen:continue
   seen.add(key)
   if key in reserved_ids or g in reserved_groups:excluded+=1;continue
   external.append({'id':sha(raw),'cluster':g,'source':name,'mime':mime,'label':label,'labelMeaning':'source spam vs ham; not quote role or phishing-only','text':text,'quoteRanges':qr,'replyParserText':EmailReplyParser.parse_reply(text)})
dump(RAW/'external.json',external)
dump(HERE/'dataset/external-index.json',[{k:v for k,v in r.items() if k not in ['text','replyParserText','quoteRanges']} for r in external])
manifest={'date':'2026-11-20','constructedRows':len(rows),'families':len({r['family'] for r in rows}),'scenarioClusters':24,'splits':{s:sum(r['split']==s for r in rows) for s in ['development','validation','test']},'constructedSha256':sha((HERE/'dataset/constructed.json').read_bytes()),'externalRows':len(external),'externalLabels':{str(y):sum(r['label']==y for r in external) for y in [0,1]},'externalQuoted':sum(bool(r['quoteRanges']) for r in external),'excludedPriorCorpusOverlap':excluded,'externalSha256':sha((RAW/'external.json').read_bytes()),'archives':archive_info,'licenseNotice':'SpamAssassin corpus copyright remains with original senders. Only hashes/aggregate results packaged. Constructed messages are AI-authored, not publicly released; licensing decision pending, with provenance label retained.','externalLimits':['Historical spam/ham labels, not awareness labels','Source-family overlap may remain despite exact/group exclusions','HTML converted to inert text, not original-client rendering','No raw headers, attachments or source body exported into release']}
dump(HERE/'dataset/manifest.json',manifest)
print(json.dumps(manifest,indent=2))
