# MailGuard 2.2.1: awareness-email correction

## Problem and change

The public text model marked a genuine, manually reviewed college fraud-awareness excerpt as needing review. Its wording described scams and warned students against sharing secrets or making payments. The model associated that vocabulary with its positive spam/phishing class.

The fix recognizes complete protective sentences, including limited lists of personal information, passwords, OTPs and banking details. When a protective sentence is present, narrowly recognized reporting instructions and official-channel explanations are also omitted from the model input. Unknown wording and trailing exceptions stay available to the model. This is deterministic contextual preprocessing; the model weights and threshold have not changed.

The full original message still passes through sender, link and security rules. Approval of srmap.edu.in never overrides harmful requests. Plural secret requests such as passwords, OTPs and verification codes are now recognized too. The phrase report immediately in a complete protective reporting instruction no longer produces a misleading time-pressure note; unrelated urgency remains visible.

## Verification on the saved final revision

- 70 automated tests passed, including negation, joined requests, malicious subjects, changed domains, misleading links and plural credential requests.
- All six reused, manually reviewed college excerpts return No warning found. The longer warning has no findings. This is a text-only test of saved redacted excerpts, not a fresh live-mailbox extraction or a statistical accuracy estimate.
- All 13 synthetic mutations of the actual warning return Suspicious email. These add OTP/password/code requests, gift cards, risky software instructions, deceptive links, a malicious subject or an unapproved domain. They include harmful content from an approved-domain sender.
- All 18 existing local Gmail-layout browser cases match their expected results. Two additional custom browser examples show No warning found for longer advice and Suspicious email when an OTP request is appended. Screenshots show the local engine preview, not the installed Chrome toolbar.
- The reused 2,593-example public test set has exactly the same error IDs and predictions as v2.2: TP 911, FP 40, TN 1,585, FN 57. Accuracy is 96.26% and positive-class recall is 94.11%. Positive labels mix historical spam and phishing. These results do not establish current campus phishing accuracy.

## Sender policy and limits

The default exact domain is srmap.edu.in. A changed domain character, suffix or extra subdomain is flagged. A domain entry permits all mailbox names at that domain. To reject changed characters before @, remove the domain entry and list exact full addresses. Full-address matching preserves local-part case; domain matching ignores case. Empty or malformed settings cannot produce a no-warning result in strict mode.

Domain/address matching is not authentication. The extension does not read SPF/DKIM/DMARC headers, scan attachments or automatically accept/block mail. It reads one expanded message after a toolbar click. Reply-To is checked only when supplied; the current Gmail collector does not extract it. Unrecognized awareness wording can still cause false alerts, and some phishing is missed. No warning found does not certify safety.

## Private data and reproducibility

Six redacted college excerpts were collected with user authorization. The previous candidate trained on four of these excerpts plus public training data failed to fix the warning and remains unpromoted. This correction uses the unchanged public model, not that candidate. Private excerpts, addresses, URLs and candidate weights stay out of release archives. Screenshots use synthetic examples only.

Run one check at a time:

    node scripts/run-tests.mjs
    node scripts/review_college_samples.mjs
    node scripts/evaluate_public_email.mjs
    python scripts/package-v2.2.1.py

The college check requires private local samples and cannot be reproduced from the public ZIP alone. Its public evidence contains only IDs, verdicts, finding categories and hashes. The synthetic unit tests are included. Packaging verifies saved test/source hashes and ZIP integrity. Do not tune against the public test results.

Reload the existing unpacked extension at chrome://extensions, then reopen its popup before testing. The v2.2.1 browser validation used the local lab; it does not claim a new live Chrome-toolbar or college Gmail extraction test.
