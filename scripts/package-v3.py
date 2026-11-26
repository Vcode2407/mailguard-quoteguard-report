"""Package only the saved revision that passed the recorded checks."""
import hashlib,json
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads((root/p).read_text(encoding='utf-8'))
unit=read('evidence/unit-tests.json');chat=read('evidence/assistant-browser.json');quotes=read('evidence/quoteguard-browser.json');college=read('evidence/awareness-regression-v3.0.0.json');public=read('evidence/expanded-email-evaluation.json')
assert unit['tests']==unit['passed']==153 and unit['failed']==0
assert chat['passed']==chat['total']==13
assert quotes['passed']==quotes['total']==11
assert all(r['actual']==r['expected'] for r in college['results']+college['mutations'])
assert public['version']=='3.0.0' and public['rows']==7977
for report in [unit,chat,quotes,college,public]:
    for rel,expected in report['hashes'].items():
        assert sha(root/rel)==expected,'Stale validation: '+rel
assert read('extension/manifest.json')['version']=='3.0.0'
assert '"d":' not in (root/'extension/core/passport-trust.js').read_text(encoding='utf-8')
files=[p for folder in ['extension','licenses'] for p in (root/folder).rglob('*') if p.is_file()]
files += [root/p for p in ['README.md','docs/DATASET_CARD.md','evidence/expanded-data-preparation.json','evidence/expanded-model-training.json','evidence/expanded-email-evaluation.json','evidence/unit-tests.json','evidence/assistant-browser.json','evidence/assistant-awareness.png','evidence/assistant-phishing.png','evidence/awareness-regression-v3.0.0.json','evidence/quoteguard-browser.json']]
out=root/'dist/B4_MailGuard_v3.0.0_Extension.zip';out.parent.mkdir(exist_ok=True)
with ZipFile(out,'w',ZIP_DEFLATED) as archive:
    for p in sorted(files):archive.write(p,p.relative_to(root).as_posix())
with ZipFile(out) as archive:
    assert archive.testzip() is None
    names=archive.namelist()
    assert 'extension/core/conversation-agent.js' in names and 'extension/core/local-language-router.js' in names
    assert all(not n.startswith(('private/','data/')) for n in names)
record={'version':'3.0.0','file':out.name,'bytes':out.stat().st_size,'sha256':sha(out),'checkedAt':public['checkedAt'],'scope':'Extension, licenses, model card, guide and non-content evidence. No raw dataset, private mail or signing key.','files':{p.relative_to(root).as_posix():sha(p) for p in sorted(files)}}
(root/'dist/MailGuard_v3.0.0_package.json').write_text(json.dumps(record,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in record.items() if k!='files'},indent=2))
