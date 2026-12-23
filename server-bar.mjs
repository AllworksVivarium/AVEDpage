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
   repeatWater:['嗯，很好。多喝水总是没错的。','又是一瓶？你今天的水分摄入大概已经达标了。','……我开始怀疑你是不是来这里批发货源的。','矿泉水要多少有多少，不过别喝太快了。','看着你一直喝水，我竟然觉得值班也没那么难熬了。','很好，保持这个习惯。如果所有人都能像你一样省心就好了。','……你干脆拿一箱带走吧。','看来你确实很渴。慢点喝。'],
   same:drink=>[`又是${drink}。你确实挺专一的。`,'连着两杯一样的。如果是水，我没意见；如果是酒，我建议你适可而止。','（默默拿出一样的杯子）你的点单还真是省心。','知道了，老样子。慢点喝。'],
   rapidOrder:['……等一下，你刚才那杯呢？','杯子还没捂热呢，又来一杯？','就算你点的是水，也不带这么灌的。'],
   threeFinished:['你已经连续喝了三杯了。适可而止。再这么喝下去，我要开始限制你的点单权限了。','你这是把 Sloper 当成水龙头了吗？','（把你的杯子往回拽了半寸）……歇五分钟，行吗？','如果你是因为心情不好才这么喝，你可以去找个人聊聊，而不是折腾你的胃。我记得医疗部门有提供心理咨询服务。','（叹气）我真的不想在这里写什么“顾客饮用过量导致身体不适”的事故报告。','你要是再点第四杯，我就给你端一杯温开水，什么都不加。'],
   soft:drink=>['糖分稍微有点高，不过总比酒精强多了。喝吧。',`${drink}。是个比酒精健康的选择。`],
   energy:['能量饮料？不错，补充点维生素和膳食纤维。'],
   milk:['如果我是这间酒吧的老板，也许会把酒单全换成各种口味的牛奶。','温的还是冷的？我的建议是喝温的，适口又不会流失太多蛋白质。','……（微微点头）看来你很清楚什么对身体好。','补补钙。不错。'],
   coffee:['咖啡因摄入过量可不好，请注意不要过度饮用。','苦吗？慊苦的话不必强撑，给你方糖块。','你看起来很需要这个。','……又是加班吗？拿去吧，喝完记得多喝白水。'],
   cup:['慢慢看吧。','我的建议是喝点酒之外的。','拿不定主意就问我，虽然我的建议大概率只有“健康饮品”。','现在只差一点健康的内容物了。'],
   containmentCup:['……只拿个空杯子，你想干什么？','……别在那磨蹭，点单，或者离开。'],
   finished:['喝完了？杯子放这就行。','怎么样，还合胃口吗？','还要再来点什么吗？我个人推荐矿泉水。','休息够了就早点回去吧，别熬太晚。','空了。如果你打算点下一杯，记得看看是不是该喝点水了。','挺好，没浪费。','需要帮你续杯白开水吗？免费。','喝完了可以在这里坐着歇歇，聊聊天，听听歌。没有人会催你走。'],
   containmentFinished:['喝完了就别占着位置。','……还要什么？','……干净了。'],
   song:['换这首歌？品味还行。','（抬头看了一眼点歌机）……这首啊。','可以，这首歌适合现在这个时间点。','这首歌不错，比刚才那首吵闹的强多了。','你今天心情不错？'],
   containmentSong:['……难听。','换一首。','（冷冷盯着点歌屏幕）……你的音乐品味和你一样让人难以理解。','选完就离远点。'],
   touchFirst:['别碰我。'],
   touchRepeat:['……想死吗。','……请和我保持适当的社交距离。','你的手是没地方放了吗？'],
   touchMany:['你是哪个部门的？员工编号给我。','……..？……我会联系你的部长。'],
   regular:drink=>[`${drink}？看来我猜的不错？好了，喝吧。`,`老样子？${drink}。`],
   containmentRegular:drink=>['……',`……${drink}，喝吧。`],
   containmentGreetings:['……我会多留意你的。','……哦。是你。','……喝点什么？','……酒单在这。','我记得我今天的工作排班可以转给德兰·瓦尔……算了，说吧，要什么。']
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
   same:drink=>[`又是${drink}？你这是在卡 bug 吗？`,`复制粘贴。${drink}，拿好。`],
   repeatWater:['纳尼？又一瓶？！','你是真的要在这里把尿喝成透明的吗？','纳尼？又水？','喝成水桶了还不如直接沉海。'],
   soft:['汽水？好吧，至少它有气，能挠挠嗓子。','喝这个的话，明天尿尿应该不会痛苦了，恭喜你。'],
   milk:['部长也应该多喝点牛奶，毕竟昨天健身挺消耗体力的。'],
   coffee:['喝咖啡？你是打算跟我一起通宵吗？','咖啡因摄入过量会心悸的，虽然我昨晚也喝了五杯。'],
   cup:['今天没有想喝的吗？','做好狂饮的准备了吗——当然，不想喝也没关系。'],
   finished:['再来一杯吗？','酒量可以哦，不过还是比不上我。','现在喝上头了第二天怎么办！','还想喝吗？'],
   containmentFinished:['喝完了？味道怎么样，还想再来一杯吗？','还需要的话就再点。反正我今天有的是时间。','你会喝醉吗？'],
   containmentPurchase:drink=>['每次看你点这个，我都有点好奇它对你来说是什么味道。',`${drink}。你好像挺喜欢这个的。`],
   songAnalog:['想死的话可以直接把音量开到最大。'],
   containmentSong:['喔，你还会点这个？我还以为你们只喜欢听噪音。'],
   regular:drink=>[`猜对了，这么喜欢${drink}吗？`,`${drink}很符合你口味啊，我也来一杯吧。`],
   containmentRegular:drink=>[`还是 ${drink}？原来你是喝到喜欢的就一直喝的类型。`,`畅饮一杯${drink}缓解一天的疲劳吧。`],
   containmentGreetings:['欢迎，有没有和同事们好好相处？','原来你可以喝酒喔？','很难得嘛，对这些很感兴趣吗？','以前有试过这些吗？来一杯尝尝看合不合口味怎么样？','欢迎。别拘束，Sloper 里大家都是来混时间的。','庆幸吧，今天当班的是我，不是蒋正一。你可以稍微放松点。']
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
 CREATE TABLE IF NOT EXISTS bar_bartender_choices(employee_id INTEGER PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,block_key TEXT NOT NULL,bartender_id TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS bar_stowed_drinks(order_id INTEGER PRIMARY KEY REFERENCES bar_orders(id) ON DELETE CASCADE,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,request_key TEXT NOT NULL,UNIQUE(employee_id,request_key));
 CREATE TABLE IF NOT EXISTS bar_jiang_finished(order_id INTEGER PRIMARY KEY REFERENCES bar_orders(id) ON DELETE CASCADE,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,finished_at INTEGER NOT NULL);`);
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
 const jiangTouches=new Map();
 function jiangTouch(employeeId,requestId){if(typeof requestId!=='string'||!/^[a-f0-9-]{36}$/.test(requestId))throw Error('触碰操作无效。');let entry=jiangTouches.get(employeeId);if(!entry){entry={count:0,requests:new Map()};jiangTouches.set(employeeId,entry);}if(entry.requests.has(requestId))return entry.requests.get(requestId);entry.count++;const lines=bartenderProfiles['jiang-zhengyi'].lines,line=entry.count===1?lines.touchFirst[0]:pickLine(entry.count>8?lines.touchMany:lines.touchRepeat);entry.requests.set(requestId,line);if(entry.requests.size>100)entry.requests.delete(entry.requests.keys().next().value);return line;}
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
 function detach(response){const client=streams.get(response);if(!client)return false;streams.delete(response);if(!online(client.id)){drinking.seen(client.id,{force:true});duyi.resetTouch(client.id);jiangTouches.delete(client.id);}return true;}
 function emit(response,data){if(response.destroyed||response.writableLength>262144){detach(response);response.destroy();return;}response.write('event: bar\ndata: '+JSON.stringify(data)+'\n\n');}
 let broadcastTimer=null;
 function broadcast(){if(broadcastTimer||!streams.size)return;broadcastTimer=setTimeout(()=>{broadcastTimer=null;try{if(!streams.size)return;const common=shared();for(const [response,client] of streams)emit(response,state(client.id,common));}catch(error){console.error('Bar update:',error.message);}},200);broadcastTimer.unref();}
 let lastPrune=clock();const timer=setInterval(()=>{try{for(const [response,client] of streams){const actor=sessionEmployee(client.req);if(!actor||actor.id!==client.id){detach(response);response.end();}}if(clock()-lastPrune>3600000){prune();lastPrune=clock();}for(const id of new Set([...streams.values()].map(client=>client.id)))drinking.seen(id);if(streams.size)broadcast();}catch(error){console.error('Bar heartbeat:',error.message);}},heartbeatMs);timer.unref();prune();
 return {currentOrder,history,prune,refresh:broadcast,forgetAccount(id){lastChat.delete(id);for(const [response,client] of streams)if(client.id===id){streams.delete(response);response.end();}broadcast();},close(){clearInterval(timer);if(broadcastTimer)clearTimeout(broadcastTimer);for(const id of new Set([...streams.values()].map(client=>client.id)))drinking.seen(id,{force:true});for(const response of [...streams.keys()])response.end();streams.clear();},async handle(req,res,url){
  const path=url.pathname;if(!path.startsWith('/api/player/bar'))return false;
  const cheersReply=path.match(/^\/api\/player\/bar\/cheers\/([a-f0-9-]{36})$/);
  const hospitalityReply=path.match(/^\/api\/player\/bar\/(gifts|rounds)\/([1-9]\d{0,14})$/);
  const storedReply=path.match(/^\/api\/player\/bar\/kept-drinks\/([1-9]\d{0,14})$/);
 if(!['/api/player/bar/notifications','/api/player/bar','/api/player/bar/events','/api/player/bar/orders','/api/player/bar/messages','/api/player/bar/cheers','/api/player/bar/preferences','/api/player/bar/bartender','/api/player/bar/touch','/api/player/bar/stow-drink','/api/player/bar/pour','/api/player/bar/sip','/api/player/bar/coaster','/api/player/bar/ranking','/api/player/bar/gifts','/api/player/bar/rounds','/api/player/bar/contacts','/api/player/bar/kept-drinks','/api/player/bar/jukebox'].includes(path)&&!cheersReply&&!hospitalityReply&&!storedReply){send(res,404,{error:'未找到酒吧接口。'});return true;}
  const actor=requireEmployee(req,res);if(!actor)return true;
  try{
   if(path==='/api/player/bar/bartender'&&req.method==='POST'){const data=await readBody(req);if(!selectableBartenderIds.includes(data?.bartenderId))throw Error('请选择有效的调酒师。');db.prepare('INSERT INTO bar_bartender_choices(employee_id,block_key,bartender_id) VALUES(?,?,?) ON CONFLICT(employee_id) DO UPDATE SET block_key=excluded.block_key,bartender_id=excluded.bartender_id').run(actor.id,barScheduleAt(clock()).blockKey,data.bartenderId);send(res,200,state(actor.id));broadcast();return true;}
   if(path==='/api/player/bar/touch'&&req.method==='POST'){const npc=bartenderFor(actor.id);if(!['duyi','jiang-zhengyi'].includes(npc.id))throw Error('当前调酒师不支持触碰台词。');const data=await readBody(req),spoken=npc.id==='duyi'?duyi.touch({employeeId:actor.id,part:data.part,requestId:data.requestId}):{text:jiangTouch(actor.id,data.requestId),charge:0};send(res,200,{...state(actor.id),bartenderLine:spoken.text,touchCharge:spoken.charge});broadcast();return true;}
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
   if(req.method==='POST'&&(storedReply||path==='/api/player/bar/kept-drinks'||path==='/api/player/bar/jukebox')){const data=await readBody(req),songRequest=path.endsWith('/jukebox'),priorSong=songRequest&&typeof data.requestId==='string'&&db.prepare('SELECT 1 FROM bar_jukebox_requests WHERE employee_id=? AND request_key=?').get(actor.id,data.requestId);if(storedReply)extras.receive(actor,Number(storedReply[1]),data);else if(songRequest)extras.requestSong(actor,data);else extras.leave(actor,data);const npc=songRequest&&!priorSong?bartenderFor(actor.id):null,lines=bartenderProfiles[npc?.id]?.lines;let spoken=null,containmentLine=false;if(npc?.id==='duyi')spoken=pickLine(duyiLines.song);else if(npc?.id==='jiang-zhengyi'){containmentLine=isContainment(actor.id);spoken=pickLine(containmentLine?lines.containmentSong:lines.song);}else if(npc?.id==='afulei'){const music=getMusic(),analog=data.albumId?music.albums?.find(album=>album.id===data.albumId)?.title==='Analog Ambience':music.tracks?.find(track=>track.id===data.trackId)?.album==='Analog Ambience',pool=[...(analog?lines.songAnalog:[]),...(isContainment(actor.id)?lines.containmentSong:[])];spoken=pickLine(pool);containmentLine=!!spoken&&lines.containmentSong.includes(spoken);}send(res,200,{...state(actor.id),...(spoken?{bartenderLine:spoken,...(containmentLine?{bartenderLineContainment:true}:{})}:{})});broadcast();return true;}
   if(req.method==='POST'&&(hospitalityReply||path==='/api/player/bar/gifts'||path==='/api/player/bar/rounds')){
    const data=await readBody(req);
    if(hospitalityReply){if(hospitalityReply[1]==='gifts')hospitality.respond(actor,Number(hospitalityReply[2]),data);else hospitality.endRound(actor,Number(hospitalityReply[2]));}
    else if(path.endsWith('/gifts'))hospitality.invite(actor,data);else hospitality.startRound(actor,data);
    send(res,200,state(actor.id));broadcast();return true;
   }
   if(path==='/api/player/bar/sip'&&req.method==='POST'){
    const before=currentOrder(actor.id),result=drinking.sip(actor,await readBody(req)),after=currentOrder(actor.id),finished=before?.remainingMl>0&&after?.remainingMl===0&&before.id===after.id,npc=bartenderFor(actor.id),lines=bartenderProfiles[npc.id]?.lines;
    const strength=barDrinks.find(drink=>drink.id===before?.drinkId)?.serving?.strength||0,selfPaid=finished&&db.prepare('SELECT COALESCE(payer_id,employee_id) AS payerId FROM bar_orders WHERE id=?').get(before.id)?.payerId===actor.id;
    let spoken=selfPaid&&npc.id==='duyi'?duyi.finished({employeeId:actor.id,orderId:before.id,drinkId:before.drinkId,drinkName:barDrinks.find(drink=>drink.id===before.drinkId)?.name||'饮品',otherGuests:shared().guests.filter(guest=>guest.employeeId!==actor.id),topDrinkers:leaderboard().items.slice(0,3)}):selfPaid?{text:pickLine(strength>0?lines?.finishedAlcohol||lines?.finished:lines?.finished)}:null,containmentLine=false;
    if(finished&&npc.id==='afulei'&&isContainment(actor.id)){const line=pickLine([...lines.finished,...lines.containmentFinished]);spoken={text:line};containmentLine=lines.containmentFinished.includes(line);}
    if(finished&&npc.id==='jiang-zhengyi'){
     const inserted=db.prepare('INSERT OR IGNORE INTO bar_jiang_finished(order_id,employee_id,finished_at) VALUES(?,?,?)').run(before.id,actor.id,clock());
     const count=inserted.changes?db.prepare('SELECT COUNT(*) AS count FROM bar_jiang_finished WHERE employee_id=? AND finished_at>=?').get(actor.id,clock()-300000).count:0;
     containmentLine=isContainment(actor.id);
     spoken={text:pickLine(count===3?lines.threeFinished:containmentLine?lines.containmentFinished:lines.finished)};
    }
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
    let containmentLine=!previous&&data.drinkId!=='mineral-water'&&regular?.drinkId===data.drinkId&&isContainment(actor.id);
    const orderId=view.myDrink?.id,duyiSpoken=!previous&&view.npc.id==='duyi'&&orderId&&drink?duyi.order({employeeId:actor.id,orderId,drink,regular,containment:isContainment(actor.id),realName:db.prepare('SELECT display_name FROM employees WHERE id=?').get(actor.id)?.display_name||'客人'}):null;
    let spoken=duyiSpoken?.text||(previous?null:data.drinkId==='mineral-water'?pickLine(lines?.water):regular?.drinkId===data.drinkId?pickLine(containmentLine?lines?.containmentRegular?.(drink.name):lines?.regular?.(drink.name)):null),afuleiContainment=false;
    if(!previous&&view.npc.id==='afulei'&&drink){
     const contained=isContainment(actor.id),usual=regular?.drinkId===drink.id,prior=db.prepare('SELECT drink_id AS drinkId FROM bar_orders WHERE employee_id=? AND id<? ORDER BY id DESC LIMIT 1').get(actor.id,orderId),coffee=['meitei-28','meitei-29'].includes(drink.id),milk=drink.id==='meitei-30',pool=drink.id==='mineral-water'?[...lines.water,...(prior?.drinkId===drink.id?lines.repeatWater:[])]:usual?[...(contained?lines.containmentRegular:lines.regular)(drink.name)]:[];
     if(contained)pool.push(...lines.containmentPurchase(drink.name));
     if(!usual&&drink.id!=='mineral-water'){if(coffee)pool.push(...lines.coffee);else if(milk)pool.push(...lines.milk);else if(drink.menuGroup?.id==='soft')pool.push(...lines.soft);}
     if(prior?.drinkId===drink.id)pool.push(...lines.same(drink.name));
     spoken=pickLine(pool);afuleiContainment=contained&&!!spoken&&(usual||lines.containmentPurchase(drink.name).includes(spoken));
    }
    if(!previous&&view.npc.id==='jiang-zhengyi'&&drink){
     const contained=isContainment(actor.id),prior=db.prepare('SELECT drink_id AS drinkId,created_at AS createdAt FROM bar_orders WHERE employee_id=? AND id<? ORDER BY id DESC LIMIT 1').get(actor.id,orderId),same=prior?.drinkId===drink.id,rapid=prior&&clock()-Date.parse(prior.createdAt)<=300000;
     const pool=drink.id==='mineral-water'?[...lines.water,...(same?lines.repeatWater:[])]:regular?.drinkId===drink.id?[...(contained?lines.containmentRegular:lines.regular)(drink.name)]:[];
     if(same)pool.push(...lines.same(drink.name));
     if(rapid)pool.push(...lines.rapidOrder);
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
 }};
}
