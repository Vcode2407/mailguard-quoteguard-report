// Offline metadata verification. No form values, network calls or submission hooks.
const encoder=new TextEncoder();
export function canonical(value){
 if(value===null||typeof value==='boolean'||typeof value==='string')return JSON.stringify(value);
 if(typeof value==='number'&&Number.isSafeInteger(value))return String(value);
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&Object.getPrototypeOf(value)===Object.prototype)return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
 throw new Error('Unsupported contract value');
}
export async function digest(value){const b=await crypto.subtle.digest('SHA-256',encoder.encode(canonical(value)));return [...new Uint8Array(b)].map(n=>n.toString(16).padStart(2,'0')).join('');}
function exactKeys(o,keys){return o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).sort().join('|')===keys.slice().sort().join('|');}
function bounded(s,n){return typeof s==='string'&&s.length>0&&s.length<=n;}
export function validFields(fields){
 return Array.isArray(fields)&&fields.length>0&&fields.length<=64&&new Set(fields.map(f=>f?.name)).size===fields.length&&fields.every(f=>
 exactKeys(f,['name','tag','type','autocomplete','required','disabled','multiple'])&&bounded(f.name,100)&&['input','textarea','select'].includes(f.tag)&&bounded(f.type,40)&&typeof f.autocomplete==='string'&&f.autocomplete.length<=100&&['required','disabled','multiple'].every(k=>typeof f[k]==='boolean'));
}
function ordered(fields){return fields.slice().sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);}
function endpoint(raw){try{const u=new URL(raw);if(u.username||u.password||u.hash||!['https:','http:'].includes(u.protocol))return null;return u.href;}catch{return null;}}
function validContract(c){return exactKeys(c,['version','issuer','keyId','requestId','purpose','issuedAt','expiresAt','page','action','method','fields'])&&c.version===1&&bounded(c.issuer,100)&&bounded(c.keyId,100)&&bounded(c.requestId,100)&&bounded(c.purpose,200)&&Number.isSafeInteger(c.issuedAt)&&Number.isSafeInteger(c.expiresAt)&&endpoint(c.page)===c.page&&endpoint(c.action)===c.action&&c.method==='POST'&&validFields(c.fields);}
function decode(s){if(typeof s!=='string'||s.length>200||!/^[A-Za-z0-9_-]+$/.test(s))throw new Error('Invalid signature');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));}
export async function verifyPassport(envelope,evidence,registry,{now=Date.now(),previous=null}={}){
 const result={version:'1.0',status:'unverified',title:'Request not verified',signatureValid:false,reasons:[],changes:[],receipt:null,limit:'Point-in-time form metadata only. No input values are read. This does not authenticate email, inspect JavaScript/network traffic, prevent submission, or prove safety.'};
 const stop=(id,text,status='unverified')=>{result.status=status;result.reasons.push({id,text});return result;};
 if(!exactKeys(envelope,['algorithm','contract','signature'])||envelope.algorithm!=='ECDSA-P256-SHA256'||!validContract(envelope.contract))return stop('invalid-contract','The request record is missing, malformed or uses an unsupported format.');
 const c=envelope.contract;
 const issuer=registry.find(k=>k.issuer===c.issuer&&k.keyId===c.keyId&&!k.revoked);
 if(!issuer)return stop('unknown-issuer','This signing key is not independently pinned in MailGuard.');
 try{const key=await crypto.subtle.importKey('jwk',issuer.publicKey,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,decode(envelope.signature),encoder.encode(canonical(c))))return stop('bad-signature','The signature does not match the request record.','mismatch');}catch{return stop('bad-signature','The signature could not be verified.','mismatch');}
 result.signatureValid=true;result.issuer=issuer.label;result.purpose=c.purpose;result.requestId=c.requestId;
 if(!Number.isSafeInteger(now)||c.issuedAt>now||c.expiresAt<=now||c.expiresAt<=c.issuedAt||c.expiresAt-c.issuedAt>86400000)return stop('time-window','The signed request is expired, not yet valid or exceeds the one-day lifetime.');
 if(!Array.isArray(issuer.origins)||![c.page,c.action].every(u=>issuer.origins.includes(new URL(u).origin)))return stop('issuer-scope','The signed destination exceeds this issuer key’s locally pinned origin scope.','mismatch');
 if(!evidence||evidence.complete!==true||!validFields(evidence.fields)||!endpoint(evidence.page)||!endpoint(evidence.action)||typeof evidence.method!=='string')return stop('incomplete-evidence','One supported form is required. Frames, shadow roots, overrides or unreadable controls need manual review.');
 const issues=[];
 if(evidence.page!==c.page)issues.push({id:'page',text:'The page address differs from the signed page.'});
 if(evidence.action!==c.action)issues.push({id:'destination',text:'The form would submit to a different destination.'});
 if(evidence.method!==c.method)issues.push({id:'method',text:'The form submission method differs from the signed request.'});
 if(canonical(ordered(evidence.fields))!==canonical(ordered(c.fields)))issues.push({id:'fields',text:'The current field names or attributes differ from the signed field list.'});
 const sensitive=evidence.fields.filter(f=>f.type==='password'||/one-time-code|current-password|new-password/i.test(f.autocomplete)||/(?:^|[_-])(?:otp|password|passcode|pin|cvv|seed|recovery)(?:$|[_-])/i.test(f.name));
 if(sensitive.length)issues.push({id:'local-policy',text:'Local policy rejects account-secret fields even when the issuer signed them.'});
 const contractHash=await digest(c);const snapshotHash=await digest({page:evidence.page,action:evidence.action,method:evidence.method,fields:ordered(evidence.fields)});
 if(previous&&previous.version===1&&previous.contractHash&&previous.snapshotHash){if(previous.contractHash!==contractHash)result.changes.push('Signed request changed since the previous check.');if(previous.snapshotHash!==snapshotHash)result.changes.push('Form metadata changed since the previous check.');}
 if(issues.length){result.status='mismatch';result.title='Request does not match';result.reasons=issues;return result;}
 result.status='matched';result.title='Signed request matches';result.reasons=[{id:'matched',text:'Signature, allowed origin, lifetime and current field metadata match. This is not a safety certificate.'}];
 result.receipt={version:1,contractHash,snapshotHash,checkedAt:now,expiresAt:c.expiresAt};return result;
}
