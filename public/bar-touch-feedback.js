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
 function create({api,active,authorized=active,onBalance,onLine,onCharge,onError,now=Date.now,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),batchMs=800}){
  let confirmed=null,balance=null,stamp=-1,version=-1,npcId=null,offset=0,generation=0,timer=null,flight=null,visitId=null,uncertain=false;
  const pending=new Map(),queue=[];
  function paint(){if(balance===null||!active())return;let state=confirmed,total=0;for(const item of pending.values()){if(item.generation!==generation){total+=item.charge;continue;}if(item.npcId==='duyi'){const next=predict(state,item.at);state=next.state;total+=next.charge;}}onBalance(balance-total);}
  function select(id){if(id===npcId)return;npcId=id;generation++;confirmed=null;paint();}
  function receive(data){
   if(!active()||data.serverTime<stamp||data.serverTime===stamp&&data.stateVersion!==undefined&&data.stateVersion<version)return false;
   if(data.touchVisitId){if(visitId&&visitId!==data.touchVisitId){generation++;confirmed=null;}visitId=data.touchVisitId;}
   uncertain=false;stamp=data.serverTime;version=data.stateVersion??version;offset=data.serverTime-now();balance=data.balance;
   if(data.npc)select(data.npc.id);
   if(!data.npcId||data.npcId===npcId)confirmed=data.touchState||null;
   for(const id of [...(data.touchState?.requestIds||[]),...(data.acknowledgedTouches||[])])pending.delete(id);
   paint();return true;
  }
  async function send(items){
   const last=items.at(-1),body={visitId:last.visitId,bartenderId:last.npcId,compact:true,touches:items.map(item=>({part:item.part,requestId:item.id,at:item.at}))};
   try{
    let data;
    for(let attempt=0;;attempt++){
     try{if(!authorized())return;data=await api('/api/player/bar/touch',{method:'POST',timeoutMs:8000,keepalive:true,body});break;}
     catch(error){if(attempt>=2||!authorized()||!(['NETWORK','TIMEOUT','INVALID_RESPONSE'].includes(error.code)||[502,503,504].includes(error.status)))throw error;await sleep(200*(attempt+1));}
    }
    uncertain=false;for(const item of items)pending.delete(item.id);
    if(!active()){if(data.serverTime>=stamp){stamp=data.serverTime;balance=data.balance;}return;}
    if(last.generation!==generation){if(data.serverTime>=stamp){stamp=data.serverTime;version=data.stateVersion??version;balance=data.balance;}paint();return;}
    const fresh=receive(data);if(fresh&&data.npcId===npcId)onLine(data);
    if(fresh&&data.npcId===npcId)for(const item of items){const charge=data.touchResults?.find(result=>result.requestId===item.id)?.charge||0;if(charge&&!item.charge)onCharge(item,charge);}
   }catch(error){uncertain=['NETWORK','TIMEOUT','INVALID_RESPONSE'].includes(error.code)||error.status>=500;for(const item of items)pending.delete(item.id);if(active()){paint();if(last.generation===generation){onError(error.message);try{receive(await api('/api/player/bar'));}catch{}}}}
   finally{for(const item of items){pending.delete(item.id);item.resolve();}paint();}
  }
  function schedule(){if(timer!==null||flight)return;timer=setTimeout(()=>{timer=null;void flush();},batchMs);}
  function flush(){
   if(timer!==null){clearTimeout(timer);timer=null;}
   if(flight)return flight.then(()=>queue.length?flush():undefined);
   if(!queue.length)return Promise.resolve();
   const first=queue[0];let count=0;while(count<queue.length&&count<32&&queue[count].generation===first.generation&&queue[count].visitId===first.visitId)count++;
   const items=queue.splice(0,count);
   flight=send(items).finally(()=>{flight=null;});
   return flight.then(()=>queue.length?flush():undefined);
  }
  return {receive,select,flush,touch(part,point){
   if(!['duyi','jiang-zhengyi'].includes(npcId))return Promise.resolve();
   const at=now()+offset;let state=confirmed;for(const item of pending.values())if(item.npcId==='duyi'&&item.generation===generation)state=predict(state,item.at).state;
   const item={...point,id:crypto.randomUUID(),part,at,npcId,generation,visitId,charge:npcId==='duyi'?predict(state,at).charge:0};
   const result=new Promise(resolve=>item.resolve=resolve);pending.set(item.id,item);queue.push(item);paint();if(item.charge)onCharge(item,item.charge);
   schedule();return result;
  },settled:()=>flush().then(()=>uncertain?null:balance)};
 }

 root.AVEDBarTouchFeedback={predict,create};
})(globalThis);
