import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import crypto from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));fs.mkdirSync(path.join(here,'results'),{recursive:true});
const existing=fs.readdirSync(path.join(here,'results')).filter(x=>/^unit-.*[.]json$/.test(x)).length;const n=existing+1;
console.log(JSON.stringify({check:'unit',attempt:n,meteredCalls:0,cloudCalls:0,parallelChecks:0}));
const files=fs.readdirSync(path.join(here,'tests')).filter(x=>x.endsWith('.test.mjs')).map(x=>path.join(here,'tests',x));
const r=spawnSync(process.execPath,['--test','--test-concurrency=1','--test-reporter=tap',...files],{encoding:'utf8'});
fs.writeFileSync(path.join(here,'results','unit-'+n+'.tap'),r.stdout+r.stderr);
fs.writeFileSync(path.join(here,'results','unit-'+n+'.json'),JSON.stringify({date:new Date().toISOString(),exitCode:r.status,files:files.map(f=>path.basename(f)),coreHash:crypto.createHash('sha256').update(fs.readFileSync(path.join(here,'extension/core/email-agent.js'))).digest('hex')},null,2));
console.log(r.stdout+r.stderr);process.exitCode=r.status??1;