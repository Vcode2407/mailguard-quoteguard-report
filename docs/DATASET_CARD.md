# MailGuard v3 data and model card

Current model: word and character TF-IDF + logistic regression. Trained on 40,003 public email bodies; validation 7,832; test 7,977. A model score is not a calibrated fraud probability. Positive source labels combine spam and phishing. Model warnings mean Needs review.

## Additional source and attribution

CEAS_08.csv from [Phishing Email Curated Datasets](https://zenodo.org/records/8339691), DOI 10.5281/zenodo.8339691, creator Arifa Islam Champa. Zenodo API metadata declares CC-BY-4.0. Original CSV checksum MD5 1f0d59191eec892a709995d48cd8decb. See evidence/expanded-data-preparation.json for SHA256 and exact split hashes. Raw files are not redistributed. The collection is historical; source names and labels do not establish modern phishing ground truth.

As requested by the dataset record, cite:

- A. I. Champa, M. F. Rabbi and M. F. Zibran, “Why phishing emails escape detection: A closer look at the failure points,” ISDFS, 2024, pp. 1–6.
- A. I. Champa, M. F. Rabbi and M. F. Zibran, “Curated datasets and feature analysis for phishing email detection with machine learning,” ICMI, 2024, pp. 1–7.

Only CSV text was downloaded; no dataset code, linked pages or attachments were executed. 39,154 raw rows became 38,332 new unique usable rows after invalid rows, known overlap and duplicates were excluded. New split: 27,710 train; 5,238 validation; 5,384 test. Existing splits: 12,293 train; 2,594 validation; 2,593 test.

## Leakage control and selection

Normalisation uses NFKC, lowercase, selected zero-width removal and a 6,000-character window. Normalised identity hashes collapse exact duplicates. Template groups use the first 160 tokens after replacing URLs, email addresses and numbers. Additional rows matching an identity or group in any existing split are excluded. A deterministic hash of new groups assigns 70/15/15 buckets. Groups do not cross splits. This heuristic cannot prove all semantic near-duplicates are removed.

A single predeclared candidate was fitted: word unigrams/bigrams (20,000 features, min_df 3) and character 3–4 grams (15,000 features, min_df 5). Sublinear TF-IDF and L2 normalisation are applied separately to each block. Logistic regression uses C=4, liblinear, max_iter=1000 and seed 42. Vocabulary, IDF and coefficients are fitted only on training.

Threshold candidates 0.35–0.90 were evaluated on validation only. Promotion required precision at least 95% on each source, false-positive rate no more than baseline + 0.2 percentage points, and recall no less than baseline − 1 percentage point. Among eligible thresholds, select greatest summed per-source recall, then lowest summed false-positive rate. Threshold 0.35 passed. The candidate was frozen before evaluating test data. Twelve synthetic golden probes verify exported JavaScript scores against Python to within 1e-10.

## Interpretation

See evidence/expanded-email-evaluation.json for separate source confusion matrices, aggregate results, latency and exact source hashes. On this mixture, model accuracy is 99.01%; complete-extension accuracy is 98.17%. Rules add 67 false alerts beyond the model with the same 15 misses. This is a measured trade-off, not a claim that combining checks always improves classification accuracy.

Private college messages were not used to fit the classifier. Six previously inspected redacted excerpts are reused as regression cases only, not evidence of representative accuracy. Synthetic attack mutations and QuoteGuard fixtures are authored checks, not an independent research benchmark. Future evaluation needs modern, independently sourced and manually adjudicated messages, temporal holdouts, subgroup results and prospective false-positive measurement.

Conversation is a separate component. Guided mode uses evidence tools; optional Gemini Nano only interprets a question into a bounded topic. It never trains on the mailbox or determines the safety verdict. Adapter tests are not measurements of Nano’s conversational accuracy. [Chrome Prompt API documentation](https://developer.chrome.com/docs/ai/prompt-api).

## Existing source provenance and historical baseline

The following describes the original NB release. Its training report is preserved at archive/v2.5-before-assistant/evidence/model-training.json; current results are the v3 files above.

# Public email dataset and model card

Source: [Phishing Email Detection by Cyber Cop](https://www.kaggle.com/datasets/subhajournal/phishingemails).
Download mirror: [zefang-liu/phishing-email-dataset](https://huggingface.co/datasets/zefang-liu/phishing-email-dataset).
Pinned revision: 34085a032c123ca237f314a01a67909cdea35e34.
The mirror declares LGPL-3.0 and identifies the Kaggle source. Raw corpus files remain local and are excluded from release archives. Preserve attribution and review upstream terms before public distribution.

## What these labels mean

The source labels are Safe Email and Phishing Email. Visible positive examples include ordinary promotional spam, not just credential theft. Therefore this is a historical mixed spam/phishing screening benchmark. It is not a clean, contemporary phishing ground truth or a university email dataset. Original sender consent and complete collection provenance cannot be independently established from the mirror.

Raw email text is treated as untrusted data. No URLs are visited, attachments executed or dataset scripts imported. Training uses a CSV only. Original text is never included in screenshots or error reports; errors are reported as hashes.

## Preparation and split

The pipeline applies NFKC, lowercases, removes selected zero-width characters, and limits each example to the same 6,000-character analysis window. Empty/very short and invalid-label rows are removed. Exact normalized duplicates are collapsed; conflicting duplicate labels are removed.

For additional leakage control, groups are hashes of the first 160 tokens after replacing URLs, addresses and numbers. GroupShuffleSplit assigns approximately 70% to training, 15% to validation and 15% to testing using fixed seeds 42 and 43. Groups cannot cross splits. This heuristic does not catch every paraphrase or near duplicate. It is not a time-based or external-source split.

## Model and selection

Multinomial Naive Bayes uses counts of unigrams and bigrams, minimum document frequency 3, at most 12,000 features and alpha 1. Vocabulary and weights are fitted only on training. The threshold is selected only on validation: maximize recall among candidates achieving at least 95% precision; if none qualify, choose the highest-precision candidate. The test split is evaluated only after selection. No hyperparameters are tuned against the test result.

The JavaScript model implements the same inference locally. Its score is not a calibrated fraud probability. It can suggest Needs review; it cannot authenticate a sender or declare mail safe.

See archive/v2.5-before-assistant/evidence/model-training.json for exact counts, source checksum, thresholds and reproducibility details. See evidence/public-email-evaluation.json for held-out confusion matrices, precision, recall, F1, false-positive rate and accuracy of rules, model and combined screening. These modes share the same test input. Needs review and Suspicious email both count as flagged.

## Appropriate claims

Report these results as performance on this specific frozen benchmark. Production effectiveness requires newer independently sourced data, manual label auditing, current Gmail extraction tests and prospective false-positive measurement. Do not market the result as a real-world detection guarantee.


## v2.1 calibration update

Standalone HTTP links are informational; other warning rules and model weights are unchanged. See ALERT_CALIBRATION.md for validation-based diagnosis and reused-test results. The v2.0 holdout result is preserved; v2.1 results must not be described as a new independent holdout.
