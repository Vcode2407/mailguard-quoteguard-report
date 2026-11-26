"""Package saved evidence. Never include raw or private mail."""
import json,hashlib,zipfile,shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
def digest(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_text(encoding='utf-8'))
for filename in ['freeze.json','freeze-corrected.json']:
    for rel,wanted in read(HERE/filename)['hashes'].items():
        assert digest((ROOT/rel).read_bytes())==wanted, 'Frozen input changed: '+rel
assert read(HERE/'results/browser-integration.json')['coreAssertions']['passed']==14
assert read(HERE/'results/browser-integration.json')['collectorAssertions']['passed']==4
assert read(HERE/'results/analysis.json')['correctedPublic']['candidate']==read(HERE/'results/analysis.json')['correctedPublic']['original']
for rel,wanted in read(HERE/'VISUAL_QA.json')['hashes'].items():
    assert digest((HERE/rel).read_bytes())==wanted
shutil.copyfile(HERE/'rendered/verification-2.png',HERE/'screenshots/verification-comparison.png')
previous=ROOT/'dist/B4_QuoteGuard_Paper_Package_2026-11-22.zip'
target=ROOT/'dist/B4_QuoteGuard_Guarded_Revision_2026-11-22.zip'
assert not target.exists(), 'Do not silently overwrite a delivered package'
files={}
with zipfile.ZipFile(previous) as z:
    for name in z.namelist():
        if name not in ['MANIFEST.sha256','START_HERE.txt']:files[name]=z.read(name)
for f in HERE.rglob('*'):
    if not f.is_file():continue
    rel=f.relative_to(HERE)
    if any(s in ['rendered','__pycache__'] for s in rel.parts):continue
    if f.suffix in ['.aux','.out','.log','.pyc']:continue
    files[f.relative_to(ROOT).as_posix()]=f.read_bytes()
files['START_HERE.txt']=(
 'CURRENT REVISION: research/quoteguard-next/README.txt\n'
 'Current manuscript: research/quoteguard-next/paper/manuscript.pdf\n'
 'Current verification: research/quoteguard-next/verification-report.pdf\n'
 'Candidate extension: research/quoteguard-next/extension/\n'
 'Production extension/ and earlier research folders are preserved comparisons.\n'
 'Research candidate only; not promoted. No public release/submission made.\n'
 'Fresh college-mail validation and independent natural quotation labels remain pending.\n'
 'Use corrected-public.json rather than the superseded freshPublic block in final.json.\n'
 'All external/raw/private email is deliberately excluded.\n'
).encode()
for name in files:
    parts=Path(name).parts
    assert not any(s.lower() in ['private','raw','.venv','node_modules'] for s in parts),name
    assert not name.startswith('data/'),name
    assert Path(name).suffix.lower() not in ['.eml','.mbox','.gz'],name
manifest=''.join(digest(body)+'  '+name+'\n' for name,body in sorted(files.items()))
files['MANIFEST.sha256']=manifest.encode()
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
    for name,body in sorted(files.items()):z.writestr(name,body)
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    for name,body in files.items():assert z.read(name)==body
record={'date':'2026-11-22','package':str(target),'sha256':digest(target.read_bytes()),
 'bytes':target.stat().st_size,'entries':len(files),'frozenInputsVerified':True,
 'allArchiveContentsVerified':True,'rawEmailIncluded':False,'privateEmailIncluded':False,
 'documentsVisuallyReviewed':6,'detectorRunsDuringPackaging':0,
 'releaseDecision':'research candidate only; baseline superiority not established; production preserved'}
(HERE/'package-audit.json').write_text(json.dumps(record,indent=2),encoding='utf-8')
print(json.dumps(record,indent=2))
