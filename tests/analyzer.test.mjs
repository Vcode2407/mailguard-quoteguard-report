import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { analyze, inspectUrl, exportSummary } from '../extension/core/analyzer.js';
import { predictReview } from '../extension/core/text-model.js';

const baseline = input => analyze({ ...input, useModel: false });
test('only exact university host and its subdomains match the reference', () => {
  for (const url of ['https://srmap.edu.in/', 'https://applications.srmap.edu.in/', 'https://WWW.SRMAP.EDU.IN./']) assert.equal(inspectUrl(url).official, true);
  for (const url of ['https://srmap.edu.in.evil.test/', 'https://notsrmap.edu.in/', 'https://example.org/?url=srmap.edu.in']) assert.equal(inspectUrl(url).official, false);
});
test('userinfo cannot disguise an external destination', () => {
  const result = baseline({ url: 'https://srmap.edu.in:secret@external.test/?token=PRIVATE' });
  assert.equal(result.status, 'high');
  assert.deepEqual(result.destinations, [{ origin: 'https://external.test', universityDomain: false }]);
  assert.ok(!JSON.stringify(result).includes('PRIVATE'));
  assert.ok(!JSON.stringify(result).includes(':secret@'));
});
test('unsafe schemes and malformed addresses are rejected', () => {
  for (const value of ['javascript:alert(1)', 'data:text/html,test', 'file:///C:/private', 'not a url']) assert.equal(inspectUrl(value).valid, false);
});
test('unknown HTTPS destination alone does not accuse a sender', () => assert.equal(baseline({ url: 'https://third-party.test/' }).status, 'unverified'));
test('identity harvesting without payment triggers review', () => {
  const result = baseline({ text: 'Please upload your ID image and provide your date of birth.', url: 'https://form.test/' });
  assert.equal(result.status, 'high');
  assert.ok(result.findings.some(f => f.id === 'identity-request'));
});
test('official domain never bypasses sensitive-data rules', () => {
  assert.equal(baseline({ url: 'https://www.srmap.edu.in/', fields: ['identity'] }).status, 'review');
  assert.equal(baseline({ url: 'https://www.srmap.edu.in/', text: 'Send your OTP to our agent.' }).status, 'high');
});
test('external form action is checked even on a known host', () => assert.equal(baseline({ url: 'https://www.srmap.edu.in/', fields: ['identity'], formActions: ['https://collector.test/'] }).status, 'high'));
test('explicit safety warnings do not trigger baseline request rules', () => {
  for (const text of ['Never share your OTP.', 'Do not upload your passport to unknown websites.', "Don't provide your bank details."]) assert.equal(baseline({ text }).status, 'unverified');
});
test('mixed warning and malicious instruction still yields a request finding', () => assert.equal(baseline({ text: 'Never share secrets. Send your password to our agent.' }).status, 'high'));
test('a warning against personal payments is not a payment request', () => assert.equal(baseline({ text: 'Do not pay a personal account for an admission offer.' }).status, 'unverified'));
test('an unrelated warning cannot suppress an admission promise', () => assert.equal(baseline({ text: 'Do not share your OTP. We offer guaranteed admission without counselling.' }).status, 'review'));
test('normalizes full width letters and zero width characters', () => assert.equal(baseline({ text: 'Send your ＯＴＰ and pass\u200bword.' }).status, 'high'));
test('selected-link label mismatch is flagged', () => assert.equal(baseline({ links: [{ text: 'https://www.srmap.edu.in', href: 'https://other.test/' }] }).status, 'high'));
test('empty or ordinary input stays unverified, never safe', () => {
  const result = baseline({ text: 'The library opens tomorrow.' });
  assert.equal(result.authenticity, 'Unconfirmed');
  assert.equal(result.status, 'unverified');
  assert.ok(!result.title.toLowerCase().includes('safe'));
});
test('oversized inputs are bounded and disclose truncation', () => {
  const result = baseline({ text: 'a'.repeat(100000) });
  assert.ok(result.findings.some(f => f.id === 'truncated'));
});
test('stale sources are disclosed', () => assert.equal(baseline({ now: new Date('2027-03-01T00:00:00Z') }).sourceStale, true));
test('download excludes message, URL and personal values', () => {
  const result = analyze({ text: 'Send your password PRIVATE-CANARY', url: 'https://person.test/private-name?token=URL-CANARY' });
  const encoded = JSON.stringify(exportSummary(result));
  for (const secret of ['PRIVATE-CANARY', 'URL-CANARY', 'person.test', 'private-name']) assert.ok(!encoded.includes(secret));
});
test('JS model inference agrees with scikit-learn golden predictions', () => {
  const report = JSON.parse(fs.readFileSync(new URL('../evidence/model-training.json', import.meta.url)));
  for (const row of report.goldenPredictions) assert.ok(Math.abs(predictReview(row.text).score - row.score) < 1e-10);
});
test('no shared text between training, development and challenge sets', () => {
  const read = file => JSON.parse(fs.readFileSync(new URL(`../data/${file}`, import.meta.url)));
  const training = new Set(read('train.json').map(row => row[1].toLowerCase().trim()));
  const dev = new Set(read('development.json').map(row => row[1].toLowerCase().trim()));
  for (const text of dev) assert.ok(!training.has(text));
  for (const row of read('challenge.json')) {
    const text = row.input.text?.toLowerCase().trim();
    if (text) { assert.ok(!training.has(text)); assert.ok(!dev.has(text)); }
  }
});
test('manifest restricts permissions and forbids outbound analysis connections', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../extension/manifest.json', import.meta.url)));
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ['activeTab', 'scripting']);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.content_scripts, undefined);
  assert.equal(manifest.background, undefined);
  assert.match(manifest.content_security_policy.extension_pages, /connect-src 'none'/);
});
