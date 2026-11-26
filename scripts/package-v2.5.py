"""Package the local extension only after checking current saved validation hashes."""
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p): return json.loads((root / p).read_text(encoding='utf-8'))
unit = read('evidence/unit-tests.json')
browser = read('evidence/quoteguard-browser.json')
college = read('evidence/awareness-regression-v2.5.0.json')
public = read('evidence/public-email-evaluation.json')
assert unit['tests'] == unit['passed'] == 144 and unit['failed'] == 0
assert browser['passed'] == browser['total'] == 11
assert all(r['actual'] == r['expected'] for r in college['results'] + college['mutations'])
assert public['version'] == '2.5.0' and public['rows'] == 2593
for report in [unit, browser, college, public]:
    for rel, expected in report['hashes'].items():
        assert sha(root / rel) == expected, 'Stale validation: ' + rel
assert read('extension/manifest.json')['version'] == '2.5.0'
assert '"d":' not in (root / 'extension/core/passport-trust.js').read_text(encoding='utf-8')
files = [p for folder in ['extension', 'licenses'] for p in (root / folder).rglob('*') if p.is_file()]
out = root / 'dist/B4_MailGuard_v2.5.0_Extension.zip'
out.parent.mkdir(exist_ok=True)
with ZipFile(out, 'w', ZIP_DEFLATED) as archive:
    for p in sorted(files):
        archive.write(p, p.relative_to(root).as_posix())
with ZipFile(out) as archive:
    assert archive.testzip() is None
    assert 'extension/core/quote-guard.js' in archive.namelist()
record = {'file': out.name, 'bytes': out.stat().st_size, 'sha256': sha(out), 'version': '2.5.0', 'scope': 'Extension code and licenses only; private mail, signing key and raw datasets excluded.'}
(root / 'dist/MailGuard_v2.5.0_package.json').write_text(json.dumps(record, indent=2), encoding='utf-8')
print(json.dumps(record, indent=2))
