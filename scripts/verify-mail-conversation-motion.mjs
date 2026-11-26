import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {startServer} from './demo-server.mjs';

const directory='evidence/mail-conversation-motion-2026-11-23';
await fs.mkdir(directory,{recursive:true});
const {server,url}=await startServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1050},recordVideo:{dir:directory,size:{width:1440,height:1050}}});
const page=await context.newPage(),checks=[],errors=[];
let intentionalFailure=false;
page.on('pageerror',e=>{if(!intentionalFailure)errors.push(e.message);});
page.on('console',m=>{if(m.type()==='error'&&!intentionalFailure)errors.push(m.text());});
const check=(name,value)=>{checks.push({name,passed:Boolean(value)});assert.ok(value,name);};
async function open(id){
  await page.locator(`.message-open[aria-label$="— ${id}"]`).click();
  await page.getByRole('button',{name:'Review with MailGuard',exact:true}).click();
}
async function analyze(){
  await page.getByRole('button',{name:'Analyze email',exact:true}).click();
  await page.locator('[aria-label="Actual verdict"]').waitFor();
}
try{
 await page.goto(url+'/demo/mail.html');
 await open('full-awareness');
 await page.evaluate(()=>{
   window.activity=[];
   new MutationObserver(()=>{
     const panel=document.querySelector('#analysis-panel');
     activity.push({busy:panel?.getAttribute('aria-busy'),steps:[...document.querySelectorAll('.review-steps li')].map(n=>n.dataset.state),title:panel?.querySelector('.review-copy strong')?.textContent});
   }).observe(document.querySelector('#analysis-panel'),{subtree:true,attributes:true,childList:true});
 });
 await analyze();
 check('Awareness verdict preserved with worker analysis',await page.locator('[aria-label="Actual verdict"] h3').innerText()==='No warning found');
 check('Actual reading and analysis stages recorded',await page.evaluate(()=>activity.some(r=>r.steps[0]==='active')&&activity.some(r=>r.steps[1]==='active')&&activity.some(r=>r.steps[2]==='active')));
 check('All checklist items complete and controls unlocked',await page.locator('.review-steps [data-state=done]').count()===3&&await page.getByRole('button',{name:'Back to inbox',exact:true}).isEnabled());
 await page.getByRole('button',{name:'Why this result?',exact:true}).click();
 await page.locator('.conversation-bubble[data-state=revealing]').waitFor();
 check('Reply reveals text progressively and blocks duplicate questions',await page.locator('.reveal-answer').isVisible()&&await page.getByRole('button',{name:'Why this result?',exact:true}).isDisabled());
 await page.screenshot({path:directory+'/awareness-reply-loading.png'});
 await page.getByRole('button',{name:'Show full answer',exact:true}).click();
 await page.locator('.conversation-bubble[data-state=complete]').waitFor();
 check('Full answer available with a user turn',await page.locator('.conversation-bubble.user').count()===1&&(await page.locator('.conversation-bubble.assistant p').innerText()).length>40);
 await page.screenshot({path:directory+'/awareness-complete.png',animations:'disabled'});
 await page.getByRole('button',{name:'Quoted text',exact:true}).click();
 await page.locator('.conversation-bubble[data-state=revealing]').waitFor();
 await page.getByRole('button',{name:'Back to inbox',exact:true}).click();
 await open('full-quoted');await analyze();
 check('Endorsed quoted phishing still detected',await page.locator('[aria-label="Actual verdict"] h3').innerText()==='Suspicious email');
 check('Previous conversation does not leak to another message',await page.locator('#chat-answer').innerText()==='');
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.getByRole('button',{name:'Quoted text',exact:true}).click();
 await page.locator('.conversation-bubble[data-state=complete]').waitFor();
 check('Reduced motion gives complete answer without a moving cursor',await page.locator('.reveal-answer').isHidden()&&await page.locator('.conversation-bubble.assistant').getAttribute('data-state')==='complete');
 await page.screenshot({path:directory+'/phishing-complete.png',animations:'disabled'});
 await page.setViewportSize({width:390,height:844});
 check('Mobile view has no page overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:directory+'/mobile-conversation.png',animations:'disabled'});
 check('No unexpected browser errors',errors.length===0);
 // Simulate a worker-load failure, without altering detector outputs or training data.
 intentionalFailure=true;
 await page.goto(url+'/demo/mail.html');
 await page.route('**/demo/review-worker.js',route=>route.abort());
 await open('full-awareness');
 await page.getByRole('button',{name:'Analyze email',exact:true}).click();
 await page.locator('.review-motion[data-phase=stopped]').waitFor();
 check('Worker failure shows an error and unlocks retry',await page.locator('.review-error').isVisible()&&await page.getByRole('button',{name:'Analyze email',exact:true}).isEnabled()&&await page.locator('[aria-label="Actual verdict"]').count()===0);
 await page.unroute('**/demo/review-worker.js');
 await analyze();
 check('Retry recovers with only one activity panel',await page.locator('.review-motion').count()===1&&await page.locator('.review-error').count()===0);
}finally{
 await fs.writeFile(directory+'/checks.json',JSON.stringify({scope:'Chrome headless demo website; same detector running in a module worker. Not an installed-toolbar test or corpus evaluation.',checks,errors},null,2));
 console.log(JSON.stringify({checks,errors},null,2));
 await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));
}
