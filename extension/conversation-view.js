import {paintReview} from './review-motion.js';
import {createConversationAgent,routeQuestion} from './core/conversation-agent.js';
import {LocalLanguageRouter} from './core/local-language-router.js';
export function mountConversation(root=document,router=new LocalLanguageRouter()){
 const el=id=>root.getElementById(id),agent=createConversationAgent();
 let revision=0,busy=false,checking=false,latestReview=null,disposed=false;
 const log=el('chat-log'),question=el('chat-question');
 function controls(){el('chat-send').disabled=busy||checking;question.disabled=checking;for(const b of root.querySelectorAll('[data-question]'))b.disabled=busy||checking;}
 function message(role,text,sources=[]){
  const item=document.createElement('div');item.className='chat-message '+role;
  const label=document.createElement('strong');label.textContent=role==='user'?'You':'MailGuard';
  const body=document.createElement('p');body.textContent=text;item.append(label,body);
  if(sources.length){const source=document.createElement('small');source.textContent='Based on: '+sources.join(' · ');item.append(source);}
  log.append(item);while(log.children.length>24)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;
 }
 function reset(review){revision++;router.cancel();busy=false;latestReview=review||null;agent.reset(latestReview);log.replaceChildren();message('assistant',agent.welcome());question.value='';el('chat-progress').textContent='';controls();}
 async function ask(value){
  if(busy||checking)return;const q=String(value).trim().slice(0,600);if(!q)return;
  const current=revision;busy=true;controls();question.value='';message('user',q);el('chat-progress').textContent='Preparing an explanation…';
  try{
   await paintReview();
   if(disposed||current!==revision)return;
   const immediate=routeQuestion(q,agent.context.lastTopic);
   const topic=['clicked','shared'].includes(immediate)?immediate:await router.route(q,agent.context);
   if(disposed||current!==revision)return;
   const answer=agent.reply(q,topic);message('assistant',answer.text,answer.sources);
  }catch{if(current===revision&&!disposed)message('assistant','I couldn’t complete that explanation. Please try a shorter question. The review verdict has not changed.');}
  finally{if(current===revision&&!disposed){busy=false;controls();el('chat-progress').textContent='';question.focus();}}
 }
 el('chat-form').addEventListener('submit',event=>{event.preventDefault();void ask(question.value);});
 for(const button of root.querySelectorAll('[data-question]'))button.addEventListener('click',()=>void ask(button.dataset.question));
 el('chat-clear').addEventListener('click',()=>reset(latestReview));
 const setup=el('chat-enable-ai'),mode=el('chat-mode');
 setup.addEventListener('click',async()=>{
  setup.disabled=true;mode.textContent='Preparing Chrome’s on-device model. This may download model files.';
  try{await router.enable(percent=>{if(!disposed)mode.textContent='Downloading on-device model: '+percent+'%';});if(!disposed){mode.textContent='Gemini Nano interprets questions locally. Answers use the review evidence.';setup.textContent='Local language model enabled';}}
  catch{if(!disposed){mode.textContent='Guided local assistant. Chrome’s language model could not start; all evidence tools still work.';setup.disabled=false;}}
 });
 reset(null);
 void router.availability().then(state=>{if(disposed)return;setup.disabled=state==='unavailable';setup.textContent=state==='available'?'Enable on-device language model':state==='unavailable'?'Language model unavailable on this Chrome':'Set up on-device language model';});
 return {reset,setChecking(value){checking=value;controls();},dispose(){disposed=true;revision++;router.destroy();}};
}
