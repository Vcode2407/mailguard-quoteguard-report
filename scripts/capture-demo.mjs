// Capture real installed-extension UI. No screenshots are drawn or composited.
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './demo-server.mjs';
import { attachTarget } from './cdp-target.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'evidence/browser');
const { server, url } = await startServer();
let context;
try {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'aoc-capture-'));
  const extension = path.join(root, 'extension');
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium', executablePath: process.env.CHROMIUM_PATH || undefined,
    headless: true, viewport: { width: 1180, height: 850 },
    args: [`--load-extension=${extension}`, `--disable-extensions-except=${extension}`, '--enable-unsafe-extension-debugging']
  });
  const lab = context.pages()[0];
  await lab.goto(url);
  const cdp = await context.browser().newBrowserCDPSession();
  const id = (await cdp.send('Extensions.getExtensions')).extensions.find(e => e.name.startsWith('Admission Offer Checker')).id;
  const tab = (await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }, { exclude: true }] })).targetInfos.find(t => t.url === lab.url());
  if (!tab) throw new Error('Local lab tab target was not found');
  await cdp.send('Extensions.triggerAction', { id, targetId: tab.targetId });
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    target = (await cdp.send('Target.getTargets', { filter: [{}] })).targetInfos.find(t => t.type === 'page' && t.url === `chrome-extension://${id}/popup.html`);
    if (!target) await new Promise(r => setTimeout(r, 50));
  }
  if (!target) throw new Error('Extension popup did not open');
  const popup = await attachTarget(cdp, target.targetId);
  const result = await popup.send('Runtime.evaluate', {
    expression: `new Promise((resolve,reject)=>{let n=0,clicked=false;const t=setInterval(()=>{const b=document.querySelector('#page-check');if(b&&!clicked){b.click();clicked=true;}const r=document.querySelector('#results');if(r&&!r.hidden){clearInterval(t);resolve({status:r.dataset.status,text:r.innerText});}else if(++n>100){clearInterval(t);reject(new Error('No result'));}},50)})`,
    awaitPromise: true, returnByValue: true
  });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  // Action popups have a native viewport height limit. Capture the visible lower
  // viewport rather than requesting an unsupported full-height surface.
  await popup.send('Runtime.evaluate', { expression: 'window.scrollTo(0, document.body.scrollHeight)' });
  await new Promise(r => setTimeout(r, 150));
  const shot = await popup.send('Page.captureScreenshot', { captureBeyondViewport: false, fromSurface: true });
  await fs.writeFile(path.join(out, '03-live-page-check.png'), Buffer.from(shot.data, 'base64'));
  await popup.close();
  await cdp.send('Target.closeTarget', { targetId: target.targetId });
  const full = await context.newPage();
  await full.setViewportSize({ width: 460, height: 950 });
  await full.goto(`chrome-extension://${id}/popup.html`);
  const cases = JSON.parse(await fs.readFile(path.join(root, 'data/challenge.json'), 'utf8'));
  await full.locator('#message').fill(cases.find(c => c.id === 'N16').input.text);
  await full.locator('#review').click();
  await full.screenshot({ path: path.join(out, '05-model-false-alarm.png'), fullPage: true });
  await fs.writeFile(path.join(out, 'capture-notes.json'), JSON.stringify({ capturedAt: new Date().toISOString(), browser: await context.browser().version(), files: { '03-live-page-check.png': 'Actual toolbar popup, scrolled to the lower viewport after live page inspection', '05-model-false-alarm.png': 'Installed extension opened as a full-height tab; real N16 challenge output' }, actionResult: result.result.value }, null, 2));
  console.log('Captured the action popup and the observed model false alarm.');
} finally {
  if (context) await context.close();
  await new Promise(r => server.close(r));
}
