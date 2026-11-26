"""Build v2 archives only after checking the saved verification hashes."""
import hashlib,json
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
unit=json.loads((root/'evidence/unit-tests.json').read_text())
assert unit['passed']==51 and unit['failed']==0 and unit['exitCode']==0
for rel,h in unit['hashes'].items():assert sha(root/rel)==h, 'Stale tests: '+rel
evaluation=json.loads((root/'evidence/public-email-evaluation.json').read_text())
for rel,h in evaluation['hashes'].items():assert sha(root/rel)==h, 'Stale benchmark: '+rel
assert sha(root/'data/public-email/test.json')==evaluation['testSha256']
ext=[p for p in (root/'extension').rglob('*') if p.is_file()]
files=ext[:]
for folder in ['tests','licenses']:
    files += [p for p in (root/folder).rglob('*') if p.is_file()]
files += list((root/'data').glob('*.json'))
files += [root/p for p in [
'README.md','package.json','requirements-dev.txt','THIRD_PARTY_NOTICES.md','START_MAILGUARD_DEMO.cmd',
'docs/ALERT_CALIBRATION.md','docs/DATASET_CARD.md','docs/ENGINEERING_DESIGN.md','docs/BENCHMARK_RESULTS.md',
'scripts/diagnose_alerts.mjs','scripts/train_public_email.py','scripts/evaluate_public_email.mjs','scripts/run-tests.mjs',
'scripts/demo-server.mjs','scripts/package-v2.1.py',
'demo/mail.html','demo/mail.css','demo/mail.js','demo/cases.js','docs/LOCAL_MAILBOX_DEMO.md','demo/collector-check.html','demo/collector-check.js',
'evidence/public-email-evaluation-v2.0.json','evidence/alert-diagnosis-validation.json','evidence/public-email-validation-v2.1.json','evidence/mailguard-v2.1-browser-results.json','evidence/mailguard-v2.1-http-context.jpg','evidence/mailguard-v2.1-secret-warning.jpg','evidence/model-training.json','evidence/public-email-evaluation.json','evidence/unit-tests.json','evidence/unit-tests.txt',
'evidence/mailguard-v2-browser.txt','evidence/mailguard-v2-stress-test.jpg']]
files += list((root/'evidence').glob('gmail-lab-*'))
lab=json.loads((root/'evidence/gmail-lab-source-hashes.json').read_text())
for rel,h in lab['hashes'].items():assert sha(root/rel)==h, 'Stale mailbox evidence: '+rel
out=root/'dist';out.mkdir(exist_ok=True)
records=[]
for name,items in [('B4_MailGuard_v2.1_Extension.zip',ext+[p for p in (root/'licenses').rglob('*') if p.is_file()]),
                   ('B4_MailGuard_v2.1_Engineering_Project.zip',files)]:
    dest=out/name
    with ZipFile(dest,'w',ZIP_DEFLATED) as z:
        for p in sorted(set(items)):
            assert p.is_file(),str(p)
            z.write(p,p.relative_to(root).as_posix())
    with ZipFile(dest) as z:assert z.testzip() is None
    records.append({'name':name,'bytes':dest.stat().st_size,'sha256':sha(dest)})
(out/'MailGuard_v2.1_packages.json').write_text(json.dumps(records,indent=2))
print(json.dumps(records,indent=2))
