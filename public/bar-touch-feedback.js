/* Predictions only affect presentation. Every accepted touch is billed by the server. */
(function(root){
 function predict(state,at){
  const next={events:[...(state?.events||[])].filter(time=>at-time<10000),charging:!!state?.charging,warningClicks:state?.warningClicks||0,chargedClicks:state?.chargedClicks||0};
  if(next.chargedClicks===0){next.charging=false;next.warningClicks=0;}
  next.events.push(at);let activated=false,charge=0;
  if(!next.charging&&next.events.length>=11){next.charging=true;next.warningClicks=next.events.length-10;activated=next.events.length<=12;}
  if(next.charging&&!activated&&next.warningClicks<2)next.warningClicks++;
  else if(next.charging&&!activated&&next.warningClicks>=2){charge=next.chargedClicks<15?100:next.chargedClicks<40?1000:10000;next.chargedClicks++;}
  return {state:next,charge};
 }
 function create({api,active,authorized=active,onBalance,onLine,onCharge,onError,now=Date.now,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}){
  let confirmed=null,balance=null,stamp=-1,version=-1,npcId=null,offset=0;const pending=new Map(),tasks=new Set();
  function paint(){if(balance===null||!active())return;let state=confirmed,total=0;for(const item of pending.values())if(item.npcId==='duyi'){const next=predict(state,item.at);state=next.state;total+=next.charge;}onBalance(balance-total);}
  function receive(data){
   if(!active()||data.serverTime<stamp||data.serverTime===stamp&&data.stateVersion!==undefined&&data.stateVersion<version)return false;
   stamp=data.serverTime;version=data.stateVersion??version;offset=data.serverTime-now();balance=data.balance;
   if(data.npc)npcId=data.npc.id;
   if(!data.npcId||data.npcId===npcId)confirmed=data.touchState||null;
   for(const id of data.touchState?.requestIds||[])pending.delete(id);
   paint();return true;
  }
  async function send(item){
   try{
    let data;
    for(let attempt=0;;attempt++){
     try{if(!authorized())return;data=await api('/api/player/bar/touch',{method:'POST',timeoutMs:8000,keepalive:true,body:{part:item.part,requestId:item.id,compact:true,bartenderId:item.npcId}});break;}
     catch(error){if(attempt>=2||!authorized()||!(['NETWORK','TIMEOUT','INVALID_RESPONSE'].includes(error.code)||[502,503,504].includes(error.status)))throw error;await sleep(200*(attempt+1));}
    }
    pending.delete(item.id);if(!active())return;
    const fresh=receive(data);paint();if(fresh&&data.npcId===npcId)onLine(data);
    // An unexpected tariff correction is shown only when no predicted effect played.
    if(data.touchCharge&&!item.charge)onCharge(item,data.touchCharge);
   }catch(error){pending.delete(item.id);if(active()){paint();onError(error.message);try{receive(await api('/api/player/bar'));}catch{}}}
  }
  return {receive,touch(part,point){
   const at=now()+offset;let state=confirmed;for(const item of pending.values())if(item.npcId==='duyi')state=predict(state,item.at).state;
   const item={...point,id:crypto.randomUUID(),part,at,npcId,charge:npcId==='duyi'?predict(state,at).charge:0};
   pending.set(item.id,item);paint();if(item.charge)onCharge(item,item.charge);
   const task=send(item);tasks.add(task);task.finally(()=>tasks.delete(task));return task;
  },settled:()=>Promise.allSettled([...tasks])};
 }
 root.AVEDBarTouchFeedback={predict,create};
})(globalThis);
