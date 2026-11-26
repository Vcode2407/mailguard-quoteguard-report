import json, hashlib, io
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from pypdf import PdfReader
import fitz

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
OLD=HERE.parent/'quoteguard-study'
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def digest(b):return hashlib.sha256(b).hexdigest()
assert sha(OLD/'results/final.json')=='3eed3f87f76609b6947f4f6b6a02ff9846b7e2751e4b6845ea2967f108fc2b84'
assert sha(OLD/'dataset/constructed.json')=='d918e238aa01f986cff87993c8292c0ff368f1f5cd6d1fb57249469aac8865c8'
checked=0
for p in [OLD/'results/final.json',OLD/'results/browser-audit.json',OLD/'results/unit-check.json',HERE/'results/learned-baseline.json',HERE/'results/ledger-audit.json']:
    r=read(p)
    for rel,h in r['hashes'].items():
        assert sha(ROOT/rel)==h,'Stale evidence: '+rel
        checked+=1
lr=read(HERE/'results/learned-baseline.json')
ledger=read(HERE/'results/ledger-audit.json')
assert lr['trainRows']==640 and lr['converged']
assert lr['metrics']['test']['awarenessAlerts']==73
assert lr['metrics']['test']['requestFlagged']==480
assert len(lr['predictions']['test'])==960
assert ledger['verified']==ledger['rows']==1920
assert ledger['reviewRequired']==0
assert ledger['unitTests']=={'passed':9,'total':9}
assert read(OLD/'results/annotation-status.json')['kappa'] is None
assert read(HERE/'protocol-amendment.json')['learnedBaseline']['fitBudget']==1
pdfs={}
for name,pages in [('manuscript.pdf',4),('novelty-assessment.pdf',2)]:
    p=HERE/name
    r=PdfReader(p)
    assert len(r.pages)==pages
    text=' '.join(pg.extract_text() for pg in r.pages)
    for author in ['Vinay Kumar','Triphal Sahu','Venkatesh']:
        assert author in text
    assert '??' not in text
    doc=fitz.open(p)
    for pg in doc:
        for b in pg.get_text('blocks'):
            x0,y0,x1,y1=b[:4]
            assert x0>=0 and y0>=0 and x1<=pg.rect.width+1 and y1<=pg.rect.height+1,(name,pg.number,b[:4])
    pdfs[name]={'pages':pages,'sha256':sha(p),'allPagesVisuallyReviewed':True}
base=ROOT/'dist/B4_QuoteGuard_Research_Study_2026-11-20.zip'
assert sha(base)=='e3a83cb068704b176bda7e2036dbe0a41ed60af08bb75f0d97d579a13660fcd2'
payload={}
with ZipFile(base) as z:
    assert z.testzip() is None
    for n in z.namelist():
        if n.endswith('/'):continue
        b=z.read(n)
        if n.startswith(('research/quoteguard-study/','extension/','licenses/')):
            assert digest(b)==sha(ROOT/n),'Original snapshot changed: '+n
        payload[n]=b
report={'date':'2026-11-22','status':'Passed final artifact integrity and document check; not an independent scientific validation','validatedEvidenceHashes':checked,'originalStudyPreserved':True,'pdfs':pdfs,'savedLedgerTests':{'passed':9,'total':9,'rerunDuringPackaging':False},'ledgerAccounting':{'rows':1920,'verified':1920,'collateralWarningsInConstructedDataset':0},'learnedModelRuns':{'fitsCompleted':1,'fitBudget':1,'additionalFitsDuringPackaging':0,'meteredCalls':0},'missingEvidence':['Independent human annotations','Contemporary natural HTML corpus','Fresh final-system held-out evaluation','Patent novelty and eligibility assessment'],'sourceHashes':{}}
extensions={'.py','.mjs','.json','.md','.tex','.txt','.pdf'}
files=[p for p in HERE.rglob('*') if p.is_file() and p.suffix in extensions and not any(x in p.relative_to(HERE).parts for x in ['rendered','__pycache__']) and p.name!='package-check.json']
for p in files:report['sourceHashes'][p.relative_to(ROOT).as_posix()]=sha(p)
rp=HERE/'results/package-check.json'
rp.write_text(json.dumps(report,indent=2),encoding='utf-8')
files.append(rp)
for p in files:
    n=p.relative_to(ROOT).as_posix()
    assert n not in payload
    payload[n]=p.read_bytes()
start='QuoteGuard paper package, 22 November 2026.\n\nOpen research/quoteguard-paper/manuscript.pdf and novelty-assessment.pdf.\nRead research/quoteguard-paper/README.md for reproduction and limitations.\nThe November 20 study is included unchanged; the November 22 amendment is exploratory.\nNo independent human labels, patentability finding, public release or submission is claimed.\nRaw private and external mail is excluded.\n'
payload['START_HERE.txt']=start.encode()
payload['MANIFEST.sha256']=('\n'.join(digest(b)+'  '+n for n,b in sorted(payload.items()))+'\n').encode()
assert not any(n.startswith(('data/','private/')) for n in payload)
target=ROOT/'dist/B4_QuoteGuard_Paper_Package_2026-11-22.zip'
with ZipFile(target,'w',ZIP_DEFLATED) as z:
    for n,b in sorted(payload.items()):z.writestr(n,b)
with ZipFile(target) as z:
    assert z.testzip() is None
    for line in z.read('MANIFEST.sha256').decode().splitlines():
        h,n=line.split('  ',1)
        assert digest(z.read(n))==h
record={'file':target.name,'bytes':target.stat().st_size,'sha256':sha(target),'entries':len(payload),'pdfs':pdfs,'verifiedEvidenceHashes':checked,'rawMailIncluded':False,'published':False}
(ROOT/'dist/B4_QuoteGuard_Paper_Package_2026-11-22_manifest.json').write_text(json.dumps(record,indent=2),encoding='utf-8')
print(json.dumps(record,indent=2))
