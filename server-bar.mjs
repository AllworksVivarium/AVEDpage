import {createBarPenaltyAward} from './server-bar-achievements.mjs';
import {AsyncLocalStorage} from 'node:async_hooks';
import {createStateDelta,encodeStateFields} from './server-state-delta.mjs';
import dialogueData from './public/bar-dialogue.js';
import {installBarDialogue} from './server-bar-dialogue.mjs';
import {installBarPouring} from './server-bar-pouring.mjs';
import {barDrinks} from './server-bar-catalog.mjs';
import {randomInt,randomUUID} from 'node:crypto';
import {createBarCheers} from './server-bar-cheers.mjs';
import {installBarPreferences,barToleranceOptions,barGlassware,barFeatures} from './server-bar-preferences.mjs';
import {installBarDrinking,barBusinessDay} from './server-bar-drinking.mjs';
import {installBarCoasters} from './server-bar-coasters.mjs';
import {installBarHospitality} from './server-bar-hospitality.mjs';
import {installBarExtras} from './server-bar-extras.mjs';
import {installDuyiDialogue,duyiBottleSipLine} from './server-bar-duyi.mjs';
import {installBarStats} from './server-bar-stats.mjs';
import {installBarRetention} from './server-bar-retention.mjs';

export const barDay=barBusinessDay;
const DAY=86400000;
const bartenderProfiles=dialogueData.defaults.server;
const bartenderIds=['jiang-zhengyi','waer','duyi','afulei','bicuillute','guanjue'];
const selectableBartenderIds=['jiang-zhengyi','waer','duyi','afulei','none'];
const shiftBlocks=[
 {from:0,to:5,shiftId:'night'},
 {from:5,to:11,shiftId:'morning'},
 {from:11,to:14,shiftId:'noon'},
 {from:14,to:18,shiftId:'afternoon'},
 {from:18,to:22,shiftId:'evening'},
 {from:22,to:24,shiftId:'night'}
];
const shiftClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
export function barScheduleAt(time,roster=bartenderIds){
 if(!roster.length)throw Error('调酒师排班不能为空。');
 const parts=Object.fromEntries(shiftClock.formatToParts(new Date(time)).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
 const hour=Number(parts.hour),blockIndex=Math.floor(hour/2),greetingShift=shiftBlocks.find(block=>hour>=block.from&&hour<block.to);
 const dayOrdinal=Math.floor(Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day))/DAY);
 return {blockKey:`${parts.year}-${parts.month}-${parts.day}:${blockIndex}`,blockIndex,shiftId:greetingShift.shiftId,bartenderId:roster[(dayOrdinal+blockIndex)%roster.length]};
}
const pickLine=lines=>lines?.length?lines[randomInt(lines.length)]:null;

export function bartenderForViewer(npc,contained){
 const lines=bartenderProfiles[npc.id]?.lines;
 return {...npc,containmentGreetings:contained?lines?.containmentGreetings||[]:[]};
}

