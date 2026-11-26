"""Package the saved, verified project. Does not run models or publish files."""
import hashlib,json
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
eng=root/'research/quoteguard-engineering'
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p): return json.loads(p.read_text(encoding='utf-8'))
unit=read(root/'evidence/unit-tests.json')
assert unit['tests']==unit['passed']==179 and unit['failed']==0 and unit['exitCode']==0
for rel,h in unit['hashes'].items(): assert sha(root/rel)==h, 'Stale unit validation: '+rel
for rel,h in read(eng/'freeze.json')['hashes'].items():
    assert sha(root/rel)==h, 'Frozen source changed: '+rel
    assert sha(root/rel.replace('research/quoteguard-engineering/extension/','extension/'))==h
assert read(root/'extension/manifest.json')['version']=='4.0.0'
assert [x['status'] for x in read(eng/'results/browser.json')['cases']]==['unverified','high','high','review']
files=set()
def add(rel):
    p=root/rel
    if p.is_dir(): files.update(q for q in p.rglob('*') if q.is_file() and '__pycache__' not in q.parts)
    elif p.is_file(): files.add(p)
    else: raise FileNotFoundError(p)
for rel in ['extension','demo','tests','licenses','research/quoteguard-engineering','research/quoteguard-next/extension',
 'research/quoteguard-study/dataset/constructed.json','research/quoteguard-paper/results/learned-baseline.json',
 'research/quoteguard-next/results/final.json','research/quoteguard-next/results/corrected-public.json',
 'README.md','package.json','scripts/run-tests.mjs','scripts/demo-server.mjs','scripts/passport-fixtures.mjs',
 'scripts/prepare-passport-demo.mjs','scripts/package-v4.py','docs/DATASET_CARD.md','docs/MODEL_CARD.md',
 'evidence/model-training.json','evidence/unit-tests.json','evidence/unit-tests.txt',
 'data/train.json','data/development.json','data/challenge.json']:
    add(rel)
assert not any('private' in p.relative_to(root).parts for p in files)
assert not any(p.suffix.lower() in ['.pdf','.docx','.pptx','.eml'] for p in files)
record={'version':'4.0.0','date':'2026-11-22','scope':'Project, synthetic fixtures, frozen comparative code and content-free evaluation evidence; no raw public or private mail or manuscript.','files':{p.relative_to(root).as_posix():sha(p) for p in sorted(files)}}
out=root/'dist/B4_MailGuard_QuoteGuard_v4_Project_2026-11-22.zip'
assert not out.exists(), 'Preserve existing release archive'
out.parent.mkdir(exist_ok=True)
with ZipFile(out,'w',ZIP_DEFLATED) as z:
    for p in sorted(files): z.write(p,p.relative_to(root).as_posix())
    z.writestr('PACKAGE_MANIFEST.json',json.dumps(record,indent=2))
with ZipFile(out) as z:
    assert z.testzip() is None
    for rel,h in record['files'].items(): assert hashlib.sha256(z.read(rel)).hexdigest()==h
record.update({'archive':out.name,'bytes':out.stat().st_size,'sha256':sha(out)})
(root/'dist/MailGuard_v4.0.0_package.json').write_text(json.dumps(record,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in record.items() if k!='files'},indent=2))
print('Verified archive entries:',len(files)+1)
