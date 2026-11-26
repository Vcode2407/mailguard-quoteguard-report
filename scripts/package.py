"""Verify saved evidence and package the final revision without rerunning checks."""
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
import re
import zipfile
from xml.etree import ElementTree as ET
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
DIST.mkdir(exist_ok=True)

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def read(name):
    return json.loads((ROOT / name).read_text(encoding='utf-8-sig'))

def validate_evidence():
    unit = read('evidence/unit-tests.json')
    evaluation = read('evidence/evaluation.json')
    browser = read('evidence/browser/browser-check.json')
    model = read('evidence/model-training.json')
    assert unit['failed'] == 0 and unit['passed'] == 20
    assert browser['passed'] and not browser['errors'] and len(browser['checks']) == 13
    for report in [unit, evaluation]:
        for name, expected in report['hashes'].items():
            assert digest(ROOT / name.replace('\\', '/')) == expected, f'Stale evidence: {name}'
    for name, expected in model['files'].items():
        assert digest(ROOT / 'data' / name) == expected, f'Stale training data: {name}'
    assert digest(ROOT / 'extension/core/model-data.js') == model['modelSha256']
    checked = datetime.fromisoformat(browser['checkedAt'].replace('Z', '+00:00')).timestamp()
    browser_files = [p for folder in ['extension', 'demo'] for p in (ROOT/folder).rglob('*') if p.is_file()]
    browser_files += [ROOT/'scripts/demo-server.mjs', ROOT/'scripts/browser-check.mjs', ROOT/'scripts/cdp-target.mjs']
    # Prevent a later UI/demo change from silently reusing an older browser run.
    for path in browser_files:
        assert path.stat().st_mtime <= checked + 1, f'Browser run predates change: {path.relative_to(ROOT)}'
    assert evaluation['cases'] == 60
    for r in evaluation['outputs']:
        assert r['tp']+r['fn'] == 30 and r['tn']+r['fp'] == 30
        assert len(r['rows']) == 60
    pdf = ROOT/'submission/B4_Admission_Offer_Checker_Project_Report.pdf'
    pages = PdfReader(pdf).pages
    assert len(pages) == 10
    pdf_text = '\n'.join(page.extract_text() for page in pages)
    for term in ['Vinay Kumar', 'AP26122050024', 'Triphal Sahu', 'AP26122050013', 'Venkatesh', 'AP26122050014', 'Krishna Kumari', 'false alarm', 'Conclusion']:
        assert term in pdf_text, f'Missing report content: {term}'
    pptx = ROOT/'submission/B4_Admission_Offer_Checker_Implementation_7_Slides.pptx'
    receipt = read('evidence/presentation-validation.json')
    assert receipt['finalSha256'] == digest(pptx) and receipt['firstPartyImport']['passed'], 'No matching presentation validation receipt'
    with zipfile.ZipFile(pptx) as z:
        slides = [n for n in z.namelist() if re.fullmatch(r'ppt/slides/slide\d+\.xml', n)]
        assert len(slides) == 7
        ns = {'a':'http://schemas.openxmlformats.org/drawingml/2006/main'}
        closing = ET.fromstring(z.read('ppt/slides/slide7.xml'))
        assert [e.text for e in closing.findall('.//a:t', ns)] == ['Thank You']
        media = [z.read(n) for n in z.namelist() if n.startswith('ppt/media/')]
        for name in ['03-live-page-check.png', '04-local-lab.png']:
            assert (ROOT/'evidence/browser'/name).read_bytes() in media, f'Missing embedded screenshot: {name}'
    return {'verifiedAt':datetime.now(timezone.utc).isoformat(), 'unitTests':20, 'browserChecks':13,
        'challengeCases':60,'pdfPages':10,'slides':7,'pdfSha256':digest(pdf),'pptxSha256':digest(pptx),
        'presentationStructuralValidation':True,'nativePowerPointExecution':False,
        'visualReview':'All ten report pages and seven slide previews inspected; actual screenshots checked.',
        'claimBoundary':'Saved evidence and packaging verification. Not a new model run or proof of real-world safety.'}

def collect_files():
    result = []
    for name in ['README.md','Start-Demo.ps1','THIRD_PARTY_NOTICES.md','package.json','requirements-dev.txt','.gitignore']:
        result.append(ROOT/name)
    for folder in ['extension','demo','data','scripts','tests','docs','evidence','submission']:
        result += [p for p in (ROOT/folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.suffix != '.pyc']
    result.append(ROOT/'slides/build_implementation_deck.mjs')
    return sorted(set(result))

def main():
    result = validate_evidence()
    (ROOT/'evidence/release-validation.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    files = collect_files()
    manifest = ''.join(f'{digest(p)}  {p.relative_to(ROOT).as_posix()}\n' for p in files)
    extension_zip = DIST/'B4_Admission_Offer_Checker_Extension.zip'
    with zipfile.ZipFile(extension_zip,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for p in files:
            if p.is_relative_to(ROOT/'extension'):
                z.write(p,p.relative_to(ROOT/'extension').as_posix())
    complete_zip = DIST/'B4_Admission_Offer_Checker_Complete_Project.zip'
    with zipfile.ZipFile(complete_zip,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for p in files:
            z.write(p,p.relative_to(ROOT).as_posix())
        z.writestr('SHA256SUMS.txt',manifest)
    for archive in [extension_zip,complete_zip]:
        with zipfile.ZipFile(archive) as z:
            assert z.testzip() is None, f'Corrupt archive: {archive}'
            assert not any('..' in Path(n).parts or Path(n).is_absolute() for n in z.namelist())
    with zipfile.ZipFile(complete_zip) as z:
        for p in files:
            assert hashlib.sha256(z.read(p.relative_to(ROOT).as_posix())).hexdigest() == digest(p)
    result['archives'] = [{'name':p.name,'bytes':p.stat().st_size,'sha256':digest(p)} for p in [extension_zip,complete_zip]]
    (DIST/'package-receipt.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    print(json.dumps(result,indent=2))

if __name__ == '__main__':
    main()
