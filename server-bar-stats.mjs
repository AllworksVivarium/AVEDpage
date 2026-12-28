// Only six cumulative rows are durable; request deduplication stays in bounded memory.
export function installBarStats({db,send,readBody,requireEmployee,requireAdmin,names,clock=Date.now}){
 db.exec(`CREATE TABLE IF NOT EXISTS bar_bartender_stats(
  bartender_id TEXT PRIMARY KEY,visible_ms INTEGER NOT NULL DEFAULT 0,
  talk_count INTEGER NOT NULL DEFAULT 0,touch_count INTEGER NOT NULL DEFAULT 0,
  touch_charge INTEGER NOT NULL DEFAULT 0)`);
 const ids=new Set(Object.keys(names)),managed=new Set(['duyi','jiang-zhengyi']);
 const insert=db.prepare('INSERT OR IGNORE INTO bar_bartender_stats(bartender_id) VALUES(?)');
 for(const id of ids)insert.run(id);
 const update=db.prepare('UPDATE bar_bartender_stats SET visible_ms=visible_ms+?,talk_count=talk_count+?,touch_count=touch_count+?,touch_charge=touch_charge+? WHERE bartender_id=?');
 const seen=new Map(),attempts=new Map();
 function prune(map,ttl,limit){const now=clock();for(const [key,value] of map){if(now-value.at>ttl)map.delete(key);}while(map.size>=limit)map.delete(map.keys().next().value);}
 function recordTouch(id,charge=0,count=1){
  if(!ids.has(id))return;
  // Optional telemetry must never interrupt an already accepted gameplay action.
  try{update.run(0,0,count,charge,id);}catch{console.error('Bar interaction counters could not be updated.');}
 }
 function collect(actor,data){
  if(!data||typeof data.requestId!=='string'||!/^[a-f0-9-]{36}$/.test(data.requestId)||!Array.isArray(data.items)||data.items.length<1||data.items.length>ids.size)throw Error('无效的互动统计。');
  const unique=new Set();
  for(const item of data.items){
   if(!item||!ids.has(item.bartenderId)||unique.has(item.bartenderId))throw Error('无效的互动统计。');
   unique.add(item.bartenderId);
   for(const [field,max] of [['visibleMs',90000],['talkCount',30],['touchCount',300]])if(!Number.isSafeInteger(item[field])||item[field]<0||item[field]>max)throw Error('无效的互动统计。');
  }
  prune(seen,300000,2048);const key=actor+':'+data.requestId;if(seen.has(key))return;
  db.exec('SAVEPOINT bar_stats_batch');
  try{
   for(const item of data.items)update.run(item.visibleMs,item.talkCount,managed.has(item.bartenderId)?0:item.touchCount,0,item.bartenderId);
   db.exec('RELEASE bar_stats_batch');
  }catch(error){db.exec('ROLLBACK TO bar_stats_batch; RELEASE bar_stats_batch');throw error;}
  seen.set(key,{at:clock()});
 }
 async function handle(req,res,url){
  const admin=url.pathname==='/api/admin/bar-interaction-stats',client=url.pathname==='/api/player/bar/interactions';
  if(!admin&&!client)return false;
  const actor=admin?requireAdmin(req,res):requireEmployee(req,res);if(!actor)return true;
  if(req.method!=='POST'){send(res,405,{error:'请求方式不支持。'});return true;}
  try{
   const data=await readBody(req);
   if(client){collect(actor.id,data);send(res,200,{ok:true});return true;}
   prune(attempts,60000,128);let attempt=attempts.get(actor.id);
   if(attempt?.count>=10){send(res,429,{error:'请稍后再试。'});return true;}
   if(data?.code!=='0401'){if(!attempt){attempt={at:clock(),count:0};attempts.set(actor.id,attempt);}attempt.count++;send(res,403,{error:'口令不正确。'});return true;}
   attempts.delete(actor.id);
   const rows=db.prepare('SELECT bartender_id AS bartenderId,visible_ms AS visibleMs,talk_count AS talkCount,touch_count AS touchCount,touch_charge AS touchCharge FROM bar_bartender_stats').all();
   send(res,200,{items:rows.filter(row=>ids.has(row.bartenderId)).map(row=>({...row,name:names[row.bartenderId]}))});
  }catch(error){send(res,400,{error:error.message});}
  return true;
 }
 return {recordTouch,handle};
}
