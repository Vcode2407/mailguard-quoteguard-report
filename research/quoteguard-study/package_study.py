import json,hashlib,sys,platform,importlib.metadata
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from pypdf import PdfReader
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1]
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
final=read(HERE/'results/final.json');browser=read(HERE/'results/browser-audit.json');unit=read(HERE/'results/unit-check.json')
for report in [final,browser,unit]:
 for rel,value in report['hashes'].items():assert sha(ROOT/rel)==value,'Stale evidence: '+rel
m=read(HERE/'dataset/manifest.json');replay=read(HERE/'reproduced/dataset/manifest.json')
for key in ['constructedSha256','externalSha256']:assert m[key]==replay[key]
assert sha(HERE/'dataset/constructed.json')==m['constructedSha256']
assert sha(ROOT/'data/quoteguard-study/external.json')==m['externalSha256']
assert len(final['results']['test'])==960 and len(final['results']['external'])==1266
assert browser['rows']==192 and browser['decisionDisagreements']==0 and browser['missingVisibleRequests']==0
assert unit['passed']==unit['tests']==6
assert read(HERE/'results/annotation-status.json')['kappa'] is None
assert read(HERE/'results/annotation-ui-check.json')['passed']
assert len(PdfReader(HERE/'QuoteGuard_Comparative_Study_B4.pdf').pages)==5
versions={p:importlib.metadata.version(p) for p in ['beautifulsoup4','email-reply-parser','matplotlib','reportlab','numpy','scipy','scikit-learn','pypdf','pillow']}
playwright=read(ROOT/'node_modules/playwright/package.json')['version']
(HERE/'environment.json').write_text(json.dumps({'python':sys.version,'platform':platform.system(),'pythonPackages':versions,'playwright':playwright,'date':'2026-11-20'},indent=2))
(HERE/'requirements-lock.txt').write_text('\n'.join(p+'=='+v for p,v in versions.items())+'\n')
files=[p for p in HERE.rglob('*') if p.is_file() and not any(x in p.relative_to(HERE).parts for x in ['rendered','reproduced','__pycache__'])]
files+=[p for folder in ['extension','licenses'] for p in (ROOT/folder).rglob('*') if p.is_file()]
files.append(ROOT/'scripts/demo-server.mjs')
out=ROOT/'dist/B4_QuoteGuard_Research_Study_2026-11-20.zip';out.parent.mkdir(exist_ok=True)
with ZipFile(out,'w',ZIP_DEFLATED) as z:
 for p in sorted(files):z.write(p,p.relative_to(ROOT).as_posix())
 z.writestr('package.json',json.dumps({'name':'quoteguard-research-b4','version':'1.0.0','private':True,'type':'module','devDependencies':{'playwright':playwright}},indent=2))
 z.writestr('demo/mail.html','<!doctype html><html><head><meta charset="utf-8"><title>QuoteGuard research fixture</title></head><body><div data-mailguard-lab></div></body></html>')
with ZipFile(out) as z:
 assert z.testzip() is None
 assert not any(n.startswith(('private/','data/')) for n in z.namelist())
record={'date':'2026-11-20','file':out.name,'bytes':out.stat().st_size,'sha256':sha(out),'scope':'Research artifacts and frozen runtime source; raw mail, private data, rendered QA pages and model-training corpora excluded. Minimal browser fixture bootstrap included.','status':'Preliminary study; independent human annotation and natural quotation corpus pending','pdfSha256':sha(HERE/'QuoteGuard_Comparative_Study_B4.pdf'),'finalEvaluationSha256':sha(HERE/'results/final.json'),'files':len(files)+2}
(ROOT/'dist/B4_QuoteGuard_Research_Study_2026-11-20_manifest.json').write_text(json.dumps(record,indent=2));print(json.dumps(record,indent=2))
