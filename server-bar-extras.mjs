import {installEmployeeIdentityCodes} from './server-employee-identity-code.mjs';
import {installBarOrderIds} from './server-bar-retention.mjs';
import {randomUUID} from 'node:crypto';
import {barDrinks} from './server-bar-catalog.mjs';
import {groupMusicAlbums} from './bar-music-albums.mjs';

export const JUKEBOX_PRICE=30000;
const WEEK=7*86400000;
export function installBarExtras({db,clock,balanceFor,recordLedger,name,isContainment,getMusic,drinking,dayFor}){
 db.exec(`CREATE TABLE IF NOT EXISTS bar_contact_handles(employee_id INTEGER NOT NULL REFERENCES employees(id),mode TEXT NOT NULL,token TEXT NOT NULL UNIQUE,PRIMARY KEY(employee_id,mode));
 CREATE TABLE IF NOT EXISTS bar_stored_drinks(id INTEGER PRIMARY KEY,sender_id INTEGER NOT NULL REFERENCES employees(id),recipient_id INTEGER REFERENCES employees(id),recipient_mode TEXT NOT NULL,recipient_name TEXT NOT NULL,sender_mode TEXT NOT NULL,sender_name TEXT NOT NULL,drink_id TEXT NOT NULL,note TEXT NOT NULL,price INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,request_key TEXT NOT NULL,UNIQUE(sender_id,request_key));
 CREATE INDEX IF NOT EXISTS bar_stored_drinks_inbox ON bar_stored_drinks(recipient_id,status,expires_at);
 CREATE INDEX IF NOT EXISTS bar_stored_drinks_expiry ON bar_stored_drinks(status,expires_at);
 CREATE INDEX IF NOT EXISTS bar_stored_drinks_sender ON bar_stored_drinks(sender_id,id DESC);
 CREATE TABLE IF NOT EXISTS bar_jukebox_requests(id TEXT PRIMARY KEY,employee_id INTEGER NOT NULL REFERENCES employees(id),track_id INTEGER NOT NULL,title TEXT NOT NULL,alias TEXT NOT NULL,identity_mode TEXT NOT NULL,message TEXT NOT NULL,price INTEGER NOT NULL,created_at INTEGER NOT NULL,starts_at INTEGER NOT NULL,ends_at INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'active',request_key TEXT NOT NULL,UNIQUE(employee_id,request_key));
 CREATE INDEX IF NOT EXISTS bar_jukebox_queue ON bar_jukebox_requests(status,ends_at);`);
 db.exec(`CREATE TABLE IF NOT EXISTS bar_jukebox_plays(request_id TEXT PRIMARY KEY,track_id INTEGER NOT NULL,started_at INTEGER NOT NULL);CREATE INDEX IF NOT EXISTS bar_jukebox_plays_track ON bar_jukebox_plays(track_id);`);
 db.exec('CREATE TABLE IF NOT EXISTS bar_jukebox_totals(track_id INTEGER PRIMARY KEY,plays INTEGER NOT NULL,first_played INTEGER NOT NULL)');
 const jukeColumns=new Set(db.prepare('PRAGMA table_info(bar_jukebox_requests)').all().map(c=>c.name));
 for(const column of ['batch_id','album_key'])if(!jukeColumns.has(column))db.exec(`ALTER TABLE bar_jukebox_requests ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
 const columns=new Set(db.prepare('PRAGMA table_info(employees)').all().map(x=>x.name));
 const eligibility=[columns.has('enabled')?'e.enabled=1':'1',columns.has('is_npc')?'e.is_npc=0':'1',columns.has('identity_kind')?"e.identity_kind IN ('player_employee','player_containment','planning_member')":'1',db.prepare("SELECT 1 FROM sqlite_master WHERE name='company_robots'").get()?'NOT EXISTS(SELECT 1 FROM company_robots r WHERE r.employee_id=e.id)':'1'].join(' AND ');
 const identityCode=installEmployeeIdentityCodes(db);
 const nextOrderId=db.prepare("SELECT 1 FROM sqlite_master WHERE name='bar_orders'").get()?installBarOrderIds(db):null;
 const atomic=fn=>{const own=!db.isTransaction;if(own)db.exec('BEGIN IMMEDIATE');try{const out=fn();if(own)db.exec('COMMIT');return out;}catch(e){if(own)db.exec('ROLLBACK');throw e;}};
 const mode=value=>{if(!['anonymous','real'].includes(value))throw Error('请选择匿名或实名身份。');return value;};
 const requestKey=value=>{if(typeof value!=='string'||! /^[A-Za-z0-9_-]{16,100}$/.test(value))throw Error('请重新提交这份委托。');return value;};
 const text=(value,label)=>{if(value===undefined)return '';if(typeof value!=='string'||Array.from(value.trim()).length>120||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))throw Error(label+'最多 120 字。');return value.trim();};
 const author=(id,kind)=>kind==='real'?db.prepare('SELECT display_name FROM employees WHERE id=?').get(id)?.display_name||name(id):name(id);
 const findHandle=db.prepare('SELECT token FROM bar_contact_handles WHERE employee_id=? AND mode=?'),insertHandle=db.prepare('INSERT OR IGNORE INTO bar_contact_handles(employee_id,mode,token) VALUES(?,?,?)');
 function contacts(actor,kind,query=''){
  mode(kind);if(typeof query!=='string'||query.length>40)throw Error('请缩短搜索内容。');
  const label=kind==='real'?'e.display_name':"COALESCE(NULLIF(p.anonymous_name,''),'匿名员工-'||e.id)";
  const rows=db.prepare(`SELECT e.id,${label} AS label FROM employees e LEFT JOIN profiles p ON p.employee_id=e.id WHERE ${eligibility} AND e.id<>? AND instr(lower(${label}),lower(?))>0 ORDER BY label COLLATE NOCASE LIMIT 20`).all(actor.id,query.trim());
  return rows.map(row=>{let handle=findHandle.get(row.id,kind);if(!handle){insertHandle.run(row.id,kind,randomUUID());handle=findHandle.get(row.id,kind);}return {token:handle.token,name:row.label,isContainment:isContainment(row.id),...(kind==='real'?{code:identityCode(row.id)}:{})};});
 }
 let lastSweep=-Infinity;
 function sweep(force=false){
  if(!force&&clock()-lastSweep<60000)return;
  atomic(()=>{for(const row of db.prepare("SELECT * FROM bar_stored_drinks WHERE status='pending' AND expires_at<=?").all(clock())){recordLedger(row.sender_id,row.price,'吧台留酒到期退回');db.prepare("UPDATE bar_stored_drinks SET status='expired' WHERE id=? AND status='pending'").run(row.id);}});
  lastSweep=clock();
 }
 const storedView=(row,id)=>({id:row.id,direction:row.sender_id===id?'outgoing':'incoming',recipientMode:row.recipient_mode,recipientName:row.recipient_name,senderMode:row.sender_mode,senderName:row.sender_name,senderIsContainment:isContainment(row.sender_id),drinkId:row.drink_id,note:row.note,price:row.price,expiresAt:row.expires_at,...(row.sender_id===id?{status:row.expires_at>clock()?'stored':'ended'}:{status:row.status})});
 function personal(id){sweep();const rows=db.prepare("SELECT * FROM (SELECT * FROM bar_stored_drinks WHERE sender_id=? ORDER BY id DESC LIMIT 10) UNION ALL SELECT * FROM bar_stored_drinks WHERE sender_id<>? AND status='pending' AND expires_at>? AND (recipient_id=? OR recipient_mode='public') ORDER BY id DESC").all(id,id,clock(),id);return {items:rows.map(row=>storedView(row,id))};}
 function leave(actor,data){
  const drink=barDrinks.find(x=>x.id===data.drinkId&&x.price>0&&x.orderable!==false);if(!drink)throw Error('请选择一款付费饮品。');
  const key=requestKey(data.requestId),senderMode=mode(data.identityMode??'anonymous'),note=text(data.note,'留酒便签'),recipientMode=data.recipientMode;
  if(!['anonymous','real','public'].includes(recipientMode))throw Error('请选择收件身份。');
  const contact=recipientMode==='public'?null:db.prepare(`SELECT h.employee_id AS id FROM bar_contact_handles h JOIN employees e ON e.id=h.employee_id WHERE h.token=? AND h.mode=? AND ${eligibility}`).get(String(data.recipientToken||''),recipientMode);
  if(recipientMode!=='public'&&(!contact||contact.id===actor.id))throw Error('请选择另一位收件人。');
  return atomic(()=>{
   const old=db.prepare('SELECT * FROM bar_stored_drinks WHERE sender_id=? AND request_key=?').get(actor.id,key);
   if(old){if(old.drink_id!==drink.id||old.recipient_mode!==recipientMode||old.recipient_id!==(contact?.id??null)||old.sender_mode!==senderMode||old.note!==note)throw Error('这份留酒凭据已使用。');return {ok:true};}
   if(balanceFor(actor.id)<drink.price)throw Error('余额不足，无法留下这杯。');
   const now=clock();if(db.prepare("SELECT COUNT(*) AS n FROM bar_stored_drinks WHERE sender_id=? AND status='pending' AND expires_at>?").get(actor.id,now).n>=5)throw Error('吧台最多同时保管你留下的 5 杯酒。');
   if(contact&&db.prepare("SELECT COUNT(*) AS n FROM bar_stored_drinks WHERE recipient_id=? AND recipient_mode=? AND status='pending' AND expires_at>?").get(contact.id,recipientMode,now).n>=10)throw Error('这个收件信箱暂时放满了。');
   if(!contact&&db.prepare("SELECT COUNT(*) AS n FROM bar_stored_drinks WHERE recipient_mode='public' AND status='pending' AND expires_at>?").get(now).n>=20)throw Error('吧台的待领酒位暂时放满了。');
   const recipientName=contact?author(contact.id,recipientMode):'下一位客人';
   recordLedger(actor.id,-drink.price,'吧台留酒：'+drink.name);
   db.prepare('INSERT INTO bar_stored_drinks(sender_id,recipient_id,recipient_mode,recipient_name,sender_mode,sender_name,drink_id,note,price,created_at,expires_at,request_key) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(actor.id,contact?.id??null,recipientMode,recipientName,senderMode,author(actor.id,senderMode),drink.id,note,drink.price,now,now+WEEK,key);
   return {ok:true};
  });
 }
 function receive(actor,id,data){
  if(!['accepted','declined'].includes(data.decision))throw Error('请选择领用或婉拒。');
  atomic(()=>{
   const row=db.prepare('SELECT * FROM bar_stored_drinks WHERE id=?').get(id);
   if(!row||row.sender_id===actor.id||row.recipient_mode!=='public'&&row.recipient_id!==actor.id||row.recipient_mode==='public'&&data.decision!=='accepted')throw Error('未找到可处理的留酒。');
   if(row.recipient_mode!=='public'&&data.identityMode!==row.recipient_mode)throw Error('请切换到对应的收件身份。');
   if(row.status===data.decision&&row.recipient_id===actor.id)return;
   if(row.status!=='pending'||row.expires_at<=clock())throw Error('这杯留酒已领用或已到期。');
   if(data.decision==='accepted'){
    if(drinking.currentOrder(actor.id)?.remainingMl>0)throw Error('先喝完桌上这一杯，再来领用吧。');
    db.prepare('INSERT INTO bar_orders(id,employee_id,day,drink_id,price,request_key,created_at,payer_id,gift_id) VALUES(?,?,?,?,?,?,?,?,?)').run(nextOrderId(),actor.id,dayFor(clock()),row.drink_id,row.price,'@stored:'+row.id,new Date(clock()).toISOString(),row.sender_id,-row.id);
   }else recordLedger(row.sender_id,row.price,'吧台留酒未领用退回');
   db.prepare('UPDATE bar_stored_drinks SET status=?,recipient_id=COALESCE(recipient_id,?) WHERE id=? AND status=\'pending\'').run(data.decision,actor.id,id);
  });drinking.invalidate(actor.id);
 }
 function queue(music=getMusic()){
  const ids=new Set(music.enabled?music.tracks.map(t=>t.id):[]);
  const invalid=db.prepare("SELECT * FROM bar_jukebox_requests WHERE status='active' AND ends_at>?").all(clock()).filter(row=>!ids.has(row.track_id));
  if(invalid.length)atomic(()=>{for(const row of invalid){recordLedger(row.employee_id,row.price,'点播曲目下架退回');db.prepare("UPDATE bar_jukebox_requests SET status='cancelled' WHERE id=? AND status='active'").run(row.id);}let end=clock();for(const row of db.prepare("SELECT * FROM bar_jukebox_requests WHERE status='active' AND ends_at>? ORDER BY starts_at,id").all(clock())){if(row.starts_at<=clock()){end=Math.max(end,row.ends_at);continue;}const duration=row.ends_at-row.starts_at;db.prepare('UPDATE bar_jukebox_requests SET starts_at=?,ends_at=? WHERE id=?').run(end,end+duration,row.id);end+=duration;}});
  const catalog=new Map(music.tracks.map(t=>[t.id,t]));
  const items=db.prepare("SELECT * FROM bar_jukebox_requests WHERE status='active' AND ends_at>? ORDER BY starts_at,id LIMIT 100").all(clock()).map(row=>({id:row.id,trackId:row.track_id,title:row.title,artist:catalog.get(row.track_id)?.artist||'',album:catalog.get(row.track_id)?.album||'',batchId:row.batch_id||row.id,albumRequest:!!row.album_key,alias:row.alias,identityMode:row.identity_mode,message:row.message,startsAt:row.starts_at,endsAt:row.ends_at,isContainment:isContainment(row.employee_id)}));
  db.prepare("INSERT OR IGNORE INTO bar_jukebox_plays(request_id,track_id,started_at) SELECT id,track_id,starts_at FROM bar_jukebox_requests WHERE status='active' AND starts_at<=?").run(clock());
  const ranking=db.prepare(`SELECT track_id AS trackId,SUM(plays) AS plays,MIN(first_played) AS firstPlayed FROM (
   SELECT track_id,plays,first_played FROM bar_jukebox_totals
   UNION ALL SELECT track_id,COUNT(*),MIN(started_at) FROM bar_jukebox_plays GROUP BY track_id
  ) GROUP BY track_id ORDER BY plays DESC,firstPlayed,track_id`).all().filter(row=>catalog.has(row.trackId)).slice(0,20).map(({trackId,plays})=>{const track=catalog.get(trackId);return {trackId,title:track.title,artist:track.artist||'',plays};});
  return {price:JUKEBOX_PRICE,queue:items,ranking};
 }
 function requestSong(actor,data){
  const key=requestKey(data.requestId),kind=mode(data.identityMode??'anonymous'),message=text(data.message,'点播留言');
  const albumRequest=typeof data.albumId==='string'&&data.albumId.length>0;
  if(albumRequest&&(data.albumId.length>100||data.trackId!==undefined))throw Error('请选择单曲或整张专辑。');
  return atomic(()=>{
   const old=db.prepare('SELECT * FROM bar_jukebox_requests WHERE employee_id=? AND request_key=?').get(actor.id,key);
   if(old){if((albumRequest?old.album_key!==data.albumId:!!old.album_key||old.track_id!==data.trackId)||old.identity_mode!==kind||old.message!==message)throw Error('这份点播凭据已使用。');return {ok:true};}
   const music=getMusic(),album=albumRequest&&groupMusicAlbums(music.tracks).find(a=>a.id===data.albumId),selected=albumRequest?album?.tracks:music.tracks.filter(t=>t.id===data.trackId);
   if(!music.enabled||!selected?.length)throw Error('这首歌或专辑暂时不能点播，请选择已上架曲目。');
   if(selected.length>50)throw Error('一张专辑最多点播 50 首。');
   queue(music);const now=clock(),pending=db.prepare("SELECT id,batch_id,employee_id,ends_at FROM bar_jukebox_requests WHERE status='active' AND ends_at>? ORDER BY ends_at DESC").all(now),batches=new Set(pending.map(r=>r.batch_id||r.id)),mine=new Set(pending.filter(r=>r.employee_id===actor.id).map(r=>r.batch_id||r.id));
   if(batches.size>=20||mine.size>=2||pending.length+selected.length>100)throw Error('点播队列暂满；每位客人最多保留两份点播（两首单曲、两张专辑或各一份）。');
   const price=JUKEBOX_PRICE*selected.length;
   if(balanceFor(actor.id)<price)throw Error(`余额不足，本次点播需要 ${price.toLocaleString('en-US')} ¤。`);
   let start=Math.max(now,pending[0]?.ends_at||now);const batch=randomUUID(),alias=author(actor.id,kind);
   recordLedger(actor.id,-price,'酒吧点播：'+(albumRequest?album.title:selected[0].title));
   const insert=db.prepare('INSERT INTO bar_jukebox_requests(id,employee_id,track_id,title,alias,identity_mode,message,price,created_at,starts_at,ends_at,request_key,batch_id,album_key) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
   for(const [index,track] of selected.entries()){
    const duration=Math.max(30,Math.min(900,Number(track.durationSeconds)||180))*1000;
    insert.run(randomUUID(),actor.id,track.id,track.title,alias,kind,message,JUKEBOX_PRICE,now,start,start+duration,index===0?key:key+':'+index,batch,albumRequest?data.albumId:'');start+=duration;
   }
   musicPreferenceCache.delete(actor.id);
   return {ok:true};
  });
 }
 const usualCache=new Map();
 const musicPreferenceCache=new Map();
 function preferredMusic(id){
  const cached=musicPreferenceCache.get(id);if(cached&&clock()-cached.at<60000)return cached.value;
  const music=getMusic(),catalog=new Map((music.enabled?music.tracks:[]).map(track=>[track.id,track]));
  const rows=db.prepare(`SELECT track_id AS trackId,starts_at AS startedAt FROM bar_jukebox_requests
   WHERE employee_id=? AND status='active' AND album_key='' AND starts_at>=? AND starts_at<=?`).all(id,clock()-5*86400000,clock()).filter(row=>catalog.has(row.trackId));
  const allDays=new Set(),byTrack=new Map();
  for(const row of rows){const day=dayFor(row.startedAt);allDays.add(day);if(!byTrack.has(row.trackId))byTrack.set(row.trackId,new Set());byTrack.get(row.trackId).add(day);}
  const ranked=[...byTrack].sort((a,b)=>b[1].size-a[1].size),best=ranked[0];
  const value=best&&best[1].size>=3&&best[1].size*5>=allDays.size*3&&(!ranked[1]||best[1].size>ranked[1][1].size)?{trackId:best[0],title:catalog.get(best[0]).title,days:best[1].size}:null;
  if(musicPreferenceCache.size>=1000)musicPreferenceCache.delete(musicPreferenceCache.keys().next().value);
  musicPreferenceCache.set(id,{at:clock(),value});return value;
 }
 function usual(id){
  const cached=usualCache.get(id);if(cached&&clock()-cached.at<60000)return cached.value;
  // Count actual half-serving consumption on distinct business days, never purchases alone.
  const eligible=new Set(barDrinks.filter(d=>d.id!=='mineral-water'&&d.orderable&&d.price>0).map(d=>d.id));
  const rows=db.prepare(`SELECT o.drink_id AS drinkId,s.day,o.id AS orderId
   FROM bar_sips s JOIN bar_orders o ON o.id=s.order_id JOIN bar_servings v ON v.order_id=o.id
   WHERE s.employee_id=? AND o.employee_id=s.employee_id AND s.created_at>=? AND s.created_at<=?
   AND o.price>0 AND o.gift_id IS NULL AND o.round_id IS NULL
   AND COALESCE(o.payer_id,o.employee_id)=o.employee_id AND v.volume_ml>0
   GROUP BY o.id,s.day HAVING SUM(s.amount_ml)*2>=v.volume_ml`).all(id,clock()-5*86400000,clock());
  const days=new Set(),counts=new Map();
  for(const row of rows){if(!eligible.has(row.drinkId))continue;days.add(row.day);let item=counts.get(row.drinkId);if(!item){item={drinkId:row.drinkId,days:new Set(),orders:0};counts.set(row.drinkId,item);}item.days.add(row.day);item.orders++;}
  const ranked=[...counts.values()].sort((a,b)=>b.days.size-a.days.size),best=ranked[0];
  const qualified=best&&best.days.size>=3&&best.days.size*5>=days.size*3&&(!ranked[1]||best.days.size>ranked[1].days.size);
  const value=qualified?{drinkId:best.drinkId,orders:best.orders,days:best.days.size,name:barDrinks.find(d=>d.id===best.drinkId).name}:null;
  if(usualCache.size>=1000)usualCache.delete(usualCache.keys().next().value);usualCache.set(id,{at:clock(),value});return value;
 }
 function prune(){
  // Settle expiry/refunds and register started songs before compacting history.
  sweep(true);queue();
  const cutoff=clock()-5*86400000;
  return atomic(()=>{
   const rows=db.prepare(`SELECT p.request_id,p.track_id,p.started_at FROM bar_jukebox_plays p
    LEFT JOIN bar_jukebox_requests r ON r.id=p.request_id
    WHERE p.started_at<? AND (r.id IS NULL OR r.ends_at<=? OR r.status<>'active')
    ORDER BY p.started_at,p.request_id LIMIT 500`).all(cutoff,clock());
   const tally=db.prepare('INSERT INTO bar_jukebox_totals VALUES(?,1,?) ON CONFLICT(track_id) DO UPDATE SET plays=plays+1,first_played=MIN(first_played,excluded.first_played)');
   for(const row of rows){tally.run(row.track_id,row.started_at);db.prepare('DELETE FROM bar_jukebox_plays WHERE request_id=?').run(row.request_id);db.prepare('DELETE FROM bar_jukebox_requests WHERE id=?').run(row.request_id);}
   // Do not remove requests whose play receipts are still waiting for a later batch.
   db.prepare(`DELETE FROM bar_jukebox_requests WHERE id IN (SELECT r.id FROM bar_jukebox_requests r
    WHERE r.created_at<? AND (r.ends_at<=? OR r.status<>'active')
    AND NOT EXISTS(SELECT 1 FROM bar_jukebox_plays p WHERE p.request_id=r.id) LIMIT 500)`).run(cutoff,clock());
   return rows.length;
  });
 }
 return {contacts,personal,leave,receive,queue,requestSong,usual,preferredMusic,prune,invalidate(id){usualCache.delete(id);musicPreferenceCache.delete(id);}};
}
