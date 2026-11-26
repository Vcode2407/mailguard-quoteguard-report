import { MODEL } from './model-data.js';

export function tokenize(text) {
  const words = String(text).normalize('NFKC').toLowerCase().match(/[a-z][a-z0-9]{1,}/g) || [];
  return [...words, ...words.slice(1).map((word, i) => `${words[i]} ${word}`)];
}

// Inference for the MultinomialNB parameters exported by scikit-learn.
export function predictReview(text) {
  const features = tokenize(text);
  const scores = [...MODEL.classLogPrior];
  let matched = 0;
  for (const token of features) {
    const weights = Object.hasOwn(MODEL.weights, token) ? MODEL.weights[token] : null;
    if (!weights) continue;
    matched += 1;
    scores[0] += weights[0];
    scores[1] += weights[1];
  }
  const difference = Math.max(-700, Math.min(700, scores[0] - scores[1]));
  const score = 1 / (1 + Math.exp(difference));
  return {
    score,
    matched,
    review: matched >= 3 && features.length >= 5 && score >= MODEL.threshold,
    modelVersion: MODEL.version,
    label: 'Experimental review signal, not a probability of fraud'
  };
}
