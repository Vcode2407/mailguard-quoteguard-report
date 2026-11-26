import {canonical} from '../extension/core/request-passport.js';
export const page='http://127.0.0.1:8767/demo/passport.html';
export const field=(name,type='text')=>({name,tag:'input',type,autocomplete:'',required:false,disabled:false,multiple:false});
export const baseContract=now=>({version:1,issuer:'mailguard-demo',keyId:'demo-1',requestId:'research-registration-01',purpose:'Register interest in a student research seminar',issuedAt:now-1000,expiresAt:now+3600000,page,action:'http://127.0.0.1:8767/demo/submit',method:'POST',fields:[field('student_name'),field('college_email','email')]});
export const evidenceFor=c=>({page:c.page,action:c.action,method:c.method,fields:structuredClone(c.fields),complete:true});
export async function signContract(c,privateKey){const bytes=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},privateKey,new TextEncoder().encode(canonical(c)));return {algorithm:'ECDSA-P256-SHA256',contract:c,signature:Buffer.from(bytes).toString('base64url')};}
export async function makeSuite(now,privateKey){
 const base=baseContract(now),env=await signContract(base,privateKey),snapshot=evidenceFor(base);const cases=[];
 const add=(id,expected,envelope=env,evidence=snapshot)=>cases.push({id,expected,envelope:structuredClone(envelope),evidence:structuredClone(evidence)});
 add('valid-request','matched');
 add('changed-destination','mismatch',env,{...snapshot,action:'https://attacker.example/collect'});
 add('same-origin-path-change','mismatch',env,{...snapshot,action:'http://127.0.0.1:8767/demo/other'});
 add('extra-otp-field','mismatch',env,{...snapshot,fields:[...snapshot.fields,field('otp')]});
 add('missing-field','mismatch',env,{...snapshot,fields:snapshot.fields.slice(0,1)});
 add('changed-field-type','mismatch',env,{...snapshot,fields:[field('student_name','password'),snapshot.fields[1]]});
 add('changed-method','mismatch',env,{...snapshot,method:'GET'});
 add('changed-page','mismatch',env,{...snapshot,page:'https://attacker.example/clone'});
 add('signature-tampered','mismatch',{...env,signature:(env.signature[0]==='A'?'B':'A')+env.signature.slice(1)});
 add('purpose-tampered','mismatch',{...env,contract:{...base,purpose:'Another purpose'}});
 const expired={...base,issuedAt:now-7200000,expiresAt:now-1};add('expired','unverified',await signContract(expired,privateKey));
 const future={...base,issuedAt:now+60000,expiresAt:now+3600000};add('not-yet-valid','unverified',await signContract(future,privateKey));
 const long={...base,expiresAt:now+172800000};add('excessive-lifetime','unverified',await signContract(long,privateKey));
 const overreach={...base,action:'https://attacker.example/collect'};add('signed-outside-key-scope','mismatch',await signContract(overreach,privateKey),evidenceFor(overreach));
 const secret={...base,fields:[...base.fields,field('otp')]};add('signed-secret-still-rejected','mismatch',await signContract(secret,privateKey),evidenceFor(secret));
 add('unsupported-frame','unverified',env,{...snapshot,complete:false});
 add('reordered-fields','matched',env,{...snapshot,fields:[...snapshot.fields].reverse()});
 add('duplicate-fields','unverified',env,{...snapshot,fields:[snapshot.fields[0],snapshot.fields[0]]});
 add('unknown-key','unverified',{...env,contract:{...base,keyId:'untrusted-key'}});
 add('algorithm-downgrade','unverified',{...env,algorithm:'none'});
 add('missing-record','unverified',null);
 add('query-change','mismatch',env,{...snapshot,action:snapshot.action+'?to=other'});
 add('disabled-field-change','mismatch',env,{...snapshot,fields:[{...snapshot.fields[0],disabled:true},snapshot.fields[1]]});
 return cases;
}