export function installBar({db,send,readBody,requireEmployee,sessionEmployee,balanceFor,recordLedger,isContainment=()=>false,requireAdmin=()=>null,getMusic=()=>({enabled:true,previewFallback:true,tracks:[]}),clock=()=>Date.now(),heartbeatMs=15000,dialogueRandom=Math.random}){
 db.exec(`CREATE TABLE IF NOT EXISTS bar_orders(id INTEGER PRIMARY KEY,employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,day TEXT NOT NULL,drink_id TEXT NOT NULL,price INTEGER NOT NULL,request_key TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(employee_id,request_key));
 CREATE INDEX IF NOT EXISTS bar_orders_day ON bar_orders(day,employee_id,id DESC);
 CREATE TABLE IF NOT EXISTS bar_messages(id INTEGER PRIMARY KEY,employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,alias TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS bar_messages_date ON bar_messages(created_at,id);
 CREATE TABLE IF NOT EXISTS bar_one_visits(employee_id INTEGER PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,triggered INTEGER NOT NULL DEFAULT 0,active INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS bar_bartender_choices(employee_id INTEGER PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,block_key TEXT NOT NULL,bartender_id TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS bar_stowed_drinks(order_id INTEGER PRIMARY KEY REFERENCES bar_orders(id) ON DELETE CASCADE,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,request_key TEXT NOT NULL,UNIQUE(employee_id,request_key));
 CREATE TABLE IF NOT EXISTS bar_jiang_finished(order_id INTEGER PRIMARY KEY REFERENCES bar_orders(id) ON DELETE CASCADE,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,finished_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS bar_waer_finished(order_id INTEGER PRIMARY KEY REFERENCES bar_orders(id) ON DELETE CASCADE,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,finished_at INTEGER NOT NULL);`);
 if(!db.prepare('PRAGMA table_info(bar_messages)').all().some(column=>column.name==='identity_mode'))db.exec("ALTER TABLE bar_messages ADD COLUMN identity_mode TEXT NOT NULL DEFAULT 'anonymous' CHECK(identity_mode IN ('anonymous','real'))");
 const dialogue=installBarDialogue({db,send,readBody,requireAdmin,onChange:()=>broadcast()});
 const stats=installBarStats({db,send,readBody,requireEmployee,requireAdmin,names:dialogueData.names,clock});
 const triggerContext=new AsyncLocalStorage();
 const allow=id=>triggerContext.getStore()?.(id)??true;
 const viewProfiles=dialogueData.bindServers(()=>dialogue.overrides());
 const getDialogueContext=()=>{
  const context=triggerContext.getStore();if(!context?.employeeId)return {};
  context.variables??=dialogueVariables(context.employeeId);
  return {...context.variables,...context.eventValues};
 };
 const bartenderProfiles=dialogueData.bindServers(()=>dialogue.overrides(),allow,getDialogueContext);
 const preferences=installBarPreferences({db,clock});
 const streams=new Map(),lastChat=new Map();
 const iso=()=>new Date(clock()).toISOString();
 const name=id=>db.prepare('SELECT anonymous_name FROM profiles WHERE employee_id=?').get(id)?.anonymous_name||'匿名员工';
 const drinking=installBarDrinking({db,clock,preferences,name}),coasters=installBarCoasters({db,clock,dayFor:barDay,name,isContainment});
 const currentOrder=drinking.currentOrder;
 const pouring=installBarPouring({db,clock,preferences,drinking});
 const hospitality=installBarHospitality({db,clock,dayFor:barDay,name,isOnline:id=>[...streams.values()].some(client=>client.id===id),balanceFor,recordLedger,drinking});
 const extras=installBarExtras({db,clock,dayFor:barDay,name,balanceFor,recordLedger,drinking,isContainment,getMusic});
 const waterCountQuery=db.prepare("SELECT COUNT(*) AS count FROM bar_orders WHERE employee_id=? AND drink_id='mineral-water' AND id>COALESCE((SELECT MAX(id) FROM bar_orders WHERE employee_id=? AND drink_id<>'mineral-water'),0)");
 function dialogueVariables(id,{order=currentOrder(id),regular=extras.usual(id),storedDrinks=extras.personal(id),guests}={}){
  const other=guests?.find(guest=>guest.employeeId!==id),otherId=[...streams.values()].find(client=>client.id!==id)?.id;
  return {'{偏好乐曲名}':extras.preferredMusic(id)?.title,'{真名}':db.prepare('SELECT display_name FROM employees WHERE id=?').get(id)?.display_name,'{饮品名}':barDrinks.find(drink=>drink.id===order?.drinkId)?.name,'{常喝饮品名}':regular?.name,'{其她客人}':other?.alias||(otherId?name(otherId):undefined),'{瓶数}':waterCountQuery.get(id,id).count,'{留酒人}':storedDrinks.items.find(item=>item.direction==='incoming'&&item.status==='pending')?.senderName};
 }
 const markPenaltyAchievement=createBarPenaltyAward(db);
 const duyi=installDuyiDialogue({db,clock,recordLedger,onTouch:(charge,count=1)=>stats.recordTouch('duyi',charge,count),lines:bartenderProfiles.duyi.lines,water:dialogueData.bindGroup('duyi','water',dialogueData.defaults.water,()=>dialogue.overrides(),allow,getDialogueContext),managedProbability:true,originalLine:(key,text)=>dialogueData.originalLine('duyi','server',key,text,()=>dialogue.overrides(),getDialogueContext)});
 const touchVisits=new Map();
 const touchVisit=id=>{if(!touchVisits.has(id)){touchVisits.set(id,randomUUID());while(touchVisits.size>4096)touchVisits.delete(touchVisits.keys().next().value);}return touchVisits.get(id);};
 const jiangTouches=new Map();
 function jiangTouch(employeeId,requestId,{at,record=true}={}){
  if(typeof requestId!=='string'||!/^[a-f0-9-]{36}$/.test(requestId))throw Error('触碰操作无效。');
  let entry=jiangTouches.get(employeeId);if(!entry){entry={count:0,times:[],requests:new Map()};jiangTouches.set(employeeId,entry);}
  if(entry.requests.has(requestId))return entry.requests.get(requestId);
  const now=Math.max(entry.times.at(-1)||0,Math.min(clock(),Math.max(clock()-30000,Number.isFinite(at)?at:clock())));entry.count++;entry.times=entry.times.filter(time=>time>=now-10000);entry.times.push(now);
  const notice=entry.count>8&&entry.times.length>8,lines=bartenderProfiles['jiang-zhengyi'].lines;
  const spoken={text:pickLine(entry.count<=8?lines.touchFirst:notice?lines.touchMany:lines.touchRepeat),charge:0,notice};
  if(record)stats.recordTouch('jiang-zhengyi');entry.requests.set(requestId,spoken);if(entry.requests.size>100)entry.requests.delete(entry.requests.keys().next().value);return spoken;
 }
 const cheers=createBarCheers({db,clock,dayFor:barDay,name,currentOrder,currentGlass:id=>preferences.get(id).glassId,isOnline:id=>[...streams.values()].some(client=>client.id===id)});
 const retention=installBarRetention({db,clock,dayFor:barDay});
 function prune(){
  db.prepare('DELETE FROM bar_messages WHERE created_at<?').run(new Date(clock()-5*DAY).toISOString());
  for(const id of retention.prune()){drinking.invalidate(id);extras.invalidate(id);}
  extras.prune();
 }
 const withIdentity=item=>({...item,isContainment:!!item.employeeId&&isContainment(item.employeeId)});
 const leaderboard=()=>{const board=drinking.leaderboard();return {...board,items:board.items.map(withIdentity)};};
 function history(before=Number.MAX_SAFE_INTEGER){const rows=db.prepare('SELECT id,employee_id AS employeeId,alias,identity_mode AS identityMode,body,created_at AS createdAt FROM bar_messages WHERE id<? AND created_at>=? ORDER BY id DESC LIMIT 41').all(before,new Date(clock()-5*DAY).toISOString());return {items:rows.slice(0,40).reverse().map(withIdentity),nextBefore:rows.length>40?rows[39].id:null};}
 let stateVersion=0;
 function shared(){
  const ids=[...new Set([...streams.values()].map(x=>x.id))],day=barDay(clock());
  const guests=ids.slice(0,100).map(id=>withIdentity({employeeId:id,alias:name(id),glassId:preferences.get(id).glassId,drink:currentOrder(id,day)})),round=hospitality.activeRound(),music=getMusic();
  return {stateVersion:++stateVersion,dialogueTriggerSettings:dialogue.settings(),dialogueOverrides:dialogue.overrides(),day,serverTime:clock(),onlineCount:ids.length,guests,hostedRound:round?withIdentity(round):null,cheers:cheers.shared(),recentSips:drinking.recent(),leaderboard:leaderboard(),music,jukebox:extras.queue(music),...history()};
 }
 function rollOneVisit(id){
  const chance=db.prepare('SELECT username FROM employees WHERE id=?').get(id)?.username==='阿芙蕾'?20:5;
  const replacement=randomInt(100)<chance?1:0;
  db.prepare('INSERT INTO bar_one_visits(employee_id,triggered,active) VALUES(?,?,?) ON CONFLICT(employee_id) DO UPDATE SET triggered=excluded.triggered,active=excluded.active').run(id,replacement,replacement);
 }
 function bartenderFor(id){
  const duty=barScheduleAt(clock()),choice=db.prepare('SELECT block_key AS blockKey,bartender_id AS bartenderId FROM bar_bartender_choices WHERE employee_id=?').get(id);
  let selected=choice&&(bartenderIds.includes(choice.bartenderId)||choice.bartenderId==='none')?choice.bartenderId:duty.bartenderId;
  if(selected==='afulei'&&db.prepare('SELECT active FROM bar_one_visits WHERE employee_id=?').get(id)?.active)selected='one';
  if(selected==='none')return {id:'none',name:'无人',image:'',shiftId:duty.shiftId,containmentGreetings:[]};
  const bartender=bartenderProfiles[selected];
  return {...bartenderForViewer({id:bartender.id,name:bartender.name,image:bartender.image,shiftId:duty.shiftId},false),containmentGreetings:isContainment(id)?viewProfiles[bartender.id].lines.containmentGreetings||[]:[]};
 }
 const nameFlags=invite=>({...invite,senderIsContainment:isContainment(invite.senderId),recipientIsContainment:isContainment(invite.recipientId)});
 const hospitalityState=id=>{const personal=hospitality.personal(id);return {...personal,gifts:personal.gifts.map(gift=>{const marked=nameFlags(gift),{senderId,recipientId,...safe}=marked;return {...safe,direction:recipientId===id?'incoming':'outgoing'};}),lastRound:personal.lastRound?withIdentity(personal.lastRound):null};};
 const state=(id,common=shared())=>{const storedDrinks=extras.personal(id),order=currentOrder(id,common.day),regular=extras.usual(id),npc=bartenderFor(id);return {...common,touchVisitId:touchVisit(id),dialogueVariables:dialogueVariables(id,{order,regular,storedDrinks,guests:common.guests}),npc,oneReplacement:!!db.prepare('SELECT active FROM bar_one_visits WHERE employee_id=?').get(id)?.active,bartenderOptions:selectableBartenderIds.map(key=>({id:key,name:key==='none'?'无人':bartenderProfiles[key].name})),futureBartenders:['bicuillute','guanjue'].map(key=>({id:key,name:bartenderProfiles[key].name,ready:false})),touchState:npc.id==='duyi'?duyi.touchState(id):null,selfId:id,selfIsContainment:isContainment(id),myDrink:order,balance:balanceFor(id),hospitality:hospitalityState(id),storedDrinks,regularDrink:regular,preferredMusic:extras.preferredMusic(id),hasCoasterMessages:!!db.prepare('SELECT 1 FROM bar_coasters WHERE updated_at>=? LIMIT 1').get(clock()-30*DAY),cheersInvites:cheers.personal(id).map(nameFlags),barPreferences:preferences.get(id),drinking:drinking.status(id)};};
 const online=id=>[...streams.values()].some(client=>client.id===id);
 function detach(response){const client=streams.get(response);if(!client)return false;streams.delete(response);if(!online(client.id)){drinking.seen(client.id,{force:true});duyi.resetTouch(client.id);jiangTouches.delete(client.id);}return true;}
 function emit(response,data,commonFields){if(response.destroyed||response.writableLength>262144){detach(response);response.destroy();return;}response.write('event: bar\ndata: '+(streams.get(response)?.encode?.(data,commonFields)??JSON.stringify(data))+'\n\n');}
 let broadcastTimer=null;
 function broadcast(){if(broadcastTimer||!streams.size)return;broadcastTimer=setTimeout(()=>{broadcastTimer=null;try{if(!streams.size)return;const common=shared(),commonFields=encodeStateFields(common),personal=new Map();for(const [response,client] of streams){if(!personal.has(client.id))personal.set(client.id,state(client.id,common));emit(response,personal.get(client.id),commonFields);}}catch(error){console.error('Bar update:',error.message);}},200);broadcastTimer.unref();}
 let lastPrune=clock();const timer=setInterval(()=>{try{for(const [response,client] of streams){const actor=sessionEmployee(client.req);if(!actor||actor.id!==client.id){detach(response);response.end();}}if(clock()-lastPrune>3600000){prune();lastPrune=clock();}for(const id of new Set([...streams.values()].map(client=>client.id)))drinking.seen(id);if(streams.size)broadcast();}catch(error){console.error('Bar heartbeat:',error.message);}},heartbeatMs);timer.unref();prune();
 return {currentOrder,history,prune,refresh:broadcast,forgetAccount(id){touchVisits.delete(id);lastChat.delete(id);for(const [response,client] of streams)if(client.id===id){streams.delete(response);response.end();}broadcast();},close(){clearInterval(timer);if(broadcastTimer)clearTimeout(broadcastTimer);for(const id of new Set([...streams.values()].map(client=>client.id)))drinking.seen(id,{force:true});for(const response of [...streams.keys()])response.end();streams.clear();},handle:(req,res,url)=>triggerContext.run(dialogueData.createTriggerRolls(()=>dialogue.settings(),dialogueRandom),async()=>{
  if(await stats.handle(req,res,url))return true;
  if(await dialogue.handle(req,res,url))return true;
  const path=url.pathname;if(!path.startsWith('/api/player/bar'))return false;
  const cheersReply=path.match(/^\/api\/player\/bar\/cheers\/([a-f0-9-]{36})$/);
  const hospitalityReply=path.match(/^\/api\/player\/bar\/(gifts|rounds)\/([1-9]\d{0,14})$/);
  const storedReply=path.match(/^\/api\/player\/bar\/kept-drinks\/([1-9]\d{0,14})$/);
 if(!['/api/player/bar/notifications','/api/player/bar/enter','/api/player/bar','/api/player/bar/events','/api/player/bar/orders','/api/player/bar/messages','/api/player/bar/cheers','/api/player/bar/preferences','/api/player/bar/bartender','/api/player/bar/touch','/api/player/bar/stow-drink','/api/player/bar/pour','/api/player/bar/sip','/api/player/bar/coaster','/api/player/bar/ranking','/api/player/bar/gifts','/api/player/bar/rounds','/api/player/bar/contacts','/api/player/bar/kept-drinks','/api/player/bar/jukebox'].includes(path)&&!cheersReply&&!hospitalityReply&&!storedReply){send(res,404,{error:'未找到酒吧接口。'});return true;}
  const actor=requireEmployee(req,res);if(!actor)return true;
  triggerContext.getStore().employeeId=actor.id;
  try{
   if(path==='/api/player/bar/bartender'&&req.method==='POST'){const data=await readBody(req),bartenderId=data?.bartenderId===''?'none':data?.bartenderId;if(!selectableBartenderIds.includes(bartenderId))throw Error('请选择有效的调酒师。');db.prepare('INSERT INTO bar_bartender_choices(employee_id,block_key,bartender_id) VALUES(?,?,?) ON CONFLICT(employee_id) DO UPDATE SET block_key=excluded.block_key,bartender_id=excluded.bartender_id').run(actor.id,barScheduleAt(clock()).blockKey,bartenderId);send(res,200,data.compact?{selfId:actor.id,npc:bartenderFor(actor.id),balance:balanceFor(actor.id),touchState:bartenderId==='duyi'?duyi.touchState(actor.id):null,stateVersion:++stateVersion,serverTime:clock()}:state(actor.id));return true;}
   if(path==='/api/player/bar/touch'&&req.method==='POST'){
    const data=await readBody(req),npc=bartenderFor(actor.id),batch=Array.isArray(data.touches),items=batch?data.touches:[data];
    if(batch&&!['duyi','jiang-zhengyi'].includes(data.bartenderId)||!items.length||items.length>32||items.some(item=>!item||!['head','arms','body'].includes(item.part)||typeof item.requestId!=='string'||!/^[a-f0-9-]{36}$/.test(item.requestId)||batch&&(!Number.isFinite(item.at)||item.at<0))||new Set(items.map(item=>item.requestId)).size!==items.length)throw Error('触碰操作无效。');
    let results=[];
    if((!batch||data.visitId===touchVisit(actor.id))&&(!data.bartenderId||data.bartenderId===npc.id)&&['duyi','jiang-zhengyi'].includes(npc.id)){
     if(npc.id==='duyi')results=batch?duyi.batch(actor.id,items,()=>triggerContext.getStore().begin()):[duyi.touch({employeeId:actor.id,part:data.part,requestId:data.requestId})];
     else{const before=jiangTouches.get(actor.id)?.count||0;results=items.map(item=>{triggerContext.getStore().begin();return jiangTouch(actor.id,item.requestId,{at:item.at,record:!batch});});if(batch&&(jiangTouches.get(actor.id)?.count||0)>before)stats.recordTouch('jiang-zhengyi',0,(jiangTouches.get(actor.id)?.count||0)-before);}
    }
    if(npc.id==='duyi'&&results.some(item=>item.charge>=10000)||npc.id==='jiang-zhengyi'&&results.some(item=>item.notice))markPenaltyAchievement(actor.id);
    const spoken=results.findLast(item=>item.text)||results.at(-1),compact=batch||data.compact;
    send(res,200,{...(compact?{selfId:actor.id,npcId:npc.id,stateVersion:++stateVersion,serverTime:clock(),balance:balanceFor(actor.id),touchState:npc.id==='duyi'?duyi.touchState(actor.id):null}:state(actor.id)),bartenderLine:spoken?.text??null,touchCharge:results.reduce((total,item)=>total+item.charge,0),bartenderNotice:npc.id==='jiang-zhengyi'&&results.some(item=>item.notice),...(batch?{touchResults:items.map((item,index)=>({requestId:item.requestId,charge:results[index]?.charge||0})),acknowledgedTouches:items.map(item=>item.requestId)}:{})});return true;
   }
   if(path==='/api/player/bar/stow-drink'&&req.method==='POST'){
    const data=await readBody(req);if(!Number.isSafeInteger(data.orderId)||typeof data.requestId!=='string'||!/^[a-f0-9-]{36}$/.test(data.requestId))throw Error('请选择要收起的饮品。');
    const old=db.prepare('SELECT order_id AS orderId FROM bar_stowed_drinks WHERE employee_id=? AND request_key=?').get(actor.id,data.requestId);
    if(old){if(old.orderId!==data.orderId)throw Error('收起凭据已使用。');send(res,200,state(actor.id));return true;}
    const current=currentOrder(actor.id);if(!current||current.id!==data.orderId)throw Error('饮品已经更换，请重新打开。');
    db.exec('SAVEPOINT bar_stow_drink');try{db.prepare('INSERT INTO bar_stowed_drinks(order_id,employee_id,request_key) VALUES(?,?,?)').run(current.id,actor.id,data.requestId);db.prepare('INSERT INTO bar_table_state(employee_id,last_seen,cleared_through) VALUES(?,?,?) ON CONFLICT(employee_id) DO UPDATE SET cleared_through=MAX(cleared_through,excluded.cleared_through)').run(actor.id,clock(),current.id);db.exec('RELEASE bar_stow_drink');}catch(error){db.exec('ROLLBACK TO bar_stow_drink; RELEASE bar_stow_drink');throw error;}
    drinking.invalidate(actor.id);send(res,200,state(actor.id));broadcast();return true;
   }
   if(path==='/api/player/bar/notifications'&&req.method==='GET'){const items=db.prepare("SELECT id,recipient_mode AS recipientMode FROM bar_stored_drinks WHERE recipient_id=? AND sender_id<>? AND status='pending' AND expires_at>? ORDER BY id DESC").all(actor.id,actor.id,clock());send(res,200,{items});return true;}
   if(path==='/api/player/bar/contacts'&&req.method==='GET'){send(res,200,{items:extras.contacts(actor,url.searchParams.get('mode')||'anonymous',url.searchParams.get('q')||'')});return true;}
   if(req.method==='POST'&&(storedReply||path==='/api/player/bar/kept-drinks'||path==='/api/player/bar/jukebox')){const data=await readBody(req),songRequest=path.endsWith('/jukebox'),priorSong=songRequest&&typeof data.requestId==='string'&&db.prepare('SELECT 1 FROM bar_jukebox_requests WHERE employee_id=? AND request_key=?').get(actor.id,data.requestId);if(storedReply)extras.receive(actor,Number(storedReply[1]),data);else if(songRequest){extras.requestSong(actor,data);extras.invalidate(actor.id);}else extras.leave(actor,data);const npc=songRequest&&!priorSong?bartenderFor(actor.id):null,lines=bartenderProfiles[npc?.id]?.lines;let spoken=null,containmentLine=false;if(npc?.id==='duyi')spoken=pickLine(lines.song);else if(npc?.id==='jiang-zhengyi'){containmentLine=isContainment(actor.id);spoken=pickLine(containmentLine?lines.containmentSong:lines.song);}else if(npc?.id==='waer'){const music=getMusic(),album=data.albumId?music.albums?.find(item=>item.id===data.albumId)?.title:music.tracks?.find(track=>track.id===data.trackId)?.album,pool=[...lines.song,...(album==='Analog Ambience'?lines.songAnalog:[]),...(/Nocturne for Dramoir|Noctrune for Dramoir/i.test(album||'')?lines.songNocturne:[])];spoken=pickLine(pool);}else if(['afulei','one'].includes(npc?.id)){const music=getMusic(),analog=data.albumId?music.albums?.find(album=>album.id===data.albumId)?.title==='Analog Ambience':music.tracks?.find(track=>track.id===data.trackId)?.album==='Analog Ambience',pool=[...lines.song,...(analog?lines.songAnalog:[]),...(isContainment(actor.id)?lines.containmentSong:[])];spoken=pickLine(pool);containmentLine=!!spoken&&lines.containmentSong.includes(spoken);}send(res,200,{...state(actor.id),...(spoken?{bartenderLine:spoken,...(containmentLine?{bartenderLineContainment:true}:{})}:{})});broadcast();return true;}
   if(req.method==='POST'&&(hospitalityReply||path==='/api/player/bar/gifts'||path==='/api/player/bar/rounds')){
    const data=await readBody(req);
    if(hospitalityReply){if(hospitalityReply[1]==='gifts')hospitality.respond(actor,Number(hospitalityReply[2]),data);else hospitality.endRound(actor,Number(hospitalityReply[2]));}
    else if(path.endsWith('/gifts'))hospitality.invite(actor,data);else hospitality.startRound(actor,data);
    send(res,200,state(actor.id));broadcast();return true;
   }
   if(path==='/api/player/bar/sip'&&req.method==='POST'){
    const before=currentOrder(actor.id),npc=bartenderFor(actor.id),priorBoard=['waer','duyi'].includes(npc.id)?drinking.leaderboard().items:null,result=drinking.sip(actor,await readBody(req)),after=currentOrder(actor.id),finished=before?.remainingMl>0&&after?.remainingMl===0&&before.id===after.id,lines=bartenderProfiles[npc.id]?.lines;
    if(before?.id===after?.id&&after.sipsTaken>before.sipsTaken)extras.invalidate(actor.id);
    triggerContext.getStore().eventValues={'{饮品名}':barDrinks.find(drink=>drink.id===before?.drinkId)?.name};
    const strength=barDrinks.find(drink=>drink.id===before?.drinkId)?.serving?.strength||0,selfPaid=finished&&db.prepare('SELECT COALESCE(payer_id,employee_id) AS payerId FROM bar_orders WHERE id=?').get(before.id)?.payerId===actor.id;
    let spoken=selfPaid&&npc.id==='duyi'?duyi.finished({employeeId:actor.id,orderId:before.id,drinkId:before.drinkId,drinkName:barDrinks.find(drink=>drink.id===before.drinkId)?.name||'饮品',otherGuests:shared().guests.filter(guest=>guest.employeeId!==actor.id),topDrinkers:leaderboard().items.slice(0,3)}):selfPaid?{text:pickLine(strength>0?lines?.finishedAlcohol||lines?.finished:lines?.finished)}:null,containmentLine=false;
    if(finished&&['afulei','one'].includes(npc.id)){const contained=isContainment(actor.id),line=pickLine([...lines.finished,...(strength>0?lines.finishedAlcohol:[]),...(contained?lines.containmentFinished:[])]);spoken={text:line};containmentLine=contained&&lines.containmentFinished.includes(line);}
    if(finished&&npc.id==='waer'){
     containmentLine=isContainment(actor.id);
     const inserted=db.prepare('INSERT OR IGNORE INTO bar_waer_finished(order_id,employee_id,finished_at) VALUES(?,?,?)').run(before.id,actor.id,clock());
     const count=inserted.changes?db.prepare('SELECT COUNT(*) AS count FROM bar_waer_finished WHERE employee_id=? AND finished_at>=?').get(actor.id,clock()-300000).count:0;
     spoken={text:pickLine(count===3?lines.threeFinished:containmentLine?[...lines.finished,...lines.containmentFinished]:strength>0?lines.finishedAlcohol:lines.finished)};
     containmentLine=containmentLine&&lines.containmentFinished.includes(spoken.text);
    }
    if(finished&&npc.id==='jiang-zhengyi'){
     const inserted=db.prepare('INSERT OR IGNORE INTO bar_jiang_finished(order_id,employee_id,finished_at) VALUES(?,?,?)').run(before.id,actor.id,clock());
     const count=inserted.changes?db.prepare('SELECT COUNT(*) AS count FROM bar_jiang_finished WHERE employee_id=? AND finished_at>=?').get(actor.id,clock()-300000).count:0;
     containmentLine=isContainment(actor.id);
     spoken={text:pickLine(count===3?lines.threeFinished:containmentLine?lines.containmentFinished:lines.finished)};
    }
    if(npc.id==='duyi'&&before?.id===after?.id&&after.sipsTaken>before.sipsTaken){
     const bottleLine=duyiBottleSipLine(barDrinks.find(drink=>drink.id===before.drinkId),before.drinkFrom,randomInt,bartenderProfiles.duyi.lines,true);
     if(bottleLine){spoken={text:bottleLine};containmentLine=false;}
    }
    if(['waer','duyi'].includes(npc.id)&&priorBoard?.some(item=>item.employeeId!==actor.id)&&priorBoard[0]?.employeeId!==actor.id&&drinking.leaderboard().items[0]?.employeeId===actor.id){spoken={text:pickLine(lines.rankFirst)};containmentLine=false;}
    send(res,200,{...state(actor.id),receipt:result.receipt,...(spoken?.text?{bartenderLine:spoken.text,bartenderEnlargeCup:!!spoken.enlargeCup,...(containmentLine?{bartenderLineContainment:true}:{})}:{})});broadcast();return true;
   }
   if(path==='/api/player/bar/coaster'&&req.method==='GET'){send(res,200,coasters.read(actor.id,Number(url.searchParams.get('exclude'))||0));return true;}
   if(path==='/api/player/bar/coaster'&&req.method==='POST'){send(res,200,coasters.write(actor,await readBody(req)));return true;}
   if(path==='/api/player/bar/ranking'&&req.method==='GET'){send(res,200,{...leaderboard(),mine:drinking.status(actor.id)});return true;}
   if(path==='/api/player/bar/pour'&&req.method==='POST'){const receipt=pouring.change(actor,await readBody(req));send(res,200,{...state(actor.id),pourReceipt:receipt});broadcast();return true;}
   if(path==='/api/player/bar/preferences'&&req.method==='POST'){const data=await readBody(req),previous=preferences.get(actor.id),order=currentOrder(actor.id);if(Object.hasOwn(data,'glassId')&&data.glassId!==previous.glassId&&order?.glassMl>0)throw Error('先喝完杯中的饮品，再换杯或收起杯子。');const result=preferences.save(actor.id,data);if(Object.hasOwn(data,"glassId")&&!result.glassId&&order){db.prepare("UPDATE bar_servings SET drink_from='bottle' WHERE order_id=?").run(order.id);drinking.invalidate(actor.id);}const npc=bartenderFor(actor.id),contained=npc.id==='jiang-zhengyi'&&isContainment(actor.id),line=Object.hasOwn(data,'glassId')&&result.glassId!==previous.glassId&&result.glassId&&!order?pickLine(contained?bartenderProfiles[npc.id]?.lines.containmentCup:bartenderProfiles[npc.id]?.lines.cup):null;send(res,200,{barPreferences:result,myDrink:currentOrder(actor.id),...(line?{bartenderLine:line,...(contained?{bartenderLineContainment:true}:{})}:{})});broadcast();return true;}
   if(req.method==='POST'&&(path==='/api/player/bar/cheers'||cheersReply)){
    const data=await readBody(req),result=cheersReply?cheers.respond(actor,cheersReply[1],data):cheers.request(actor,data);send(res,200,result);broadcast();return true;
   }
   if(path==='/api/player/bar/events'&&req.method==='GET'){
    if([...streams.values()].filter(x=>x.id===actor.id).length>=4){send(res,429,{error:'酒吧窗口已达上限，请关闭重复页面。'});return true;}
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});res.write(': bar connected\n\n');
    if(!online(actor.id))drinking.visit(actor.id);streams.set(res,{id:actor.id,req,encode:url.searchParams.get('delta')==='1'?createStateDelta():null});res.on('close',()=>{if(detach(res))broadcast();});broadcast();return true;
   }
   if(path==='/api/player/bar'&&req.method==='GET'||path==='/api/player/bar/enter'&&req.method==='POST'){if(path.endsWith('/enter')){await readBody(req);touchVisits.set(actor.id,randomUUID());while(touchVisits.size>4096)touchVisits.delete(touchVisits.keys().next().value);duyi.beginVisit(actor.id);const duty=barScheduleAt(clock());db.prepare('INSERT INTO bar_bartender_choices(employee_id,block_key,bartender_id) VALUES(?,?,?) ON CONFLICT(employee_id) DO UPDATE SET block_key=excluded.block_key,bartender_id=excluded.bartender_id').run(actor.id,duty.blockKey,duty.bartenderId);rollOneVisit(actor.id);broadcast();}if(!online(actor.id))drinking.visit(actor.id);send(res,200,{...state(actor.id),menu:barDrinks,glassware:barGlassware,features:barFeatures,toleranceOptions:barToleranceOptions.map(({id,label})=>({id,label}))});return true;}
   if(path==='/api/player/bar/messages'&&req.method==='GET'){
    const raw=url.searchParams.get('before'),before=raw===null?Number.MAX_SAFE_INTEGER:Number(raw);if(!Number.isSafeInteger(before)||before<1)throw Error('聊天记录页码无效。');send(res,200,history(before));return true;
   }
   if(path==='/api/player/bar/messages'&&req.method==='POST'){
    const data=await readBody(req);if(typeof data.body!=='string'||!data.body.trim()||Array.from(data.body.trim()).length>300)throw Error('消息请填写 1–300 字。');
    const identityMode=data.identityMode===undefined?'anonymous':data.identityMode;if(!['anonymous','real'].includes(identityMode))throw Error('请选择实名或匿名。');
    if(clock()-(lastChat.get(actor.id)??-Infinity)<1500){send(res,429,{error:'慢一点，上一句话刚刚送达。'});return true;}
    const author=identityMode==='real'?db.prepare('SELECT display_name FROM employees WHERE id=?').get(actor.id)?.display_name:name(actor.id);
    const result=db.prepare('INSERT INTO bar_messages(employee_id,alias,identity_mode,body,created_at) VALUES(?,?,?,?,?)').run(actor.id,author||'员工',identityMode,data.body.trim(),iso());lastChat.set(actor.id,clock());if(lastChat.size>1000)for(const [id,at] of lastChat)if(clock()-at>60000)lastChat.delete(id);
    send(res,201,{ok:true,id:Number(result.lastInsertRowid)});broadcast();return true;
   }
   if(path==='/api/player/bar/orders'&&req.method==='POST'){
    const data=await readBody(req),regular=extras.usual(actor.id),beforeOrder=currentOrder(actor.id),previous=typeof data.requestId==='string'?db.prepare('SELECT id FROM bar_orders WHERE employee_id=? AND request_key=?').get(actor.id,data.requestId):null,receipt=hospitality.order(actor,data);extras.invalidate(actor.id);const drink=barDrinks.find(item=>item.id===data.drinkId);
    if(!previous&&drink?.menuGroup?.id==='cocktails'&&preferences.get(actor.id).glassId)preferences.save(actor.id,{glassId:null});
    const view=state(actor.id),lines=bartenderProfiles[view.npc.id]?.lines;
    let containmentLine=!previous&&data.drinkId!=='mineral-water'&&regular?.drinkId===data.drinkId&&isContainment(actor.id);
    const orderId=view.myDrink?.id,duyiSpoken=!previous&&view.npc.id==='duyi'&&orderId&&drink?duyi.order({employeeId:actor.id,orderId,drink,regular,containment:isContainment(actor.id),realName:db.prepare('SELECT display_name FROM employees WHERE id=?').get(actor.id)?.display_name||'客人',rapid:beforeOrder?.remainingMl>0&&beforeOrder.sipsTaken===0&&clock()-Date.parse(beforeOrder.createdAt)<=300000}):null;
    let spoken=duyiSpoken?duyiSpoken.text:(previous?null:data.drinkId==='mineral-water'?pickLine(lines?.water):regular?.drinkId===data.drinkId?pickLine(containmentLine?lines?.containmentRegular?.(drink.name):lines?.regular?.(drink.name)):null),afuleiContainment=false;
    if(!previous&&view.npc.id==='afulei'&&drink){
     const contained=isContainment(actor.id),usual=regular?.drinkId===drink.id,prior=db.prepare('SELECT drink_id AS drinkId FROM bar_orders WHERE employee_id=? AND id<? ORDER BY id DESC LIMIT 1').get(actor.id,orderId),coffee=['meitei-28','meitei-29'].includes(drink.id),milk=drink.id==='meitei-30',pool=drink.id==='mineral-water'?[...lines.water,...(prior?.drinkId===drink.id?lines.repeatWater:[])]:usual?[...(contained?lines.containmentRegular:lines.regular)(drink.name)]:[...lines.purchase(drink.name)];
     if(contained)pool.push(...lines.containmentPurchase(drink.name));
     if(!usual&&drink.id!=='mineral-water'){if(coffee)pool.push(...lines.coffee);else if(milk)pool.push(...lines.milk);else if(drink.menuGroup?.id==='soft')pool.push(...lines.soft);}
     if(prior?.drinkId===drink.id)pool.push(...lines.same(drink.name));
     spoken=pickLine(pool);afuleiContainment=contained&&!!spoken&&(usual||lines.containmentPurchase(drink.name).includes(spoken));
     const recentOrders=db.prepare('SELECT COUNT(*) AS count FROM bar_orders WHERE employee_id=? AND id<=? AND created_at>=?').get(actor.id,orderId,new Date(clock()-300000).toISOString()).count;
     if(recentOrders>8){spoken=pickLine(lines.rapidOrderOverEight);afuleiContainment=false;}
    }
    if(!previous&&view.npc.id==='one'&&drink){
     const key=drink.id==='meitei-28'?'coffee':['deisui-38','deisui-39'].includes(drink.id)?'energy':Number(drink.serving?.strength)>0?'purchaseAlcohol':'purchase';
     const selected=lines[key];spoken=pickLine(typeof selected==='function'?selected(drink.name):selected);containmentLine=false;
    }
    if(!previous&&view.npc.id==='waer'&&drink){
     const contained=isContainment(actor.id),usual=regular?.drinkId===drink.id,prior=db.prepare('SELECT drink_id AS drinkId FROM bar_orders WHERE employee_id=? AND id<? ORDER BY id DESC LIMIT 1').get(actor.id,orderId),elapsed=beforeOrder?clock()-Date.parse(beforeOrder.createdAt):Infinity,rapid=beforeOrder?.remainingMl>0&&beforeOrder.sipsTaken===0&&elapsed<=300000;
     const pool=drink.id==='mineral-water'?[...lines.water,...(prior?.drinkId===drink.id?lines.repeatWater:[])]:usual?[...(contained?lines.containmentRegular:lines.regular)(drink.name)]:[...lines.purchase(drink.name)];
     if(contained&&usual)pool.push(...lines.containmentRegularNamed(drink.name,db.prepare('SELECT display_name FROM employees WHERE id=?').get(actor.id)?.display_name||'客人'));
     if(contained)pool.push(...lines.containmentPurchase);
     if(drink.id==='meitei-30')pool.push(...lines.milk);
     else if(drink.menuGroup?.id==='soft'&&/汽水|果汁|苏打水/.test(drink.name))pool.push(...lines.soft);
     if(rapid)pool.push(...lines.rapidOrder);
     if(elapsed>=0&&elapsed<=20000)pool.push(...lines.rapidOrder20);
     spoken=pickLine(pool);
     containmentLine=contained&&!!spoken&&(lines.containmentPurchase.includes(spoken)||(usual&&[...lines.containmentRegular(drink.name),...lines.containmentRegularNamed(drink.name,db.prepare('SELECT display_name FROM employees WHERE id=?').get(actor.id)?.display_name||'客人')].includes(spoken)));
    }
    if(!previous&&view.npc.id==='jiang-zhengyi'&&drink){
     const contained=isContainment(actor.id),prior=db.prepare('SELECT drink_id AS drinkId,created_at AS createdAt FROM bar_orders WHERE employee_id=? AND id<? ORDER BY id DESC LIMIT 1').get(actor.id,orderId),same=prior?.drinkId===drink.id,elapsed=prior?clock()-Date.parse(prior.createdAt):Infinity,rapid=elapsed>=0&&elapsed<=300000;
     const pool=drink.id==='mineral-water'?[...lines.water,...(same?lines.repeatWater:[])]:regular?.drinkId===drink.id?[...(contained?lines.containmentRegular:lines.regular)(drink.name)]:[...lines.purchase(drink.name)];
     if(same)pool.push(...lines.same(drink.name));
     if(rapid)pool.push(...lines.rapidOrder);
     if(elapsed>=0&&elapsed<=20000)pool.push(...lines.rapidOrder20);
     if(drink.id==='meitei-31'||drink.name.includes('能量饮料')){pool.push(...lines.soft(drink.name));if(drink.name.includes('能量饮料'))pool.push(...lines.energy);}
     if(drink.id==='meitei-30')pool.push(...lines.milk);
     if(['meitei-28','meitei-29'].includes(drink.id))pool.push(...lines.coffee);
     spoken=pickLine(pool);
     containmentLine=contained&&regular?.drinkId===drink.id&&lines.containmentRegular(drink.name).includes(spoken);
    }
    send(res,200,{...view,receipt,...(spoken?{bartenderLine:spoken,...(duyiSpoken?.containment||afuleiContainment||!duyiSpoken&&containmentLine?{bartenderLineContainment:true}:{})}:{})});broadcast();return true;
   }
   send(res,405,{error:'酒吧不支持这个操作。'});return true;
  }catch(error){send(res,400,{error:error.message});broadcast();return true;}
 })};
}
