"""Package only the verified public-source release and synthetic evidence."""
import hashlib,json
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
unit=json.loads((root/'evidence/unit-tests.json').read_text())
assert unit['passed']==70 and unit['failed']==0 and unit['exitCode']==0
for rel,h in unit['hashes'].items():assert sha(root/rel)==h,'Stale tests: '+rel
benchmark=json.loads((root/'evidence/public-email-evaluation.json').read_text())
for rel,h in benchmark['hashes'].items():assert sha(root/rel)==h,'Stale benchmark: '+rel
assert sha(root/'data/public-email/test.json')==benchmark['testSha256']
lab=json.loads((root/'evidence/realistic-college-results.json').read_text())
assert len(lab['results'])==12 and all(r['match'] is True for r in lab['results'])
assert '12 / 12 labelled scenario checks matched' in (root/'evidence/realistic-college-browser-results.txt').read_text(encoding='utf-8')
awareness=json.loads((root/'evidence/awareness-regression-v2.2.1.json').read_text())
assert len(awareness['results'])==6 and len(awareness['mutations'])==13
assert all(r['actual']==r['expected'] for r in awareness['results']+awareness['mutations'])
for report in [awareness,lab]:
 for rel,h in report['hashes'].items():assert sha(root/rel)==h,'Stale targeted evidence: '+rel
ext=[p for p in (root/'extension').rglob('*') if p.is_file()]
files=ext+[p for folder in ['tests','licenses'] for p in (root/folder).rglob('*') if p.is_file()]
files+=list((root/'data').glob('*.json'))
files+=[root/p for p in [
'demo/college-cases.js','scripts/evaluate_college_demo.mjs','scripts/package-college-demo.py','docs/REALISTIC_COLLEGE_DEMO.md','evidence/realistic-college-results.json','evidence/realistic-college-browser-results.txt','evidence/realistic-college-browser-results.png','evidence/realistic-college-inbox.png','evidence/realistic-college-phishing-explanation.png','README.md','package.json','requirements-dev.txt','THIRD_PARTY_NOTICES.md','START_MAILGUARD_DEMO.cmd',
'docs/SENDER_POLICY_AND_ADVICE.md','docs/LOCAL_MAILBOX_DEMO.md','docs/DATASET_CARD.md','docs/ENGINEERING_DESIGN.md','docs/BENCHMARK_RESULTS.md','docs/ALERT_CALIBRATION.md',
'scripts/train_public_email.py','scripts/train_college_candidate.py','scripts/review_college_samples.mjs','scripts/run-tests.mjs','scripts/evaluate_public_email.mjs','scripts/demo-server.mjs','scripts/package-v2.2.1.py',
'demo/mail.html','demo/mail.css','demo/mail.js','demo/cases.js','demo/collector-check.html','demo/collector-check.js',
'evidence/model-training.json','evidence/public-email-evaluation.json','evidence/unit-tests.json','evidence/unit-tests.txt','evidence/college-adaptation-summary.json',
'evidence/gmail-lab-v2.2.1-results.json','evidence/gmail-lab-v2.2.1-results.png','evidence/gmail-lab-v2.2.1-results.txt','evidence/awareness-v2.2.1-browser.png','evidence/awareness-plus-phishing-v2.2.1-browser.png','evidence/awareness-plus-phishing-v2.2.1-browser.txt','evidence/awareness-regression-v2.2.1.json','evidence/browser-v2.2.1-source-hashes.json']]
for p in files:assert 'private' not in p.relative_to(root).parts
out=root/'dist';out.mkdir(exist_ok=True)
records=[]
for name,items in [('B4_MailGuard_v2.2.1_College_Demo_Extension.zip',ext+[p for p in (root/'licenses').rglob('*') if p.is_file()]),('B4_MailGuard_v2.2.1_College_Demo_Project.zip',files)]:
 dest=out/name
 with ZipFile(dest,'w',ZIP_DEFLATED) as z:
  for p in sorted(set(items)):
   assert p.is_file(),str(p)
   z.write(p,p.relative_to(root).as_posix())
 with ZipFile(dest) as z:
  assert z.testzip() is None
  assert not any(n.startswith('private/') for n in z.namelist())
 records.append({'name':name,'bytes':dest.stat().st_size,'sha256':sha(dest)})
(out/'MailGuard_v2.2.1_college_demo_packages.json').write_text(json.dumps(records,indent=2))
print(json.dumps(records,indent=2))
