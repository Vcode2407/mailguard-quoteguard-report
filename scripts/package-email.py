"""Package the saved local MailGuard release without running model evaluations."""
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

unit = json.loads((root / "evidence/unit-tests.json").read_text())
assert unit["tests"] == 43 and unit["passed"] == 43 and unit["failed"] == 0 and unit["exitCode"] == 0, "Final logic checks missing"
for rel, expected in unit["hashes"].items():
    assert digest(root / rel) == expected, f"Logic evidence is stale: {rel}"

review = json.loads((root / "evidence/mailguard-v1.1/release-checks.json").read_text())
assert review["collectorChecksPassed"] == 8
for rel, expected in review["sourceHashes"].items():
    assert digest(root / rel) == expected, f"Release changed after review: {rel}"

extension = sorted((root / "extension").rglob("*"))
extension = [p for p in extension if p.is_file()]
files = extension[:]
for folder in ["tests", "data", "evidence/mailguard-v1.1"]:
    files += [p for p in (root / folder).rglob("*") if p.is_file() and "screenshot-0" not in p.name]
for rel in [
    "README.md", "package.json", "START_MAILGUARD_DEMO.cmd",
    "THIRD_PARTY_NOTICES.md", "requirements-dev.txt",
    "docs/EMAIL_DEMONSTRATION.md", "docs/EMAIL_DESIGN.md", "docs/EMAIL_VERIFICATION.md",
    "scripts/run-tests.mjs", "scripts/demo-server.mjs", "scripts/browser-check.mjs",
    "scripts/package-email.py", "scripts/train_model.py", "scripts/evaluate.mjs",
    "evidence/unit-tests.json", "evidence/unit-tests.txt", "evidence/model-training.json",
    "demo/mail.html", "demo/mail.css", "demo/mail.js",
    "demo/collector-check.html", "demo/collector-check.js"
]:
    files.append(root / rel)
out = root / "dist"
out.mkdir(exist_ok=True)
records = []
for name, items in [
    ("B4_MailGuard_v1.1_Extension.zip", extension),
    ("B4_MailGuard_v1.1_Local_Project.zip", files)
]:
    target = out / name
    with ZipFile(target, "w", ZIP_DEFLATED) as archive:
        for file in sorted(set(items)):
            assert file.is_file(), f"Missing release file: {file}"
            archive.write(file, file.relative_to(root).as_posix())
    with ZipFile(target) as archive:
        assert archive.testzip() is None
        assert "extension/manifest.json" in archive.namelist()
        assert json.loads(archive.read("extension/manifest.json"))["version"] == "1.1.0"
    records.append({"file": name, "bytes": target.stat().st_size, "sha256": digest(target)})
(out / "MailGuard_v1.1_packages.json").write_text(json.dumps(records, indent=2))
print(json.dumps(records, indent=2))
