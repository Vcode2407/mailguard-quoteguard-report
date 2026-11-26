// Serializable for chrome.scripting.executeScript. Never reads a control's value.
export function collectRequestForm(){
 const issues=[];const page=new URL(location.href);page.hash='';
 const records=[...document.querySelectorAll('script#mailguard-request-passport[type="application/json"]')];let envelope=null;
 if(records.length===1&&records[0].textContent.length<=24000){try{envelope=JSON.parse(records[0].textContent);}catch{issues.push('Invalid request JSON');}}else issues.push('Expected one bounded request record');
 const forms=[...document.forms];if(forms.length!==1)return {envelope,evidence:{complete:false,issues:['Expected exactly one form']}};
 const form=forms[0];const nodes=[...document.querySelectorAll('*')];
 if(nodes.length>4000||[form,...form.querySelectorAll('*')].some(n=>n.shadowRoot)||document.querySelector('iframe,frame,object,embed'))issues.push('Unsupported embedded or shadow content');
 if(form.target&&form.target!=='_self')issues.push('Alternate target');
 if(form.querySelector('[contenteditable]')||form.querySelector('[formaction],[formmethod],[formtarget]'))issues.push('Alternate submission path');
 const fields=[];
 for(const el of [...form.elements]){
  const tag=el.tagName.toLowerCase();
  if(tag==='fieldset'||tag==='button'||(tag==='input'&&['submit','reset','button','image'].includes(el.type))){if(el.hasAttribute('formaction')||el.hasAttribute('formmethod')||el.hasAttribute('formtarget'))issues.push('Control override');continue;}
  if(!['input','textarea','select'].includes(tag)){issues.push('Unsupported control');continue;}
  const name=el.getAttribute('name')||'';
  if(!name||name.length>100)issues.push('Missing or long field name');
  fields.push({name,tag,type:tag==='input'?el.type:tag,autocomplete:el.getAttribute('autocomplete')||'',required:el.required===true,disabled:el.disabled===true,multiple:el.multiple===true});
 }
 if(fields.length>64||new Set(fields.map(f=>f.name)).size!==fields.length)issues.push('Too many or duplicate controls');
 return {envelope,evidence:{page:page.href,action:form.action,method:form.method.toUpperCase(),fields:fields.slice(0,64),complete:issues.length===0,issues}};
}
