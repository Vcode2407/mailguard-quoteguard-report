import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
import {startServer} from '../../scripts/demo-server.mjs';import {runMethod} from './methods.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
const rows=JSON.parse(fs.readFileSync(path.join(here,'dataset/constructed.json')));
// Deterministic sample: one request family per scenario; every variant, not cherry-picked after results.
const selected=rows.filter(r=>Number(r.family.slice(4,6))===Number(r.cluster.slice(-2))%10);
const {server,url}=await startServer();const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1100,height:800}});const out=[];let blocked=0;
await page.route('**/*',route=>{if(route.request().url().startsWith(url+'/'))return route.continue();blocked++;return route.abort();});
try{
 await page.goto(url+'/demo/mail.html');
 for(const row of selected){
  const capture=await page.evaluate(async html=>{document.body.innerHTML='<div data-mailguard-lab><main role="main"><h2 class="hP">Controlled study message</h2><article class="adn"><span class="gD" email="lab@example.test">Lab</span><div class="a3s">'+html+'</div></article></main></div>';const {collectOpenEmail}=await import('/extension/email-collector.js');return collectOpenEmail();},row.html);
  if(capture.error)throw Error(capture.error);
  const textResult=runMethod('quoteguard-v2',row),browserResult=runMethod('quoteguard-v2',{...capture,subject:''});
  out.push({id:row.id,split:row.split,style:row.style,label:row.label,textStatus:textResult.status,browserStatus:browserResult.status,sameDecision:textResult.status===browserResult.status,quoteGroups:capture.quoteRanges.length,visibleRequestRetained:capture.text.includes(row.variant==='ordinary'?'The scheduled meeting begins at ten.':row.request)});
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
const files=['research/quoteguard-study/methods.mjs','research/quoteguard-study/browser_audit.mjs','extension/email-collector.js'];
const report={date:'2026-11-20',scope:'192 deterministic authored HTML fixtures in installed Chrome headless, production collector, research candidate; not live Gmail or original MIME rendering.',rows:out.length,decisionDisagreements:out.filter(r=>!r.sameDecision).length,missingVisibleRequests:out.filter(r=>!r.visibleRequestRetained).length,blockedRequests:blocked,results:out,hashes:Object.fromEntries(files.map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex')]))};
fs.writeFileSync(path.join(here,'results/browser-audit.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({...report,results:undefined,hashes:undefined},null,2));
