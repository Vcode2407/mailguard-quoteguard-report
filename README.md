# MailGuard with QuoteGuard

A local email-review prototype with a Chrome extension, a Gmail-style demonstration inbox, and a Python-trained classifier.

**Python final project:** Vinay Kumar · AP26122050024

**Faculty:** Dr. Soma Chattarjee · SRM University AP

[Read the reviewed final report](AP26122050024_MailGuard_Corrected_Final_Report.pdf)

## Run the demonstration

Install Node.js 20 or newer. Clone or download this repository, open a terminal in its folder, then run:

```sh
npm run demo
```

Open the localhost address printed in the terminal (normally `http://127.0.0.1:8767/demo/mail.html`). No npm installation, API key, Python server or paid cloud service is required for the default demo. Keep the terminal open while demonstrating. The inbox uses authored examples; its composer does not send email.

## Install the Chrome extension

1. Open `chrome://extensions` in Chrome and enable Developer mode.
2. Select **Load unpacked** and choose this repository's `extension` folder.
3. Confirm version **4.1.3** and pin MailGuard to the toolbar.
4. Open a message in the local demonstration inbox or your Gmail account.
5. Open MailGuard and select **Check open email**. Paste mode is also available.

Use the actual toolbar to demonstrate the extension. The page's analysis panel is a separate demonstration surface.

## Demonstration sequence

- Review the fraud-awareness advisory: expected **No warning found**; the harmful quotation is presented as something to reject.
- Review the endorsed quoted OTP request: expected **Suspicious email**; the sender asks the recipient to follow the quotation.
- Review the mixed warning/password-request example: the independent harmful request should remain flagged.
- Review the changed-domain example: explain the sender-policy mismatch and its evidence.
- Use **Ask MailGuard** to explain the verdict. The default assistant routes questions to recorded findings; it is not a general conversational LLM.

These are functional examples, not a claim that every phishing email is detected. An approved From domain does not authenticate a sender.

## Source layout

| Folder | Contents |
| --- | --- |
| `extension/` | Current Chrome extension, exported model, QuoteGuard, assistant and interface |
| `demo/` | Local inbox, authored messages and demonstration UI |
| `scripts/` | Python training/preparation, JavaScript evaluation, server and verification utilities |
| `tests/` | Current automated unit and regression tests |
| `data/` | Small authored fixtures used by tests, not the 55,812-record public corpus |
| `research/` | Earlier experimental source, comparisons, protocols and synthetic challenge fixtures |
| `evidence/` | Selected saved measurements; fresh unit-test output is written here |
| `docs/` | Dataset, model, design and source-distribution notes |
| `licenses/` | Third-party attribution material |
| `archive/` | Historical Naive Bayes model required by the comparison/training scripts |

The current application is `extension/`, not any older copy under `research/`.

## Tests

```sh
npm test
```

The public source copy passed **206/206 tests** on 26 November 2026. The runner uses one worker and writes its result to `evidence/unit-tests.json`. No external service or paid model evaluation is involved. Run one check at a time. Browser automation scripts require Playwright and an installed browser separately; the default demo does not.

## Python and training

The installed model is word/character TF-IDF with Logistic Regression, trained on 40,003 records. It runs locally in JavaScript using exported parameters. The Python implementation is in `scripts/prepare_expanded_email.py` and `scripts/train_expanded_email.py`. See [dataset provenance](docs/DATASET_CARD.md) and [source-distribution notes](docs/PUBLIC_SOURCE.md).

For optional training work, create a Python virtual environment and install `requirements-dev.txt`. Raw data are deliberately excluded. In a separate disposable clone, the historical `scripts/train_public_email.py` downloads and prepares the original corpus **and overwrites that clone's installed model**. `scripts/prepare_expanded_email.py` then prepares the additional corpus; `scripts/train_expanded_email.py` writes a candidate export. Do not run those steps in the working demonstration checkout. Rebuilding and promoting a model requires its own evaluation.

## Results and limits

The final report documents a saved 7,977-record benchmark: Logistic Regression **99.01%**, historical combined v3 **98.17%**. These are not current live-mail accuracy figures. Later 4.1.3 regression checks removed 13 known benign alerts, with 721/744 source-positive messages still flagged; two previously flagged positives lost warnings. See the report and saved evidence for the full limitations.

The system uses bounded English rules and historical mixed spam/phishing labels. It does not authenticate SPF/DKIM/DMARC, inspect attachments, automatically monitor an inbox, or guarantee safety. Default analysis stays local. Optional Chrome language-model routing was not verified on the development device and is not needed for classification.

## Public source distribution

Private college emails, mailbox screenshots, raw public corpora, environments, temporary files and generated unpublished manuscripts are excluded. Research scripts that require excluded data need those inputs restored locally under their original permissions. Historical packaging scripts target their original frozen versions and are retained as source, not recommended commands for the current revision.

This repository includes the working project source and report. It is not a claim of a patent, independent research validation or conference acceptance. Third-party notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
