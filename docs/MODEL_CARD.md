# Dataset and model card

Model: `synthetic-nb-1.0`. Training library: scikit-learn 1.7.2. Inference: local JavaScript. No generative AI or remote API is used at runtime.

## Data

All 160 examples were authored for this project using invented requests and `.test` destinations. No university emails, inboxes, student records or confirmed incident datasets were collected. A positive label means **a reason for extra verification**, not confirmed fraud.

| Split | Review | Routine | Purpose |
|---|---:|---:|---|
| Training | 40 | 40 | Fit token vocabulary and classifier |
| Development | 10 | 10 | Choose threshold |
| Challenge | 30 | 30 | Compare final rules and hybrid system |

The challenge set was not used for fitting or threshold selection. Exact duplicates across splits are checked. These splits are not independently collected: shared authorship and recurring language patterns are major limitations. The challenge includes URLs and form categories as well as text. The text model alone does not see those other fields.

## Method

CountVectorizer uses lowercased normalized English unigrams and bigrams. MultinomialNB uses alpha=1.0. Training produced 973 features. The threshold was selected from 0.75, 0.85, 0.90, 0.95 and 0.98 on development data, requiring precision of at least 0.8, then preferring higher F1 and a higher threshold on a tie. The selected value is 0.90. Inference also requires at least three matched feature occurrences and five generated features. JavaScript/Python prediction parity is tested.

The classifier sums log prior and count-weighted feature log probabilities. Its normalized class score is uncalibrated and must not be presented as a fraud probability. The user sees an experimental review explanation rather than a numerical confidence claim.

## Challenge results

| Mode | TP | FP | TN | FN | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Rules only | 25 | 0 | 30 | 5 | 100.0% | 83.3% | 90.9% |
| Rules + model | 30 | 1 | 29 | 0 | 96.8% | 100.0% | 98.4% |

TP means an author-labelled review case was flagged; FP means a routine case was flagged. Recall=TP/(TP+FN); precision=TP/(TP+FP); F1 is their harmonic mean. The mode includes both review and high-priority results as positive. `evidence/evaluation.json` contains every prediction and source hashes.

Rules missed P23-P27: paraphrases about secret mobile digits, government identification, mailbox credentials and similar requests. The model recovered them on this set. It also flagged N16, a harmless warning: "Your security code should stay private. Never forward it to another person." That error remains in the evaluation and demonstration. It was not patched away after seeing the final results.

Recorded per-call timings are informal Node measurements. Warm-up and execution order affect them; they are not end-to-end browser latency benchmarks. The development score and challenge percentages are not population estimates, proof of production readiness or comparisons with published systems.

## Reproducibility

`scripts/train_model.py` writes coefficients and training provenance. `scripts/evaluate.mjs` runs both modes. Run one check at a time. Preserve the challenge results when investigating errors; use newly collected data for future iterations. `requirements-dev.txt` pins the training library; `evidence/model-training.json` records the dataset and model hashes. The final package includes a SHA-256 manifest.
