import {installBarPouring} from './server-bar-pouring.mjs';
import {barDrinks} from './server-bar-catalog.mjs';
import {randomInt} from 'node:crypto';
import {createBarCheers} from './server-bar-cheers.mjs';
import {installBarPreferences,barToleranceOptions,barGlassware,barFeatures} from './server-bar-preferences.mjs';
import {installBarDrinking,barBusinessDay} from './server-bar-drinking.mjs';
import {installBarCoasters} from './server-bar-coasters.mjs';
import {installBarHospitality} from './server-bar-hospitality.mjs';
import {installBarExtras} from './server-bar-extras.mjs';
import {installDuyiDialogue,duyiLines} from './server-bar-duyi.mjs';

export const barDay=barBusinessDay;
const DAY=86400000;
const bartenderProfiles={
 'jiang-zhengyi':{
  id:'jiang-zhengyi',name:'蔣正一',image:'/assets/bar/bartender-jiang-zhengyi.png',
  lines:{
   water:['多喝水。很好。','嗯，很好。','只喝水也不错。','喝什么都很好。'],
   cup:['慢慢看吧。','我的建议是喝点酒之外的。'],
   regular:drink=>[`${drink}？看来我猜的不错？好了，喝吧。`,`老样子？${drink}。`],
   containmentRegular:drink=>['……',`……${drink}，喝吧。`],
   containmentGreetings:['……我会多留意你的。','……哦。是你。','……喝点什么？','……酒单在这。']
  }
 },
 'waer':{
  id:'waer',name:'德兰·瓦尔',image:'/assets/bar/bartender-waer.png',
  lines:{
   water:['每天多喝水！不错不错！','天呐，你居然在一堆美味中选择了一瓶矿泉水！究竟是内心的坚守还是见底的钱包使你做下如此选择？','只喝水吗？要不要我送你杯可乐？','每天～🎵多喝～一杯水🎵🌹健康🎤生活🎸every day💗记得～多尿尿～🎼🎹❤️‍🔥'],
   cup:['你慢慢看，我先去补点货…','还在犹豫吗？我来给你推荐几个！'],
   finished:['还要再来一杯吗？','下单三杯送一杯！———骗你的，没有这种好事。:D'],
   finishedAlcohol:['还要再来一杯吗？','酒精类喝太快，身体会痛哦。','下单三杯送一杯！———骗你的，没有这种好事。:D'],
   regular:drink=>[`还是 ${drink}？早猜到了！`,`${drink}对吧？从你走进来我就知道你要什么了。喝吧～`],
   containmentRegular:drink=>['喝开心了也不能耍酒疯哦～乖一点^ ^',`${drink}对吧？……怎么收容部那边管得越来越宽松了？我连一个收容物的专属套餐都记得了。`],
   containmentGreetings:['哎呀，这不是那个几号嘛，今天过来玩啦？','欢迎欢迎～不过别惹麻烦哦。','祝你玩得开心哦…我会一直盯着你的。','人类位面的东西好喝吗？\n想有机会再来喝的话就乖乖的哦。']
  }
 },
 'afulei':{
  id:'afulei',name:'阿芙蕾',image:'/assets/bar/bartender-afulei.png',
  lines:{
   water:['纳尼？','纳尼？！','(°ロ°)!','当然，矿泉水也是明智的选择，健康最重要。','在公司也可以喝水喝到尿变白。','那我也来一杯含水浓度高达%99的凉白开吧！'],
   cup:['今天没有想喝的吗？','做好狂饮的准备了吗——当然，不想喝也没关系。'],
   finished:['再来一杯吗？','酒量可以哦，不过还是比不上我。','现在喝上头了第二天怎么办！','还想喝吗？'],
   regular:drink=>[`猜对了，这么喜欢${drink}吗？`,`${drink}很符合你口味啊，我也来一杯吧。`],
   containmentRegular:drink=>[`还是 ${drink}？原来你是喝到喜欢的就一直喝的类型。`,`畅饮一杯${drink}缓解一天的疲劳吧。`],
   containmentGreetings:['欢迎，有没有和同事们好好相处？','原来你可以喝酒喔？','很难得嘛，对这些很感兴趣吗？','以前有试过这些吗？来一杯尝尝看合不合口味怎么样？']
  }
 },
 'bicuillute':{id:'bicuillute',name:'碧翠鲁特',image:null,lines:{}},
 'duyi':{id:'duyi',name:'独一',image:null,lines:duyiLines},
 'guanjue':{id:'guanjue',name:'观觉',image:null,lines:{}}
};
const bartenderIds=['jiang-zhengyi','waer'];
const selectableBartenderIds=[...bartenderIds,'afulei','duyi'];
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
 const hour=Number(parts.hour),blockIndex=shiftBlocks.findIndex(block=>hour>=block.from&&hour<block.to);
 const dayOrdinal=Math.floor(Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day))/DAY);
 return {blockKey:`${parts.year}-${parts.month}-${parts.day}:${blockIndex}`,blockIndex,shiftId:shiftBlocks[blockIndex].shiftId,bartenderId:roster[(dayOrdinal+blockIndex)%roster.length]};
}
const pickLine=lines=>lines?.length?lines[randomInt(lines.length)]:null;

