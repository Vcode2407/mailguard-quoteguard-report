import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { analyze } from '../extension/core/analyzer.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const raw = await fs.readFile(path.join(root, 'data/challenge.json'));
const cases = JSON.parse(raw);
const outputs = [];
for (const useModel of [false, true]) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  const rows = [];
  for (const example of cases) {
    const start = performance.now();
    const result = analyze({ ...example.input, useModel, now: new Date('2026-10-27T00:00:00Z') });
    const durationMs = performance.now() - start;
    const predictedReview = result.status !== 'unverified';
    if (example.expectedReview && predictedReview) tp++;
    else if (!example.expectedReview && predictedReview) fp++;
    else if (!example.expectedReview && !predictedReview) tn++;
    else fn++;
    rows.push({ id: example.id, category: example.category, expectedReview: example.expectedReview, predictedReview, status: result.status, reasons: result.findings.map(f => f.id), durationMs });
  }
  const precision = tp / Math.max(1, tp + fp);
  const recall = tp / Math.max(1, tp + fn);
  const durations = rows.map(row => row.durationMs).sort((a, b) => a - b);
  outputs.push({ mode: useModel ? 'rules-plus-model' : 'rules-only', tp, fp, tn, fn, precision, recall, f1: 2 * precision * recall / Math.max(1e-12, precision + recall), meanDurationMs: durations.reduce((a,b)=>a+b,0)/durations.length, p95DurationMs: durations[Math.ceil(durations.length * .95)-1], disagreements: rows.filter(row => row.expectedReview !== row.predictedReview), rows });
}
const files = ['extension/core/analyzer.js','extension/core/text-model.js','extension/core/model-data.js','extension/core/sources.js','data/challenge.json'];
const hashes = {};
for (const file of files) hashes[file] = crypto.createHash('sha256').update(await fs.readFile(path.join(root,file))).digest('hex');
const report = { measuredAt: new Date().toISOString(), node: process.version, cases: cases.length, positive: cases.filter(row=>row.expectedReview).length, negative: cases.filter(row=>!row.expectedReview).length, claim: 'Detection of author-labelled reasons for verification in a synthetic challenge set. These are not real-world scam-detection rates or a user study.', dataSha256: crypto.createHash('sha256').update(raw).digest('hex'), hashes, outputs };
await fs.mkdir(path.join(root,'evidence'), { recursive:true });
await fs.writeFile(path.join(root,'evidence/evaluation.json'), JSON.stringify(report,null,2));
console.log(JSON.stringify({ cases: report.cases, claim: report.claim, outputs: outputs.map(({rows,...rest})=>rest) },null,2));
