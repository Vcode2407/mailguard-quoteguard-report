import {paintReview} from '../extension/review-motion.js';

const node = (tag, text, className) => {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
};

export function analyzeOffThread(snapshot) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./review-worker.js', import.meta.url), {type:'module'});
    const finish = (error, result) => {
      clearTimeout(timeout); worker.terminate();
      error ? reject(new Error(error)) : resolve(result);
    };
    const timeout = setTimeout(() => finish('Local review timed out. Please try again.'), 20000);
    worker.onmessage = ({data}) => finish(data.error, data.result);
    worker.onerror = () => finish('The local analysis worker could not start. Reload the demo and try again.');
    worker.onmessageerror = () => finish('The local review returned an unreadable response.');
    try { worker.postMessage(snapshot); }
    catch { finish('The captured message could not be passed to local analysis.'); }
  });
}

export function reviewSteps(host) {
  const list = node('ol', undefined, 'review-steps');
  const labels = ['Read the open message', 'Check sender, links and requests', 'Prepare the verdict and evidence'];
  const rows = labels.map(label => {
    const row = node('li'); row.append(node('span', '', 'step-indicator'), node('span', label));
    row.dataset.state = 'waiting'; list.append(row); return row;
  });
  host.append(list);
  const skeleton = node('div', undefined, 'review-skeleton');
  skeleton.setAttribute('aria-hidden', 'true');
  for (let i=0;i<3;i++) skeleton.append(node('span'));
  host.append(skeleton);
  return {
    phase(index) { rows.forEach((row,i) => row.dataset.state=i<index?'done':i===index?'active':'waiting'); },
    finish() { rows.forEach(row=>row.dataset.state='done');skeleton.remove(); },
    stop() { list.remove(); skeleton.remove(); },
  };
}

export function mountDemoConversation(host, agent) {
  const section = node('section', undefined, 'assistant conversation-demo');
  section.append(node('h3', 'Ask MailGuard'),node('p','Understand this review, one question at a time.','assistant-caption'));
  const chips = node('div', undefined, 'question-chips');
  const log = node('div', undefined, 'chat-answer'); log.id='chat-answer'; log.setAttribute('aria-label','Conversation about this review');
  const progress = node('p', '', 'assistant-progress'); progress.setAttribute('role','status');
  const skip = node('button', 'Show full answer', 'reveal-answer'); skip.type='button'; skip.hidden=true;
  const form = node('form', undefined, 'chat-form');
  const input = node('input'); input.placeholder='Ask about this result'; input.setAttribute('aria-label','Ask MailGuard'); input.maxLength=600;
  const send = node('button','Ask'); send.type='submit'; form.append(input,send);
  let busy=false, skipReveal=false;
  const buttons=[];
  function controls() { send.disabled=busy; input.disabled=busy; buttons.forEach(b=>b.disabled=busy); }
  skip.onclick=()=>{skipReveal=true;};
  function bubble(role,text) {
    const item=node('div',undefined,'conversation-bubble '+role);
    item.append(node('strong',role==='user'?'You':'MailGuard'));
    const body=node('p',text);item.append(body);log.append(item);
    while(log.children.length>12)log.firstElementChild.remove();
    log.scrollTop=log.scrollHeight;
    return {item,body};
  }
  async function ask(value) {
    const question=String(value).trim().slice(0,600);
    if(!question||busy)return;
    busy=true;skipReveal=false;controls();input.value='';bubble('user',question);
    const reply=bubble('assistant','');reply.item.dataset.state='preparing';
    reply.body.append(node('span','', 'typing-dots'));
    log.setAttribute('aria-busy','true');progress.textContent='Preparing an explanation from this review…';
    try {
      await paintReview();if(!section.isConnected)return;
      const answer=agent.reply(question);
      reply.body.replaceChildren();reply.item.dataset.state='revealing';
      progress.textContent='Showing the explanation…';skip.hidden=false;
      const text=document.createTextNode('');reply.body.append(text);
      const start=performance.now(), duration=Math.min(3200,Math.max(500,answer.text.length*5));
      while(section.isConnected) {
        const immediate=skipReveal||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches;
        const fraction=immediate?1:Math.min(1,(performance.now()-start)/duration);
        const follow=log.scrollHeight-log.scrollTop-log.clientHeight<30;
        text.data=answer.text.slice(0,Math.ceil(answer.text.length*fraction));
        if(follow)log.scrollTop=log.scrollHeight;
        if(fraction===1)break;
        await new Promise(resolve=>setTimeout(resolve,20));
      }
      if(!section.isConnected)return;
      reply.item.dataset.state='complete';
      if(answer.sources?.length)reply.item.append(node('small','Based on: '+answer.sources.join(' · ')));
      progress.textContent='Explanation ready.';
    } catch {
      if(section.isConnected){reply.body.textContent='The explanation could not be displayed. Please try again.';reply.item.dataset.state='error';progress.textContent='Explanation stopped. The email verdict is unchanged.';}
    } finally {
      busy=false;skip.hidden=true;log.setAttribute('aria-busy','false');controls();
      if(section.isConnected)input.focus({preventScroll:true});
    }
  }
  for(const q of ['Why this result?','Quoted text','What next?']) {
    const button=node('button',q);button.type='button';button.onclick=()=>void ask(q);buttons.push(button);chips.append(button);
  }
  form.onsubmit=e=>{e.preventDefault();void ask(input.value);};
  section.append(chips,log,progress,skip,form,node('p','Guided local assistant · answers use this review. Text appears progressively for readability.','analysis-footer'));
  host.append(section);
}
