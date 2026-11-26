# QuoteGuard research-paper package - 22 November 2026

Open manuscript.pdf for the four-page research draft and novelty-assessment.pdf for the two-page contribution/prior-art review. This is a draft for author and faculty review, not a submitted paper or a patent opinion.

## What changed

- Added a fixed, task-trained TF-IDF logistic-regression role baseline. It was fitted once on 640 development messages, then evaluated once on saved validation/test splits.
- Added a research-only omission ledger with interval accounting, snapshot digests, exact reconstruction and a warning for recognised requests removed outside a cited quotation.
- Added nine conformance tests and an accounting audit of all 1,920 constructed messages.
- Prepared the manuscript with ten technical references, an honest comparison table and explicit limits.
- Kept the original November 20 study, installed extension and existing predictions unchanged.

## Main result

The learned role baseline has 73/240 awareness alerts and flags 480/480 active requests on the reused constructed test. The rule candidate has 80/240 and 479/480. The rule candidate adds four ham alerts on the historical external probe without a recall gain. Do not claim general superiority or promote the candidate to production based on these results.

The ledger verifies all 1,920 constructed transformations; none of those inputs triggers its collateral-risk warning. A separate conformance counterexample does trigger it. This is accounting evidence, not a phishing accuracy score. The ledger is not installed in the Chrome extension.

## Files

- manuscript.json: authoritative editable prose and references.
- manuscript.txt: convenient editable text with complete source URLs.
- manuscript.tex and results-table.tex: generated IEEE-style LaTeX source; no venue selected.
- build_documents.py: regenerates sources, table and assessment PDF from saved results; never trains a model.
- novelty-assessment.json/pdf: claim boundaries, prior-art comparison and remaining evidence.
- omission-ledger.mjs / ledger.test.mjs / audit_ledger_dataset.mjs: mechanism and conformance checks.
- train_context_baseline.py: baseline configuration and one-fit protection.
- protocol-amendment.json: chronology, budgets and limitations.
- results/learned-baseline.json: saved predictions, configuration and provenance.
- results/ledger-audit.json: saved accounting outcomes and source hashes.
- results/package-check.json: final local integrity and document check.
- ../quoteguard-study/: unchanged original dataset, scripts, annotation interface and seven-method results.

## Reproduction

Extract the complete package into an isolated folder. Run commands from that folder, one check at a time. Install the original study's requirements-lock.txt plus the Playwright version declared in package.json if reproducing browser checks. Python 3, scikit-learn 1.7.2 and modern Node with global Web Crypto are used. No API key or cloud service is required.

Inspect saved results first; no rerun is necessary to read the paper. For an independent repeat, preserve the bundled results in a separate directory before allowing scripts to write new results. The training script refuses to overwrite an existing learned-baseline.json. Do not relabel a repeat on these already-inspected data as a new holdout.

Commands, in order when a new reproduction is actually needed:
1. python research/quoteguard-paper/train_context_baseline.py
2. node --test --test-concurrency=1 research/quoteguard-paper/ledger.test.mjs
3. node research/quoteguard-paper/audit_ledger_dataset.mjs
4. python research/quoteguard-paper/build_documents.py

To build the paper PDF, change to research/quoteguard-paper and run:
pdflatex -disable-installer -interaction=nonstopmode -halt-on-error -no-shell-escape manuscript.tex

The LaTeX build requires IEEEtran, Latin Modern, booktabs and hyperref. Latin Modern supplies embedded vector fonts. A different venue may require its own template. The editable text and compiled PDF are included, so LaTeX is optional for reading.

## What remains

Independent blinded human labels and a rights-cleared natural-HTML corpus are still needed. A single AI audit was not attributed to Triphal or Venkatesh. Use a new source/thread/template-held-out test after future changes; compare at a fixed false-alert budget. Validate omission sensitivity, overhead and installed-extension integration separately.

The prior-art screen found overlapping ideas in earlier papers and patents. The specific ledger combination is a candidate contribution, not confirmed worldwide novelty. Review invention details and any earlier public disclosures with the university IP cell before new public disclosure if pursuing protection. Google Scholar is an index, not a publisher.

This revision has not been uploaded, submitted, entered into a registration sheet or filed as a patent. Raw external mail and private college messages are excluded from the package. The package includes earlier frozen evidence; timestamps and scope in those reports remain authoritative.
