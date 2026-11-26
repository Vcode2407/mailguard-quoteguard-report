// Runs only after a toolbar click. No inbox crawling, requests or input-value reads.
// This function is self-contained because Chrome serializes it for executeScript.
export function collectOpenEmail(options = {}) {
  const isGmail = location.hostname === 'mail.google.com';
  const isLab = ['127.0.0.1', 'localhost'].includes(location.hostname) &&
    location.pathname === '/demo/mail.html' && document.querySelector('[data-mailguard-lab]');
  if (!isGmail && !isLab) return { error: 'Open one email in Gmail, then try again. For another email service, use Paste email.' };
  const visible = node => {
    if(!node.getClientRects().length)return false;
    for(let el=node;el;el=el.parentElement) {
      const style=getComputedStyle(el);
      if(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse'||style.opacity==='0')return false;
    }
    return true;
  };
  const main = document.querySelector('[role="main"]');
  if (!main) return { error: 'The open message could not be read. Use Paste email instead.' };
  const bodies = [...main.querySelectorAll('.a3s')].filter(visible).filter(node =>
    !node.closest('[contenteditable="true"], [role="dialog"]') && !node.parentElement?.closest('.a3s'));
  if (!bodies.length) return { error: 'Open and expand an email first. Inbox lists and drafts are not scanned.' };
  const body = bodies.at(-1);
  const container = body.closest('.adn') || body.parentElement;
  const sender = container.querySelector('.gD[email]');
  const excluded = 'script,style,noscript,input,textarea,select,button,[contenteditable="true"]';
  const quoteSelector='blockquote,.gmail_quote,.gmail_attr';
  const quoteRoots=new Map();
  let text='',truncated=false,visited=0,hiddenTextNodes=0,previousBlock=null,previousQuote=null;
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if(++visited>10000){truncated=true;break;}
    const parent=node.parentElement;
    if(!parent||parent.closest(excluded))continue;
    if(!visible(parent)){hiddenTextNodes++;continue;}
    const chunk=node.textContent.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').trim();
    if(!chunk)continue;
    let quoted=null;
    for(let el=parent;el&&body.contains(el);el=el.parentElement)if(el.matches(quoteSelector))quoted=el;
    const block=parent.closest('p,div,li,blockquote,pre,tr,h1,h2,h3');
    const separator=text ? (block!==previousBlock||quoted!==previousQuote?'\n':' ') : '';
    const start=text.length+separator.length;
    if(start>=6000){truncated=true;break;}
    const available=6000-start;
    text+=separator+chunk.slice(0,available);
    if(quoted){
      const record=quoteRoots.get(quoted)||{start,end:start,kind:quoted.tagName==='BLOCKQUOTE'?'blockquote':'gmail quotation'};
      record.end=text.length;quoteRoots.set(quoted,record);
    }
    previousBlock=block;previousQuote=quoted;
    if(chunk.length>available){truncated=true;break;}
  }
  const anchors = [...body.querySelectorAll('a[href]')].filter(a => visible(a) && !a.closest(excluded));
  // Repeated navigation links should not consume the inspection budget.
  const distinctLinks = [...new Map(anchors.map(a => {
    const link = {text:a.textContent.slice(0,200),href:a.href.slice(0,2048)};
    if(a.href.length>2048)truncated=true;
    return [link.href+'\n'+link.text,link];
  })).values()];
  const links = distinctLinks.slice(0,128);
  const subject = main.querySelector('h2.hP')?.textContent?.trim().slice(0, 200) || '';
  const quoteRanges=[...quoteRoots.values()].slice(0,128);
  if (!text && !links.length) return { error: 'This message has no readable text or links. Images and attachments are not analyzed.' };
  return {
    subject, text, links,quoteRanges,
    sender: (sender?.getAttribute('email') || '').slice(0, 254),
    senderName: (sender?.getAttribute('name') || sender?.textContent || '').trim().slice(0, 100),
    source: isLab ? 'Local Gmail-layout fixture' : 'Gmail',
    messageCount: bodies.length,
    truncated: truncated || distinctLinks.length > 128 || quoteRoots.size > 128,
    quotedTextExcluded:false,
    collectionAudit:{visibleQuoteGroups:quoteRoots.size,hiddenTextNodes,quotePolicy:'Retain visible quotations; do not trust formatting'},
    scope: (bodies.length > 1 ? 'Last expanded message ('+bodies.length+' of '+bodies.length+')' : 'One expanded message')+'; visible quoted text included; hidden and collapsed content excluded',
    authenticated: false
  };
}
