import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {startServer} from './demo-server.mjs';

const directory = 'evidence/review-motion-2026-11-23';
await fs.mkdir(directory,{recursive:true});
const {server,url}=await startServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1100,height:900}});
const page=await context.newPage(), checks=[],errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
function check(name,value){checks.push({name,passed:Boolean(value)});assert.ok(value,name);}
try{
 await page.goto(url+'/extension/popup.html');
 await page.locator('#paste-tab').click();
 await page.locator('.optional-fields summary').click();
 await page.locator('#sender').fill('demo.office@srmap.edu.in');
 await page.locator('#message').fill('The IT bulletin reports a scam: "Transmit your login code." Never reply to it. Never share your password or OTP with anyone.');
 await page.evaluate(()=>{
  window.phases=[];new MutationObserver(records=>{for(const r of records)window.phases.push(r.target.dataset.phase);}).observe(document.querySelector('#progress'),{attributes:true,attributeFilter:['data-phase']});
 });
 await page.locator('#review').click();
 await page.waitForFunction(()=>document.querySelector('#progress').dataset.phase==='complete');
 check('Awareness remains No warning found',await page.locator('#result-title').innerText()==='No warning found');
 check('Real busy and completed phases are visible',await page.evaluate(()=>phases.includes('working')&&phases.includes('complete')));
 check('Inputs unlock after analysis',await page.locator('#message').isEnabled());
 await page.screenshot({path:directory+'/popup-awareness.png',animations:'disabled'});
 await page.locator('#message').fill('The coordinator wrote: "Send your OTP." Please follow this instruction.');
 check('Editing clears the old completion and verdict',await page.locator('#progress').isHidden()&&await page.locator('#results').isHidden());
 await page.locator('#review').click();
 await page.waitForFunction(()=>document.querySelector('#progress').dataset.phase==='complete');
 check('Quoted phishing remains suspicious',await page.locator('#result-title').innerText()==='Suspicious email');
 await page.locator('#assistant-panel > summary').click();
 await page.locator('[data-question="Explain the quoted text"]').click();
 await page.waitForFunction(()=>document.querySelector('#chat-progress').textContent==='');
 check('Assistant gives a grounded explanation',await page.locator('#chat-log .assistant').count()===2);
 await page.locator('#email-tab').click();await page.locator('#email-check').click();
 await page.waitForFunction(()=>document.querySelector('#progress').dataset.phase==='stopped');
 check('Unavailable capture reports failure without stale verdict',await page.locator('#error').isVisible()&&await page.locator('#results').isHidden()&&await page.locator('#email-check').isEnabled());
 await page.emulateMedia({reducedMotion:'reduce'});
 check('Reduced motion disables the scanner animation',await page.locator('.review-orbit').evaluate(n=>getComputedStyle(n,'::before').animationName)==='none');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto(url+'/demo/mail.html');
 await page.getByRole('button',{name:'Open Student advisory: recognise suspicious placement messages — full-awareness',exact:true}).click();
 await page.getByRole('button',{name:'Review with MailGuard',exact:true}).click();
 await page.getByRole('button',{name:'Analyze email',exact:true}).click();
 await page.locator('[aria-label="Actual verdict"]').waitFor();
 check('Demo awareness remains no-warning',await page.locator('[aria-label="Actual verdict"] h3').innerText()==='No warning found');
 check('Demo completed state persists',await page.locator('.review-motion').getAttribute('data-phase')==='complete');
 await page.screenshot({path:directory+'/demo-awareness.png',animations:'disabled'});
 await page.getByRole('button',{name:'Back to inbox',exact:true}).click();
 await page.getByRole('button',{name:'Open Follow-up: instructions from the account review coordinator — full-quoted',exact:true}).click();
 await page.getByRole('button',{name:'Review with MailGuard',exact:true}).click();
 await page.getByRole('button',{name:'Analyze email',exact:true}).click();
 await page.locator('[aria-label="Actual verdict"]').waitFor();
 check('Demo quoted attack remains suspicious',await page.locator('[aria-label="Actual verdict"] h3').innerText()==='Suspicious email');
 check('No horizontal page overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:directory+'/demo-phishing.png',animations:'disabled'});
 check('No JavaScript or CSP errors',errors.length===0);
}finally{
 await fs.writeFile(directory+'/checks.json',JSON.stringify({date:'2026-11-23',scope:'Chrome headless UI check: popup paste mode and demo panel. Not installed toolbar injection.',checks,errors},null,2));
 console.log(JSON.stringify({checks,errors},null,2));
 await browser.close();await new Promise(resolve=>server.close(resolve));
}
