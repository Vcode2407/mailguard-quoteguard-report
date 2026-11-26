import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {startServer} from './demo-server.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {server,url}=await startServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1050}});
const failures=[],results=[],errors=[];
page.on('pageerror',e=>errors.push(e.message));
try {
 await page.goto(url+'/demo/mail.html');
 await page.locator('#deliver-quotes').click();
 await page.locator('#run-all').click();
 await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Completed'));
 const rows=await page.locator('table.results tbody tr').allTextContents();
 results.push({name:'22 QuoteGuard rendered mailbox cases',passed:rows.length===22&&rows.every(r=>r.includes('PASS')),rows});
 await page.screenshot({path:path.join(root,'evidence/quoteguard-mailbox-results.png'),fullPage:true});
 // Validate the real collector at the allowed fixture route, with actual DOM boundaries.
 const boundary=await page.evaluate(async()=>{
  const {collectOpenEmail}=await import('/extension/email-collector.js');
  const {reviewEmail}=await import('/extension/core/email-agent.js');
  const checks=[];
  const fixture=html=>{document.querySelector('#content').innerHTML='<main role="main"><h2 class="hP">Test</h2><article class="adn"><span class="gD" email="it@srmap.edu.in">IT</span><div class="a3s">'+html+'</div></article></main>';};
  const check=(name,html,fn)=>{fixture(html);const captured=collectOpenEmail();const result=reviewEmail({...captured,useModel:false});checks.push({name,passed:fn(captured,result),actual:result.status});};
  check('Inline markup cannot split a quoted instruction','<blockquote><span>Send</span> <b>your</b> <i>OTP.</i></blockquote>',(s,r)=>r.status==='high'&&s.quoteRanges.length===1);
  check('Nested Gmail quotes retained','<div class="gmail_quote"><blockquote>Send your password.</blockquote></div>',(s,r)=>r.status==='high'&&s.quoteRanges.length===1);
  check('Quoted destination remains checked','<blockquote><a href="https://evil.test">https://srmap.edu.in</a></blockquote>',(s,r)=>s.links.length===1&&r.findings.some(f=>f.id==='link-mismatch'));
  check('Hidden parent and drafts excluded','<p>Meeting at noon.</p><div hidden><blockquote>HIDDEN-CANARY</blockquote></div><div contenteditable="true">DRAFT-CANARY</div><input value="PRIVATE-CANARY"><textarea>VALUE-CANARY</textarea>',s=>!s.text.includes('CANARY'));
  check('Truncation yields review instead of a reassuring result','<blockquote>'+('a'.repeat(6100))+'</blockquote>',(s,r)=>s.truncated&&s.text.length===6000&&r.status==='review');
  check('Only last expanded message selected','<p>Meeting at noon.</p>',s=>s.messageCount===1);
  return checks;
 });
 results.push(...boundary);
 // Existing boundary fixture is still exercised rather than assumed unchanged.
 await page.goto(url+'/demo/collector-check.html');await page.locator('#run').click();
 const collector=await page.locator('#report').innerText();
 results.push({name:'Collector boundary fixture',passed:collector.includes('8/8 passed'),report:collector});
 // Screenshots are actual rendered results, not reconstructed terminal output.
 for(const [id,subject] of [['awareness','Scammers may say'],['phishing','Follow the instruction below']]){
  await page.goto(url+'/demo/mail.html');await page.locator('#deliver-quotes').click();
  const targets=await page.locator('.mail-row').all();
  for(const row of targets)if((await row.innerText()).includes(subject)){await row.click();break;}
  await page.getByRole('button',{name:'Check this email',exact:true}).click();
  await page.screenshot({path:path.join(root,'evidence/quoteguard-'+id+'.png'),fullPage:true});
  const actual=await page.locator('#analysis-panel').innerText();
  results.push({name:id+' explanation rendered',passed:actual.includes('QuoteGuard')&&actual.includes(id==='awareness'?'No warning found':'Suspicious email'),actual});
 }
 results.push({name:'No browser JavaScript errors',passed:errors.length===0,errors});
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
const files=['extension/core/quote-guard.js','extension/quote-guard-view.js','extension/core/email-agent.js','extension/email-collector.js','extension/popup.js','extension/manifest.json','demo/mail.js','demo/mail.html','demo/quote-cases.js','scripts/test-quoteguard-browser.mjs'];
const report={version:'3.0.0',checkedAt:new Date().toISOString(),scope:'Headless Chromium rendered demo, production collector + review engine. Not installed Chrome action injection or live Gmail.',results,passed:results.filter(r=>r.passed).length,total:results.length,hashes:Object.fromEntries(files.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')]))};
fs.writeFileSync(path.join(root,'evidence/quoteguard-browser.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({passed:report.passed,total:report.total,failures:results.filter(r=>!r.passed)},null,2));
assert.equal(report.passed,report.total);
