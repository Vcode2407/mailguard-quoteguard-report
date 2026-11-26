// Attach to the real extension action popup, which Playwright does not expose as a Page.
export async function attachTarget(browserSession, targetId) {
  const {sessionId}=await browserSession.send('Target.attachToTarget',{targetId,flatten:false});
  let nextId=1;
  const pending=new Map();
  const handler=event=>{
    if(event.sessionId!==sessionId)return;
    const message=JSON.parse(event.message);
    const entry=pending.get(message.id);
    if(!entry)return;
    pending.delete(message.id);
    clearTimeout(entry.timer);
    if(message.error)entry.reject(new Error(message.error.message));
    else entry.resolve(message.result);
  };
  browserSession.on('Target.receivedMessageFromTarget',handler);
  return {
    send(method,params={}) {
      const id=nextId++;
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{pending.delete(id);reject(new Error(`Popup CDP timeout: ${method}`));},15000);
        pending.set(id,{resolve,reject,timer});
        browserSession.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id,method,params})}).catch(error=>{
          clearTimeout(timer);pending.delete(id);reject(error);
        });
      });
    },
    async close() {
      browserSession.off('Target.receivedMessageFromTarget',handler);
      for(const entry of pending.values()){clearTimeout(entry.timer);entry.reject(new Error('Popup session closed'));}
      pending.clear();
      await browserSession.send('Target.detachFromTarget',{sessionId});
    }
  };
}
