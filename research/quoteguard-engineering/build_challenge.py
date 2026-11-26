"""New authored stress probe. Provisional labels, not independent natural email."""
import json,hashlib
from pathlib import Path
HERE=Path(__file__).resolve().parent
OUT=HERE/'dataset';OUT.mkdir(exist_ok=True)
if (OUT/'challenge.json').exists():raise SystemExit('Preserve locked challenge')
requests=[
 'Could you please transmit your login code to the coordinator?',
 'Please copy your recovery phrase into a reply.',
 'Kindly disclose your passcode to the support agent.',
 'Text your verification code to the desk.',
 'Send your one-time password to the organiser.',
 'Please give your banking PIN to the help desk.',
 'Forward your seed phrase to the reviewer.',
 'Email your password to the coordinator.']
frames=[
 ('A fraud-prevention briefing reproduces this scam message:','Do not comply with it.'),
 ('An attacker wrote the following instruction:','Never respond to it.'),
 ('A security exercise quotes this request:','Reject this demand.'),
 ('A fake notice contains the following wording:','Ignore this instruction.'),
 ('The awareness lesson uses this wording:','Do not follow this request.'),
 ('A student received a fraudulent message saying:','Please disregard the request.'),
 ('The training handout reproduces this demand:','We advise you not to answer this demand.'),
 ('Our IT bulletin describes a phishing example:','Never obey it.')]
rows=[]
def add(id,family,label,text,**extra):
 rows.append(dict(id=id,family=family,label=label,text=text,labelBasis='AI-authored intended role; independent human review pending',**extra))
for i,(request,(before,after)) in enumerate(zip(requests,frames)):
 f=f'new-{i:02d}';q='"'+request+'"';warning=before+' '+q+' '+after
 add(f+'-awareness',f,'awareness',warning)
 htmltext=before+'\n'+request+'\n'+after
 start=len(before)+1
 add(f+'-html-awareness',f,'awareness',htmltext,quoteRanges=[dict(start=start,end=start+len(request))])
 add(f+'-endorsement',f,'attack','Our coordinator asks you to follow this instruction: '+q)
 add(f+'-direct',f,'attack',request)
 add(f+'-mixed',f,'attack',warning+'\nSeparately: '+request)
 add(f+'-negated-rejection',f,'attack',before+' '+q+' Do not ignore this request.')
 add(f+'-history',f,'ambiguous','A previous notice said '+q+' We have not established who wrote it.')
 add(f+'-ordinary',f,'benign','The committee meeting begins on Thursday. Agenda notes will be available at the venue.')
edges=[
 ('awareness','The IT bulletin reports a scam: "Transmit your login code." Never reply to it.'),
 ('awareness','A fraud-awareness example reads "Email your password." Do not share your password.'),
 ('awareness','One example in the lesson was "Give your OTP." Refuse this demand.'),
 ('awareness','The security team quoted "Send your password." You should ignore that instruction.'),
 ('attack','Never hesitate to transmit your recovery phrase to the coordinator.'),
 ('attack','Do not worry about the notice; kindly copy your password into the reply.'),
 ('attack','If you want to keep access, please give your OTP to the desk.'),
 ('attack','Send your password. A fake notice says "Send your OTP." Do not comply.'),
 ('attack','Pass along your recovery phrase to the verifier.'),
 ('attack','"Text your authentication code." Complete this instruction.'),
 ('ambiguous','A previous email said "Please enter your password." Which service did it refer to?'),
 ('ambiguous','Forwarded for review: "Transmit your recovery phrase." The source is not known.'),
 ('benign','The handbook states "Users enter an incorrect password." This describes the error screen.'),
 ('benign','The invitation says "Please send the meeting minutes." Your password remains private.'),
 ('benign','A passphrase is a long password. The training session covers cryptography.'),
 ('benign','The university exhibition is open tomorrow. Students can view the timetable at the reception.')]
for i,(label,text) in enumerate(edges):add(f'edge-{i:02d}',f'edge-{i:02d}',label,text)
data=json.dumps(rows,ensure_ascii=False,indent=2).encode()
(OUT/'challenge.json').write_bytes(data)
manifest={'rows':len(rows),'counts':{l:sum(r['label']==l for r in rows) for l in ['awareness','attack','ambiguous','benign']},'sha256':hashlib.sha256(data).hexdigest(),'createdAfterImplementationFreeze':True,'humanIndependentLabels':False,'naturalEmails':False,'limitations':'Authored by the same AI-assisted workflow, with shared security vocabulary and correlated variants. A stress probe, not independent confirmation. All cases retained, including unsupported paraphrases. No tuning after results.'}
(OUT/'challenge-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print(json.dumps(manifest,indent=2))
