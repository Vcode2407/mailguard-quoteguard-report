"""Build a local release from public source and explicitly selected evidence."""
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()
def read(rel):
    return json.loads((root / rel).read_text(encoding='utf-8'))
def verify(report):
    for rel, expected in report['hashes'].items():
        assert sha(root / rel) == expected, 'Stale validation: ' + rel

unit = read('evidence/unit-tests.json')
assert unit['passed'] == 81 and unit['failed'] == 0 and unit['exitCode'] == 0
reports = [unit]
public = read('evidence/public-email-evaluation.json')
assert public['version'] == '2.3.0' and public['rows'] == 2593
reports.append(public)
# The raw dataset is intentionally absent from distributed packages.
local_test = root / 'data/public-email/test.json'
if local_test.exists():
    assert sha(local_test) == public['testSha256']
scope = read('evidence/request-scope-evaluation.json')
assert scope['rows'] == 90 and scope['roleMatches'] == 90
assert scope['counts']['current'] == {'tp': 45, 'fp': 16, 'tn': 14, 'fn': 0}
reports.append(scope)
college = read('evidence/realistic-college-results.json')
assert college['matched'] == college['total'] == 12
reports.append(college)
awareness = read('evidence/awareness-regression-v2.3.0.json')
assert len(awareness['results']) == 6 and len(awareness['mutations']) == 13
assert all(r['actual'] == r['expected'] for r in awareness['results'] + awareness['mutations'])
reports.append(awareness)
browser = read('evidence/request-audit-browser-v2.3.json')
assert len(browser['results']) == 2
reports.append(browser)
for report in reports:
    verify(report)

extension = [p for p in (root / 'extension').rglob('*') if p.is_file()]
licenses = [p for p in (root / 'licenses').rglob('*') if p.is_file()]
files = extension + licenses
for folder in ['tests', 'demo', 'research/baseline-v2.2.1/core']:
    files += [p for p in (root / folder).rglob('*') if p.is_file()]
files += list((root / 'data').glob('*.json'))
selected = [
    'README.md', 'package.json', 'requirements-dev.txt', 'THIRD_PARTY_NOTICES.md',
    'START_MAILGUARD_DEMO.cmd',
    'docs/DATASET_CARD.md', 'docs/ENGINEERING_DESIGN.md',
    'docs/REALISTIC_COLLEGE_DEMO.md', 'docs/SENDER_POLICY_AND_ADVICE.md',
    'docs/LOCAL_MAILBOX_DEMO.md', 'docs/BENCHMARK_RESULTS.md', 'docs/ALERT_CALIBRATION.md',
    'research/NOVELTY_REVIEW.md', 'research/SEARCH_LOG.json',
    'research/request-scope-benchmark.json', 'research/public-comparison-v2.3.json',
    'research/baseline-v2.2.1/public-email-evaluation.json',
    'research/baseline-v2.2.1/unit-tests.json',
    'scripts/demo-server.mjs', 'scripts/run-tests.mjs', 'scripts/package-v2.3.py',
    'scripts/evaluate_request_scope.mjs', 'scripts/evaluate_college_demo.mjs',
    'scripts/evaluate_public_email.mjs', 'scripts/train_public_email.py',
    'scripts/review_college_samples.mjs', 'scripts/evaluate.mjs',
    'evidence/unit-tests.json', 'evidence/unit-tests.txt', 'evidence/model-training.json',
    'evidence/request-scope-evaluation.json', 'evidence/public-email-evaluation.json',
    'evidence/realistic-college-results.json', 'evidence/awareness-regression-v2.3.0.json',
    'evidence/request-audit-browser-v2.3.json',
    'evidence/request-audit-v2.3-request.jpg', 'evidence/request-audit-v2.3-request.txt',
    'evidence/request-audit-v2.3-protective.jpg', 'evidence/request-audit-v2.3-protective.txt'
]
files += [root / rel for rel in selected]
out = root / 'dist'
out.mkdir(exist_ok=True)
records = []
for name, chosen in [
    ('B4_MailGuard_v2.3.0_Extension.zip', extension + licenses),
    ('B4_MailGuard_v2.3.0_Research_Project.zip', files)
]:
    dest = out / name
    with ZipFile(dest, 'w', ZIP_DEFLATED) as archive:
        for p in sorted(set(chosen)):
            rel = p.relative_to(root)
            assert p.is_file(), str(p)
            assert not any(part in {'private', '.venv', '.git', 'archive', '__pycache__'} for part in rel.parts)
            assert not rel.as_posix().startswith('data/public-email/')
            archive.write(p, rel.as_posix())
    with ZipFile(dest) as archive:
        assert archive.testzip() is None
    records.append({'file': name, 'bytes': dest.stat().st_size, 'sha256': sha(dest)})
(out / 'MailGuard_v2.3.0_packages.json').write_text(json.dumps(records, indent=2), encoding='utf-8')
print(json.dumps(records, indent=2))
