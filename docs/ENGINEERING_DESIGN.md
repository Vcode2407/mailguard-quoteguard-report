# Current update: MailGuard 2.3.0

The new request-scope audit runs alongside the existing rules and model. It records action/object/role evidence with normalized text offsets and can add a disclosure warning. Both the popup and local demo use extension/request-audit-view.js to render quoted evidence using textContent. No model weights, extension permissions or network access were added. Ordinary password entry is retained as context for review without triggering the new escalation. Other findings are never removed.

For current results, limitations and verified prior work, see [the research review](../research/NOVELTY_REVIEW.md) and [README](../README.md). The earlier design below is retained as history, not a current novelty claim.

---

# MailGuard 2.0 engineering design

Project title: MailGuard: Local Email Risk Screening with Evidence Stress Testing.

Group B4: Vinay Kumar (AP26122050024), Triphal Sahu (AP26122050013), Venkatesh (AP26122050014).
Faculty: Krishna Kumari. SRM University–AP student project.

## Problem and scope

A plausible email can steal credentials or personal data without requesting money. A classifier's warning also needs to be explainable: the user should see what evidence matters and what information is missing.

MailGuard reads one explicitly chosen message, checks sender and URL evidence, applies rules and a locally trained model, and displays a cautious verdict with reasons. No cloud service, automatic reporting or background inbox monitoring is used.

## New contribution in this implementation

Evidence Stress Test runs three local hypothetical reviews:
1. Disable the statistical model.
2. Remove supplied links and URLs in the subject/body.
3. Remove supplied sender and Reply-To details.

It reports verdict changes and which finding categories disappear. The original result remains authoritative within the prototype. Removing evidence is not remediation, proof of causality, or proof that a message becomes safe. Overlapping signals can keep the verdict unchanged.

Example: a misleading link can produce Suspicious email, while removing link evidence produces No warning found. An explicit OTP request remains suspicious even without links or sender metadata. This distinction makes the prototype useful for demonstration and investigation.

## Prior work and novelty boundary

Explainable phishing detection already exists. See [Explainable AI for Transparent Phishing Email Detection (2024)](https://ieeexplore.ieee.org/document/11025302/) and [EXPLICATE (2025)](https://arxiv.org/abs/2503.20796). Consequently we do not claim to have invented explainability, ablation, or phishing detection. Our engineering contribution is the integrated local browser workflow and its inspectable evidence-removal comparison.

A possible research question is whether this interface helps students distinguish a model-only alert from a warning supported by concrete link or request evidence. Answering it requires a consented user study; no improvement in user behavior or publication novelty is claimed yet.

## Reproducibility and quality

- Pinned dataset revision and checksum, local fetch and preparation scripts.
- Separate grouped training/validation/test files; vocabulary and threshold selection avoid test data.
- Rules-only, model-only and combined comparisons with confusion matrices and error hashes.
- JavaScript/Python model agreement checks and targeted regression tests.
- Explicit partial-review, model, dataset and browser compatibility limitations.
- Existing v1.1 backed up before edits; releases use new filenames.
- No credentials or message history stored; summaries exclude raw email content.
- No claim of cryptographic sender verification, SPF/DKIM/DMARC analysis, or attachment scanning.

## Demonstrate

Reload the extension, open demo/mail.html, choose an invented message and run Check open email. Open Evidence Stress Test. Explain the original verdict first, then the hypothetical differences. In the built-in browser, use Paste email; automatic message reading requires the Chrome extension.

## Remaining production work

Audit public labels; test on independent contemporary data; test actual Gmail thread layouts; add header provenance before attempting authentication explanations; measure false alarms in a consented pilot. Cloud analysis remains a separate future decision.


## v2.1 calibration update

Standalone HTTP links are informational; other warning rules and model weights are unchanged. See ALERT_CALIBRATION.md for validation-based diagnosis and reused-test results. The v2.0 holdout result is preserved; v2.1 results must not be described as a new independent holdout.