export function bartenderForViewer(npc,contained){
 const lines=bartenderProfiles[npc.id]?.lines;
 return {...npc,containmentGreetings:contained?lines?.containmentGreetings||[]:[]};
}

export function installBar({db,send,readBody,requireEmployee,sessionEmployee,balanceFor,recordLedger,isContainment=()=>false,getMusic=()=>({enabled:true,previewFallback:true,tracks:[]}),clock=()=>Date.now(),heartbeatMs=15000}){
 db.exec(`CREATE TABLE IF NOT EXISTS bar_orders(id INTEGER PRIMARY KEY,employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,day TEXT NOT NULL,drink_id TEXT NOT NULL,price INTEGER NOT NULL,request_key TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(employee_id,request_key));
 CREATE INDEX IF NOT EXISTS bar_orders_day ON bar_orders(day,employee_id,id DESC);
 CREATE TABLE IF NOT EXISTS bar_messages(id INTEGER PRIMARY KEY,employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,alias TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS bar_messages_date ON bar_messages(created_at,id);
 CREATE TABLE IF NOT EXISTS bar_bartender_choices(employee_id INTEGER PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,block_key TEXT NOT NULL,bartender_id TEXT NOT NULL);`);
 if(!db.prepare('PRAGMA table_info(bar_messages)').all().some(column=>column.name==='identity_mode'))db.exec("ALTER TABLE bar_messages ADD COLUMN identity_mode TEXT NOT NULL DEFAULT 'anonymous' CHECK(identity_mode IN ('anonymous','real'))");
 const preferences=installBarPreferences({db,clock});
 const streams=new Map(),lastChat=new Map();
 const iso=()=>new Date(clock()).toISOString();
 const name=id=>db.prepare('SELECT anonymous_name FROM profiles WHERE employee_id=?').get(id)?.anonymous_name||'匿名员工';
 const drinking=installBarDrinking({db,clock,preferences,name}),coasters=installBarCoasters({db,clock,dayFor:barDay,name,isContainment});
 const currentOrder=drinking.currentOrder;
 const pouring=installBarPouring({db,clock,preferences,drinking});
 const hospitality=installBarHospitality({db,clock,dayFor:barDay,name,isOnline:id=>[...streams.values()].some(client=>client.id===id),balanceFor,recordLedger,drinking});
 const extras=installBarExtras({db,clock,dayFor:barDay,name,balanceFor,recordLedger,drinking,isContainment,getMusic});
 const duyi=installDuyiDialogue({db,clock,balanceFor,recordLedger});
 const cheers=createBarCheers({db,clock,dayFor:barDay,name,currentOrder,currentGlass:id=>preferences.get(id).glassId,isOnline:id=>[...streams.values()].some(client=>client.id===id)});
 function prune(){db.prepare('DELETE FROM bar_messages WHERE created_at<?').run(new Date(clock()-5*DAY).toISOString());}
 const withIdentity=item=>({...item,isContainment:!!item.employeeId&&isContainment(item.employeeId)});
 const leaderboard=()=>{const board=drinking.leaderboard();return {...board,items:board.items.map(withIdentity)};};
 function history(before=Number.MAX_SAFE_INTEGER){const rows=db.prepare('SELECT id,employee_id AS employeeId,alias,identity_mode AS identityMode,body,created_at AS createdAt FROM bar_messages WHERE id<? AND created_at>=? ORDER BY id DESC LIMIT 41').all(before,new Date(clock()-5*DAY).toISOString());return {items:rows.slice(0,40).reverse().map(withIdentity),nextBefore:rows.length>40?rows[39].id:null};}
 function shared(){
  const ids=[...new Set([...streams.values()].map(x=>x.id))],day=barDay(clock());
  const guests=ids.slice(0,100).map(id=>withIdentity({employeeId:id,alias:name(id),glassId:preferences.get(id).glassId,drink:currentOrder(id,day)})),round=hospitality.activeRound(),music=getMusic();
  return {day,serverTime:clock(),onlineCount:ids.length,guests,hostedRound:round?withIdentity(round):null,cheers:cheers.shared(),recentSips:drinking.recent(),leaderboard:leaderboard(),music,jukebox:extras.queue(music),...history()};
 }
 function bartenderFor(id){
  const duty=barScheduleAt(clock()),choice=db.prepare('SELECT block_key AS blockKey,bartender_id AS bartenderId FROM bar_bartender_choices WHERE employee_id=?').get(id);
  const bartender=bartenderProfiles[choice?.blockKey===duty.blockKey&&selectableBartenderIds.includes(choice.bartenderId)?choice.bartenderId:duty.bartenderId];
  return bartenderForViewer({id:bartender.id,name:bartender.name,image:bartender.image,shiftId:duty.shiftId},isContainment(id));
 }
 const nameFlags=invite=>({...invite,senderIsContainment:isContainment(invite.senderId),recipientIsContainment:isContainment(invite.recipientId)});
 const hospitalityState=id=>{const personal=hospitality.personal(id);return {...personal,gifts:personal.gifts.map(gift=>{const marked=nameFlags(gift),{senderId,recipientId,...safe}=marked;return {...safe,direction:recipientId===id?'incoming':'outgoing'};}),lastRound:personal.lastRound?withIdentity(personal.lastRound):null};};
 const state=(id,common=shared())=>{const storedDrinks=extras.personal(id);return {...common,npc:bartenderFor(id),bartenderOptions:selectableBartenderIds.map(key=>({id:key,name:bartenderProfiles[key].name})),futureBartenders:['bicuillute','guanjue'].map(key=>({id:key,name:bartenderProfiles[key].name,ready:false})),selfId:id,selfIsContainment:isContainment(id),myDrink:currentOrder(id,common.day),balance:balanceFor(id),hospitality:hospitalityState(id),storedDrinks,regularDrink:extras.usual(id),hasCoasterMessages:!!db.prepare('SELECT 1 FROM bar_coasters WHERE updated_at>=? LIMIT 1').get(clock()-30*DAY),cheersInvites:cheers.personal(id).map(nameFlags),barPreferences:preferences.get(id),drinking:drinking.status(id)};};
 const online=id=>[...streams.values()].some(client=>client.id===id);
 function detach(response){const client=streams.get(response);if(!client)return false;streams.delete(response);if(!online(client.id)){drinking.seen(client.id,{force:true});duyi.resetTouch(client.id);}return true;}
 function emit(response,data){if(response.destroyed||response.writableLength>262144){detach(response);response.destroy();return;}response.write('event: bar\ndata: '+JSON.stringify(data)+'\n\n');}
 let broadcastTimer=null;
 function broadcast(){if(broadcastTimer||!streams.size)return;broadcastTimer=setTimeout(()=>{broadcastTimer=null;try{if(!streams.size)return;const common=shared();for(const [response,client] of streams)emit(response,state(client.id,common));}catch(error){console.error('Bar update:',error.message);}},200);broadcastTimer.unref();}
 let lastPrune=clock();const timer=setInterval(()=>{try{for(const [response,client] of streams){const actor=sessionEmployee(client.req);if(!actor||actor.id!==client.id){detach(response);response.end();}}if(clock()-lastPrune>3600000){prune();lastPrune=clock();}for(const id of new Set([...streams.values()].map(client=>client.id)))drinking.seen(id);if(streams.size)broadcast();}catch(error){console.error('Bar heartbeat:',error.message);}},heartbeatMs);timer.unref();prune();
 return {currentOrder,history,prune,refresh:broadcast,forgetAccount(id){lastChat.delete(id);for(const [response,client] of streams)if(client.id===id){streams.delete(response);response.end();}broadcast();},close(){clearInterval(timer);if(broadcastTimer)clearTimeout(broadcastTimer);for(const id of new Set([...streams.values()].map(client=>client.id)))drinking.seen(id,{force:true});for(const response of [...streams.keys()])response.end();streams.clear();},async handle(req,res,url){
  const path=url.pathname;if(!path.startsWith('/api/player/bar'))return false;
  const cheersReply=path.match(/^\/api\/player\/bar\/cheers\/([a-f0-9-]{36})$/);
  const hospitalityReply=path.match(/^\/api\/player\/bar\/(gifts|rounds)\/([1-9]\d{0,14})$/);
  const storedReply=path.match(/^\/api\/player\/bar\/kept-drinks\/([1-9]\d{0,14})$/);
 if(!['/api/player/bar/notifications','/api/player/bar','/api/player/bar/events','/api/player/bar/orders','/api/player/bar/messages','/api/player/bar/cheers','/api/player/bar/preferences','/api/player/bar/bartender','/api/player/bar/touch','/api/player/bar/pour','/api/player/bar/sip','/api/player/bar/coaster','/api/player/bar/ranking','/api/player/bar/gifts','/api/player/bar/rounds','/api/player/bar/contacts','/api/player/bar/kept-drinks','/api/player/bar/jukebox'].includes(path)&&!cheersReply&&!hospitalityReply&&!storedReply){send(res,404,{error:'未找到酒吧接口。'});return true;}
  const actor=requireEmployee(req,res);if(!actor)return true;
  try{
   if(path==='/api/player/bar/bartender'&&req.method==='POST'){const data=await readBody(req);if(!selectableBartenderIds.includes(data?.bartenderId))throw Error('请选择有效的调酒师。');db.prepare('INSERT INTO bar_bartender_choices(employee_id,block_key,bartender_id) VALUES(?,?,?) ON CONFLICT(employee_id) DO UPDATE SET block_key=excluded.block_key,bartender_id=excluded.bartender_id').run(actor.id,barScheduleAt(clock()).blockKey,data.bartenderId);send(res,200,state(actor.id));broadcast();return true;}
   if(path==='/api/player/bar/touch'&&req.method==='POST'){if(bartenderFor(actor.id).id!=='duyi')throw Error('当前调酒师不是独一。');const data=await readBody(req),spoken=duyi.touch({employeeId:actor.id,part:data.part,requestId:data.requestId});send(res,200,{...state(actor.id),bartenderLine:spoken.text,touchCharge:spoken.charge});broadcast();return true;}
   if(path==='/api/player/bar/notifications'&&req.method==='GET'){const items=db.prepare("SELECT id,recipient_mode AS recipientMode FROM bar_stored_drinks WHERE recipient_id=? AND sender_id<>? AND status='pending' AND expires_at>? ORDER BY id DESC").all(actor.id,actor.id,clock());send(res,200,{items});return true;}
   if(path==='/api/player/bar/contacts'&&req.method==='GET'){send(res,200,{items:extras.contacts(actor,url.searchParams.get('mode')||'anonymous',url.searchParams.get('q')||'')});return true;}
   if(req.method==='POST'&&(storedReply||path==='/api/player/bar/kept-drinks'||path==='/api/player/bar/jukebox')){const data=await readBody(req),priorSong=path.endsWith('/jukebox')&&typeof data.requestId==='string'&&db.prepare('SELECT 1 FROM bar_jukebox_requests WHERE employee_id=? AND request_key=?').get(actor.id,data.requestId);if(storedReply)extras.receive(actor,Number(storedReply[1]),data);else if(path.endsWith('/jukebox'))extras.requestSong(actor,data);else extras.leave(actor,data);const spoken=path.endsWith('/jukebox')&&!priorSong&&bartenderFor(actor.id).id==='duyi'?pickLine(duyiLines.song):null;send(res,200,{...state(actor.id),...(spoken?{bartenderLine:spoken}:{})});broadcast();return true;}
   if(req.method==='POST'&&(hospitalityReply||path==='/api/player/bar/gifts'||path==='/api/player/bar/rounds')){
    const data=await readBody(req);
    if(hospitalityReply){if(hospitalityReply[1]==='gifts')hospitality.respond(actor,Number(hospitalityReply[2]),data);else hospitality.endRound(actor,Number(hospitalityReply[2]));}
    else if(path.endsWith('/gifts'))hospitality.invite(actor,data);else hospitality.startRound(actor,data);
    send(res,200,state(actor.id));broadcast();return true;
   }
   if(path==='/api/player/bar/sip'&&req.method==='POST'){const before=currentOrder(actor.id),result=drinking.sip(actor,await readBody(req)),after=currentOrder(actor.id),finished=before?.remainingMl>0&&after?.remainingMl===0&&before.id===after.id,npc=bartenderFor(actor.id),lines=bartenderProfiles[npc.id]?.lines;const strength=barDrinks.find(drink=>drink.id===before?.drinkId)?.serving?.strength||0,selfPaid=finished&&db.prepare('SELECT COALESCE(payer_id,employee_id) AS payerId FROM bar_orders WHERE id=?').get(before.id)?.payerId===actor.id;const spoken=selfPaid&&npc.id==='duyi'?duyi.finished({employeeId:actor.id,orderId:before.id,drinkId:before.drinkId,drinkName:barDrinks.find(drink=>drink.id===before.drinkId)?.name||'饮品',otherGuests:shared().guests.filter(guest=>guest.employeeId!==actor.id),topDrinkers:leaderboard().items.slice(0,3)}):selfPaid?{text:pickLine(strength>0?lines?.finishedAlcohol||lines?.finished:lines?.finished)}:null;send(res,200,{...state(actor.id),receipt:result.receipt,...(spoken?.text?{bartenderLine:spoken.text,bartenderEnlargeCup:!!spoken.enlargeCup}:{})});broadcast();return true;}
   if(path==='/api/player/bar/coaster'&&req.method==='GET'){send(res,200,coasters.read(actor.id,Number(url.searchParams.get('exclude'))||0));return true;}
   if(path==='/api/player/bar/coaster'&&req.method==='POST'){send(res,200,coasters.write(actor,await readBody(req)));return true;}
   if(path==='/api/player/bar/ranking'&&req.method==='GET'){send(res,200,{...leaderboard(),mine:drinking.status(actor.id)});return true;}
   if(path==='/api/player/bar/pour'&&req.method==='POST'){const receipt=pouring.change(actor,await readBody(req));send(res,200,{...state(actor.id),pourReceipt:receipt});broadcast();return true;}
   if(path==='/api/player/bar/preferences'&&req.method==='POST'){const data=await readBody(req),previous=preferences.get(actor.id),order=currentOrder(actor.id);if(Object.hasOwn(data,'glassId')&&data.glassId!==previous.glassId&&order?.glassMl>0)throw Error('先喝完杯中的饮品，再换杯或收起杯子。');const result=preferences.save(actor.id,data);if(Object.hasOwn(data,"glassId")&&!result.glassId&&order){db.prepare("UPDATE bar_servings SET drink_from='bottle' WHERE order_id=?").run(order.id);drinking.invalidate(actor.id);}const npc=bartenderFor(actor.id),line=Object.hasOwn(data,'glassId')&&result.glassId!==previous.glassId&&result.glassId&&!order?pickLine(bartenderProfiles[npc.id]?.lines.cup):null;send(res,200,{barPreferences:result,myDrink:currentOrder(actor.id),...(line?{bartenderLine:line}:{})});broadcast();return true;}
   if(req.method==='POST'&&(path==='/api/player/bar/cheers'||cheersReply)){
    const data=await readBody(req),result=cheersReply?cheers.respond(actor,cheersReply[1],data):cheers.request(actor,data);send(res,200,result);broadcast();return true;
   }
   if(path==='/api/player/bar/events'&&req.method==='GET'){
    if([...streams.values()].filter(x=>x.id===actor.id).length>=4){send(res,429,{error:'酒吧窗口已达上限，请关闭重复页面。'});return true;}
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});res.write(': bar connected\n\n');
    if(!online(actor.id))drinking.visit(actor.id);streams.set(res,{id:actor.id,req});res.on('close',()=>{if(detach(res))broadcast();});broadcast();return true;
   }
   if(path==='/api/player/bar'&&req.method==='GET'){if(!online(actor.id))drinking.visit(actor.id);send(res,200,{...state(actor.id),menu:barDrinks,glassware:barGlassware,features:barFeatures,toleranceOptions:barToleranceOptions.map(({id,label})=>({id,label}))});return true;}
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
    const data=await readBody(req),regular=extras.usual(actor.id),previous=typeof data.requestId==='string'?db.prepare('SELECT id FROM bar_orders WHERE employee_id=? AND request_key=?').get(actor.id,data.requestId):null,receipt=hospitality.order(actor,data);extras.invalidate(actor.id);const drink=barDrinks.find(item=>item.id===data.drinkId),view=state(actor.id),lines=bartenderProfiles[view.npc.id]?.lines;
    const containmentLine=!previous&&data.drinkId!=='mineral-water'&&regular?.drinkId===data.drinkId&&isContainment(actor.id);
    const orderId=view.myDrink?.id,duyiSpoken=!previous&&view.npc.id==='duyi'&&orderId&&drink?duyi.order({employeeId:actor.id,orderId,drink,regular,containment:isContainment(actor.id),realName:db.prepare('SELECT display_name FROM employees WHERE id=?').get(actor.id)?.display_name||'客人'}):null;
    const spoken=duyiSpoken?.text||(previous?null:data.drinkId==='mineral-water'?pickLine(lines?.water):regular?.drinkId===data.drinkId?pickLine(containmentLine?lines?.containmentRegular?.(drink.name):lines?.regular?.(drink.name)):null);
    send(res,200,{...view,receipt,...(spoken?{bartenderLine:spoken,...(duyiSpoken?.containment||!duyiSpoken&&containmentLine?{bartenderLineContainment:true}:{})}:{})});broadcast();return true;
   }
   send(res,405,{error:'酒吧不支持这个操作。'});return true;
  }catch(error){send(res,400,{error:error.message});broadcast();return true;}
 }};
}
