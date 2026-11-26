import fs from 'node:fs/promises';import {makeSuite} from './passport-fixtures.mjs';
const secretFile=new URL('../private/request-passport-key.json',import.meta.url);let privateKey;
try{const jwk=JSON.parse(await fs.readFile(secretFile,'utf8'));privateKey=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},true,['sign']);}catch(error){if(error.code!=='ENOENT')throw error;const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);privateKey=pair.privateKey;await fs.mkdir(new URL('../private/',import.meta.url),{recursive:true});await fs.writeFile(secretFile,JSON.stringify(await crypto.subtle.exportKey('jwk',privateKey)),{mode:0o600});}
const privateJwk=await crypto.subtle.exportKey('jwk',privateKey);const {d,...publicKey}=privateJwk;publicKey.key_ops=['verify'];
const registry=[{issuer:'mailguard-demo',keyId:'demo-1',label:'Local demonstration issuer — not SRM University–AP',publicKey,origins:['http://127.0.0.1:8767'],revoked:false}];
await fs.writeFile(new URL('../extension/core/passport-trust.js',import.meta.url),"// Demo key only; never fetched from a page.\nexport const passportTrust = "+JSON.stringify(registry,null,2)+";\n");
const now=Date.now();const cases=await makeSuite(now,privateKey);await fs.writeFile(new URL('../demo/passport-cases.json',import.meta.url),JSON.stringify({issuedAt:now,expiresAt:now+3600000,cases},null,2));
console.log('Local demonstration contracts created. Valid for one hour. Reload the extension if the demo key is new. Private key stays in private/.');
