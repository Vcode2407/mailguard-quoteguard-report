import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url));const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(pathToFileURL(path.join(here,'annotation/review.html')).href);
 assert.match(await page.locator('#position').innerText(),/of 960/);
 await page.locator('#reviewer').fill('AUTOMATED-UI-TEST-NOT-A-HUMAN');await page.locator('#label').selectOption('ambiguous');await page.locator('#notes').fill('UI fixture only; never use this as research annotation.');
 const first=await page.locator('#message').innerText();await page.locator('#next').click();assert.notEqual(await page.locator('#message').innerText(),first);await page.locator('#prev').click();assert.equal(await page.locator('#label').inputValue(),'ambiguous');
 const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();const download=await downloadPromise;const raw=JSON.parse(fs.readFileSync(await download.path(),'utf8'));assert.equal(raw.reviewer,'AUTOMATED-UI-TEST-NOT-A-HUMAN');assert.equal(raw.items.length,1);assert.ok(!('expected' in raw.items[0]));assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(here,'results/annotation-ui-check.json'),JSON.stringify({date:'2026-11-20',passed:true,scope:'Open, label, navigate, restore and export flow. Test download was temporary and is not a human annotation.',items:960},null,2));console.log('Annotation interface passed; no research annotations fabricated.');
}finally{await browser.close();}
