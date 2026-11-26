# QuoteGuard comparative study

The study is complete as a preliminary comparison, not as a conference-ready submission. The candidate stays separate from the installed MailGuard 3.0 extension.

## What is included

- A 1,920-message constructed dataset, 240 paired families, 24 scenario frames; 640 development, 320 validation, 960 test messages.
- A public probe of 1,266 SpamAssassin messages after excluding known overlap with earlier model corpora. Raw email remains local; archive provenance and index hashes are included.
- Seven methods: full visible text, quote removal, Zapier email-reply-parser 0.5.12, model-only, existing QuoteGuard, the research audit candidate, and a no-role ablation.
- Frozen predictions, code/data hashes, cluster bootstrap intervals, 192 browser-path checks and six harness tests.
- A PDF report, factor-level AI-assisted label audit, and a blinded annotation interface.

## Results and honest interpretation

On 960 constructed test messages, awareness alerts fell from 236/240 with existing QuoteGuard to 80/240 with the candidate. Active-request flag recall changed from 477/480 to 479/480. Candidate high-confidence recall is 468/480; review is counted separately. All 120 ambiguous examples were sent to review. Joint success on the awareness/request variants of a family was 79/120.

These are provisional constructed targets, not independently annotated ground truth. The awareness-alert interval is wide (8.33%-66.67%) when resampling the 12 scenario templates. Repeated vocabulary and shared construction logic limit generalisation.

On the external historical spam/ham probe, the candidate produced four additional ham alerts (17 versus 13) without improving spam recall (723/744 for both). Do not replace the production QuoteGuard with this candidate or claim a general accuracy improvement. Do not retune on this now-inspected test set.

## Open the artifacts

Read QuoteGuard_Comparative_Study_B4.pdf first. The measured values are in results/summary.json, individual predictions in results/final.json, and failures in the summary. The report identifies the closest prior work; operational baselines are not claimed to reproduce entire published systems.

Open annotation/review.html in Chrome to review the 960 test messages. It works offline. Export before closing because annotations are kept in memory. Each person should work independently with their own copy. Only distribute the annotation folder to reviewers; dataset/annotation-key.json and the main dataset reveal intended labels.

The user requested review on the friends' behalf. results/ai-label-audit.json records what Codex actually reviewed: 24 frames, 10 request phrasings and 8 transformation types. It is a single, non-blind AI audit, not Triphal's or Venkatesh's human review. Human agreement remains pending; no fabricated annotations are included.

After both humans export files, run python research/quoteguard-study/annotation_agreement.py reviewer-a.json reviewer-b.json. It reports completeness, agreement and Cohen's kappa and records disagreements. Adjudicate before calling the labels gold. A new labelled natural-HTML set and a stronger role-classification baseline are still needed for a submission.

## Reproduction

Run commands from the MailGuard project root. Use the local Python virtual environment and Node with Playwright plus installed Chrome. Run only one check at a time. This study used local inference; no paid model calls or cloud upload.

1. Install research/quoteguard-study/requirements.txt in a Python environment. The original workspace already has these packages.
2. Existing workspace: prepare_dataset.py reproduces data using the earlier model corpus splits. A portable alternative is prepare_reproduction.py, which uses the bundled ID/group exclusion hashes, downloads the two original archives and writes reconstructed challenge files under reproduced/. It never needs raw earlier training emails.
3. Confirm reconstructed constructed and external SHA256 values match dataset/manifest.json before evaluation. Raw external text is written under data/quoteguard-study, which is excluded from the bundle.
4. node --test --test-concurrency=1 research/quoteguard-study/tests.mjs
5. node research/quoteguard-study/evaluate.mjs development (or development 2 for the recorded refinement). Saved outputs are protected from silent overwrite. For independent reproduction, first copy the study to a new workspace and preserve the original results under a separate name.
6. node research/quoteguard-study/evaluate.mjs final
7. python research/quoteguard-study/analyse_results.py
8. node research/quoteguard-study/browser_audit.mjs
9. python research/quoteguard-study/make_annotation_kit.py
10. node research/quoteguard-study/test_annotation_ui.mjs
11. python research/quoteguard-study/build_report.py

The production classifier and source snapshot are included in the bundle to resolve relative imports. Original dataset hashes and template groups can exclude known overlap; they cannot rule out all semantic duplicates. Sampling and labels in old spam corpora differ from modern phishing.

## Research gate

No conference was selected and nothing was submitted or published. Before submission, obtain independent annotations, collect rights-cleared contemporary natural messages with original HTML, compare a stronger role model at a fixed false-alert budget on a new held-out set, and check the closest prior work in full. The dataset and code provide a reproducible starting point, not proof of novelty or acceptance.
