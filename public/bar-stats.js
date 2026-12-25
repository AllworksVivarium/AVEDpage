// Best-effort batches only. No local storage, player history or per-click requests.
window.AVEDBarStats=function({api,getUser}){
 let active=false,owner=null,npc=null,running=false,at=Date.now(),timer=0,retry=0,pending=null,inFlight=false;
 const totals=new Map(),managed=new Set(['duyi','jiang-zhengyi']);
 const row=()=>{if(!npc||npc==='none')return null;if(!totals.has(npc))totals.set(npc,{bartenderId:npc,visibleMs:0,talkCount:0,touchCount:0});return totals.get(npc);};
 function sameUser(){return owner!=null&&String(getUser()?.id)===owner;}
 function checkpoint(){const now=Date.now(),item=running?row():null;if(item)item.visibleMs+=Math.min(65000,Math.max(0,now-at));at=now;}
 async function flush({unload=false}={}){
  if(!sameUser()){totals.clear();pending=null;return;}
  checkpoint();if(inFlight)return;
  if(pending&&Date.now()-pending.at>120000)pending=null;
  if(!pending){
   const items=[...totals.values()].filter(item=>item.visibleMs||item.talkCount||item.touchCount).map(item=>({...item,visibleMs:Math.min(90000,Math.round(item.visibleMs)),talkCount:Math.min(30,item.talkCount),touchCount:Math.min(300,item.touchCount)}));
   totals.clear();if(!items.length)return;pending={body:{requestId:crypto.randomUUID(),items},at:Date.now()};
  }
  const batch=pending;inFlight=true;
  try{
   if(unload){const response=await fetch('/api/player/bar/interactions',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(batch.body),keepalive:true});if(!response.ok)throw Error();}
   else await api('/api/player/bar/interactions',{method:'POST',body:batch.body,retries:0});
   if(pending===batch)pending=null;clearTimeout(retry);
  }catch{clearTimeout(retry);if(Date.now()-batch.at<120000&&sameUser())retry=setTimeout(()=>flush(),10000);}
  finally{inFlight=false;}
 }
 function start(){
  clearInterval(timer);clearTimeout(retry);totals.clear();pending=null;owner=getUser()?.id==null?null:String(getUser().id);active=true;npc=null;running=false;at=Date.now();
  timer=setInterval(()=>flush(),60000);
 }
 function select(id){if(!active||npc===id)return;checkpoint();npc=id;running=active&&!document.hidden&&id!=='none';void flush();}
 function talk(){if(active&&!document.hidden&&sameUser()){const item=row();if(item)item.talkCount++;}}
 function touch(){if(active&&!document.hidden&&sameUser()&&!managed.has(npc)){const item=row();if(item)item.touchCount++;}}
 function stop({unload=false}={}){checkpoint();active=false;running=false;npc=null;clearInterval(timer);void flush({unload});}
 document.addEventListener('visibilitychange',()=>{checkpoint();running=active&&!document.hidden&&npc!=='none';if(document.hidden)void flush({unload:true});});
 window.addEventListener('pagehide',()=>stop({unload:true}));
 return {start,select,talk,touch,stop,flush};
};
