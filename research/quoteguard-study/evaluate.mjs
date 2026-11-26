import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {performance} from 'node:perf_hooks';import {fileURLToPath} from 'node:url';
import {methodNames,runMethod,quoteSpans} from './methods.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
const mode=process.argv[2];if(!['development','final'].includes(mode))throw Error('Specify development or final');
const out=path.join(here,'results',mode+(mode==='development'&&process.argv[3]==='2'?'-2':'')+'.json');if(fs.existsSync(out))throw Error('Existing run preserved; do not silently overwrite or retune on test data.');
const sources=['research/quoteguard-study/protocol.json','research/quoteguard-study/methods.mjs','research/quoteguard-study/evaluate.mjs','research/quoteguard-study/prepare_dataset.py','research/quoteguard-study/dataset/constructed.json','extension/core/email-agent.js','extension/core/quote-guard.js','extension/core/request-audit.js','extension/core/text-model.js','extension/core/model-data.js'];
const hashes=Object.fromEntries(sources.map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex')]));
const rows=JSON.parse(fs.readFileSync(path.join(here,'dataset/constructed.json'))).filter(r=>mode==='development'?r.split==='development':r.split!=='development');
const sets=mode==='development'?{development:rows}:{validation:rows.filter(r=>r.split==='validation'),test:rows.filter(r=>r.split==='test'),external:JSON.parse(fs.readFileSync(path.join(root,'data/quoteguard-study/external.json')))};
const results={};for(const [set,examples]of Object.entries(sets)){
 const predictions=[];
 for(const row of examples){
  const methods={};for(const name of methodNames){const start=performance.now();methods[name]={...runMethod(name,row),latencyMs:performance.now()-start};}
  predictions.push({id:row.id,family:row.family||row.cluster,cluster:row.cluster,label:row.label,variant:row.variant||'original',style:row.style||row.mime,hasQuote:quoteSpans(row).length>0,methods});
 }
 results[set]=predictions;console.log(set+': '+predictions.length+' rows, '+methodNames.length+' sequential methods');
}
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({mode,date:'2026-11-20',node:process.version,methods:methodNames,hashes,results},null,2));
console.log('Saved '+out);
