import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {EventEmitter} from 'node:events';
import {installBar,barDay,barScheduleAt,bartenderForViewer} from '../server-bar.mjs';
import {barDrinks} from '../server-bar-catalog.mjs';
import {duyiWaterLines,duyiLines,duyiBottleSipLine} from '../server-bar-duyi.mjs';

class Response extends EventEmitter{
 constructor(){super();this.output='';this.writableLength=0;this.destroyed=false;}
 writeHead(status,headers){this.status=status;this.headers=headers;}
 write(text){this.output+=text;}
 end(){if(!this.destroyed){this.destroyed=true;this.emit('close');}}
 destroy(){this.end();}
 state(){const events=this.output.split('event: bar\ndata: ').slice(1);return JSON.parse(events.at(-1).split('\n')[0]);}
}
function setup(t){
 const db=new DatabaseSync(':memory:');db.exec(`PRAGMA foreign_keys=ON;CREATE TABLE employees(id INTEGER PRIMARY KEY,balance INTEGER,username TEXT,display_name TEXT);CREATE TABLE profiles(employee_id INTEGER,anonymous_name TEXT);CREATE TABLE balance_ledger(employee_id INTEGER,delta INTEGER,reason TEXT);INSERT INTO employees VALUES(1,10000,'test-one','甲实名'),(2,10000,'test-two','乙实名'),(3,1,'test-three','丙实名');INSERT INTO profiles VALUES(1,'甲'),(2,'乙'),(3,'丙');`);
 let now=Date.parse('2026-11-11T15:59:50Z');const balanceFor=id=>db.prepare('SELECT balance+COALESCE((SELECT SUM(delta) FROM balance_ledger WHERE employee_id=?),0) AS balance FROM employees WHERE id=?').get(id,id).balance;
 const options={db,isContainment:id=>id===2,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async req=>req.body,requireEmployee:(req,res)=>{if(!req.actor){Object.assign(res,{status:401});return null;}return {id:req.actor};},sessionEmployee:req=>req.actor?{id:req.actor}:null,balanceFor,recordLedger:(id,delta,reason)=>db.prepare('INSERT INTO balance_ledger VALUES(?,?,?)').run(id,delta,reason),clock:()=>now};
 let service=installBar(options);
 const request=async(actor,path='/api/player/bar',method='GET',body)=>{const res=new Response();await service.handle({actor,method,body},res,new URL('http://localhost'+path));await new Promise(resolve=>setTimeout(resolve,225));return res;};
 t.after(()=>{service.close();db.close();});return {db,request,balanceFor,setTime:value=>now=value,restart(){service.close();service=installBar(options);},get service(){return service;}};
}
test('bar purchases use server prices, survive reentry, and never debit a retried request twice',async t=>{
 const f=setup(t),drink=barDrinks.find(d=>d.id==='lemon-fizz'),key='first-order-request-001';
 assert.equal((await f.request(null)).status,401);
 const order=await f.request(1,'/api/player/bar/orders','POST',{drinkId:drink.id,requestId:key,price:0,balance:999999});assert.equal(order.status,200);assert.equal(f.balanceFor(1),10000-drink.price);
 for(let i=0;i<2;i++)assert.equal((await f.request(1,'/api/player/bar/orders','POST',{drinkId:drink.id,requestId:key})).data.receipt.id,order.data.receipt.id);
 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM balance_ledger').get().n,1);
 assert.equal((await f.request(1,'/api/player/bar/orders','POST',{drinkId:'grape-fizz',requestId:key})).status,400);
 assert.equal((await f.request(3,'/api/player/bar/orders','POST',{drinkId:drink.id,requestId:'insufficient-order-01'})).status,400);
 f.restart();assert.equal((await f.request(1)).data.myDrink.drinkId,drink.id);assert.equal((await f.request(2)).data.myDrink,null);
 assert.equal((await f.request(1,'/api/player/bar/orders','POST',{drinkId:'__proto__',requestId:'invalid-drink-0001'})).status,400);
 f.db.exec("CREATE TRIGGER bar_fail BEFORE INSERT ON bar_orders BEGIN SELECT RAISE(ABORT,'fixture failure');END");
 assert.equal((await f.request(1,'/api/player/bar/orders','POST',{drinkId:drink.id,requestId:'rollback-order-0001'})).status,400);assert.equal(f.balanceFor(1),10000-drink.price);
 f.setTime(Date.parse('2026-11-11T16:00:01Z'));assert.equal(barDay(Date.parse('2026-11-11T16:00:01Z')),'2026-11-11');assert.equal((await f.request(1)).data.myDrink.drinkId,drink.id);
 f.setTime(Date.parse('2026-11-11T20:00:01Z'));assert.equal(barDay(Date.parse('2026-11-11T20:00:01Z')),'2026-11-12');assert.equal((await f.request(1)).data.myDrink,null);
 assert.equal((await f.request(1,'/api/player/bar/orders','POST',{drinkId:drink.id,requestId:key})).data.myDrink,null);assert.equal(f.balanceFor(1),10000-drink.price);
});
test('a confirmed cocktail order puts away the selected spare glass',async t=>{
 const f=setup(t),key='cocktail-stow-glass-001';
 assert.equal((await f.request(1,'/api/player/bar/preferences','POST',{glassId:'beer-mug'})).data.barPreferences.glassId,'beer-mug');
 const order=await f.request(1,'/api/player/bar/orders','POST',{drinkId:'helm3t-blue-lagoon',requestId:key});
 assert.equal(order.status,200);
 assert.equal(order.data.barPreferences.glassId,null);
 assert.equal((await f.request(1)).data.barPreferences.glassId,null);
 assert.equal((await f.request(1,'/api/player/bar/preferences','POST',{glassId:'highball'})).data.barPreferences.glassId,'highball');
 assert.equal((await f.request(1,'/api/player/bar/orders','POST',{drinkId:'helm3t-blue-lagoon',requestId:key})).data.barPreferences.glassId,'highball','an idempotent retry must not clear a newly selected glass');
});
test('Afulei uses rapid-order lines from the ninth purchase in five minutes',async t=>{
 const f=setup(t);
 await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'afulei'});
 const rapidLines=['点酒直接打死。','点酒的拉不出屎。','点酒的尿不出尿。','点酒的一出Sloper原地爆炸。','点酒的肚肚爆炸。','点酒的喝酒喝到死。','我退出Sloper了，再见。'];
 let ninth;
 for(let i=1;i<=10;i++){
  const result=await f.request(1,'/api/player/bar/orders','POST',{drinkId:'mineral-water',requestId:`afulei-rapid-order-${String(i).padStart(4,'0')}`});
  assert.equal(result.status,200);
  if(i>=9)assert.ok(rapidLines.includes(result.data.bartenderLine));
  if(i===9)ninth=result;
 }
 const retry=await f.request(1,'/api/player/bar/orders','POST',{drinkId:'mineral-water',requestId:'afulei-rapid-order-0009'});
 assert.equal(retry.data.receipt.id,ninth.data.receipt.id);
 assert.equal(retry.data.bartenderLine,undefined);
});
test('bar presence counts distinct connected accounts and broadcasts each real guest order',async t=>{
 const f=setup(t);
 const first=await f.request(1,'/api/player/bar/events'),duplicate=await f.request(1,'/api/player/bar/events'),other=await f.request(2,'/api/player/bar/events');
 assert.equal(first.state().npc.id,barScheduleAt(Date.parse('2026-11-11T15:59:50Z')).bartenderId);assert.equal(first.state().npc.shiftId,'night');
 assert.deepEqual(first.state().npc.containmentGreetings,[]);assert.equal(other.state().npc.containmentGreetings.length,4);assert.ok(!other.state().npc.containmentGreetings.some(line=>/工牌|员工|下班/.test(line)));
 assert.equal(first.state().onlineCount,2);assert.equal(duplicate.state().onlineCount,2);assert.equal(first.state().guests.find(x=>x.employeeId===2).isContainment,true);assert.equal(first.state().guests.find(x=>x.employeeId===1).isContainment,false);
 await f.request(2,'/api/player/bar/orders','POST',{drinkId:barDrinks[1].id,requestId:'other-order-00001'});
 assert.equal(first.state().guests.find(x=>x.employeeId===2).drink.drinkId,barDrinks[1].id);assert.equal(first.state().myDrink,null);assert.equal(other.state().myDrink.drinkId,barDrinks[1].id);
 first.end();assert.equal(other.state().onlineCount,2);duplicate.end();await new Promise(resolve=>setTimeout(resolve,225));assert.equal(other.state().onlineCount,1);
});
test('bar messages are shared, bounded to five days, paginated, and rate limited per account',async t=>{
 const f=setup(t),one=await f.request(1,'/api/player/bar/events'),two=await f.request(2,'/api/player/bar/events');
 const message=await f.request(1,'/api/player/bar/messages','POST',{body:'<script>只作为文字</script>'});assert.equal(message.status,201);assert.equal(two.state().items.at(-1).body,'<script>只作为文字</script>');
 assert.equal((await f.request(1,'/api/player/bar/messages','POST',{body:'太快'})).status,429);
 assert.equal((await f.request(2,'/api/player/bar/messages','POST',{body:' '})).status,400);
 const add=f.db.prepare('INSERT INTO bar_messages(employee_id,alias,body,created_at) VALUES(1,?,?,?)');
 add.run('甲','expired','2026-11-01T00:00:00.000Z');for(let i=0;i<85;i++)add.run('甲','消息'+i,'2026-11-11T14:00:00.000Z');
 let page=(await f.request(1,'/api/player/bar/messages')).data;assert.equal(page.items.length,40);assert.ok(page.nextBefore);const ids=new Set(page.items.map(x=>x.id));
 const older=(await f.request(1,'/api/player/bar/messages?before='+page.nextBefore)).data;assert.equal(older.items.length,40);assert.ok(older.items.every(x=>!ids.has(x.id)));assert.ok(!older.items.some(x=>x.body==='expired'));
 f.service.prune();assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM bar_messages WHERE body='expired'").get().n,0);assert.equal(one.state().onlineCount,2);
});

test('bar chat chooses server-owned real or anonymous names per message and preserves history',async t=>{
 const f=setup(t),peer=await f.request(2,'/api/player/bar/events');
 assert.equal((await f.request(1,'/api/player/bar/messages','POST',{body:'匿名消息',alias:'冒充别人',displayName:'伪造实名'})).status,201);
 let items=peer.state().items;assert.equal(items.at(-1).alias,'甲');assert.equal(items.at(-1).identityMode,'anonymous');
 f.setTime(Date.parse('2026-11-11T15:59:52Z'));
 assert.equal((await f.request(1,'/api/player/bar/messages','POST',{body:'实名消息',identityMode:'real',alias:'伪造姓名'})).status,201);
 items=peer.state().items;assert.equal(items.at(-1).alias,'甲实名');assert.equal(items.at(-1).identityMode,'real');assert.equal(items[0].alias,'甲');
 f.setTime(Date.parse('2026-11-11T15:59:54Z'));
 assert.equal((await f.request(1,'/api/player/bar/messages','POST',{body:'切回匿名',identityMode:'anonymous'})).status,201);
 assert.equal(peer.state().items.at(-1).alias,'甲');
 for(const identityMode of ['invalid','admin','',null])assert.equal((await f.request(1,'/api/player/bar/messages','POST',{body:'无效身份',identityMode})).status,400);
 f.db.exec("UPDATE employees SET display_name='改名后' WHERE id=1;UPDATE profiles SET anonymous_name='新代号' WHERE employee_id=1");f.restart();
 items=(await f.request(2,'/api/player/bar/messages')).data.items;assert.deepEqual(items.map(x=>x.alias),['甲','甲实名','甲']);assert.deepEqual(items.map(x=>x.identityMode),['anonymous','real','anonymous']);
});

 test('bar name markers are supplied by server identity even for anonymous history',async t=>{
 const f=setup(t);
 await f.request(2,'/api/player/bar/messages','POST',{body:'匿名收容物',identityMode:'anonymous',isContainment:false});
 await f.request(1,'/api/player/bar/messages','POST',{body:'员工伪造红名',identityMode:'real',isContainment:true});
 const history=(await f.request(1,'/api/player/bar/messages')).data.items;
 assert.equal(history.find(x=>x.body==='匿名收容物').isContainment,true);assert.equal(history.find(x=>x.body==='员工伪造红名').isContainment,false);
 f.restart();assert.equal((await f.request(1)).data.items.find(x=>x.body==='匿名收容物').isContainment,true);
 });

test('bartender containment greetings are private and available across shifts',()=>{
 const night={id:'jiang-zhengyi',name:'蔣正一',shiftId:'night'},late={id:'jiang-zhengyi',name:'蔣正一',shiftId:'late'};
 assert.deepEqual(bartenderForViewer(night,false).containmentGreetings,[]);
 const greetings=bartenderForViewer(night,true).containmentGreetings;
 assert.equal(greetings.length,5);
 assert.deepEqual(bartenderForViewer(late,true).containmentGreetings,greetings);
 assert.ok(greetings.includes('……哦。是你。'));
 assert.ok(!greetings.some(line=>/工牌|员工|下班/.test(line)));
});

test('only containment-specific purchase lines are marked red',async t=>{
 const f=setup(t),seed=f.db.prepare('INSERT INTO bar_orders(employee_id,day,drink_id,price,request_key,created_at) VALUES(?,?,?,?,?,?)');
 for(const id of [1,2])for(let i=0;i<3;i++){
  const at=Date.parse('2026-11-11T12:00:00Z')-i*86400000,day=barDay(at),key=`usual-${id}-${i}`;
  const orderId=Number(seed.run(id,day,'lemon-fizz',50,key,new Date(at).toISOString()).lastInsertRowid);
  f.db.prepare('INSERT INTO bar_servings(order_id,volume_ml,remaining_ml,sip_count,sips_taken,strength) VALUES(?,330,0,4,4,30)').run(orderId);
  f.db.prepare('INSERT INTO bar_sips(employee_id,order_id,request_key,amount_ml,weighted_units,day,alias,created_at) VALUES(?,?,?,330,9900,?,?,?)').run(id,orderId,key,day,'客人',at);
 }
 const ordinary=(await f.request(1,'/api/player/bar/orders','POST',{drinkId:'lemon-fizz',requestId:'ordinary-usual-order'})).data;
 const contained=(await f.request(2,'/api/player/bar/orders','POST',{drinkId:'lemon-fizz',requestId:'contained-usual-order'})).data;
 assert.ok(ordinary.bartenderLine);assert.equal(ordinary.bartenderLineContainment,undefined);
 assert.ok(contained.bartenderLine);assert.equal(contained.bartenderLineContainment,true);
});

test('Wal has her own portrait and containment lines stay private',async t=>{
 const f=setup(t),day=barDay(Date.parse('2026-11-11T15:59:50Z'));
 assert.equal((await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'waer'})).status,200);
 assert.equal((await f.request(2,'/api/player/bar/bartender','POST',{bartenderId:'waer'})).status,200);
 const ordinary=(await f.request(1)).data,contained=(await f.request(2)).data;
 assert.deepEqual({id:ordinary.npc.id,name:ordinary.npc.name,image:ordinary.npc.image,shiftId:ordinary.npc.shiftId},{id:'waer',name:'德兰·瓦尔',image:'/assets/bar/bartender-waer.dee22925baf3.webp',shiftId:'night'});
 assert.deepEqual(ordinary.npc.containmentGreetings,[]);
 assert.equal(contained.npc.containmentGreetings.length,4);
 assert.ok(contained.npc.containmentGreetings.includes('欢迎欢迎～不过别惹麻烦哦。'));
 assert.deepEqual(bartenderForViewer({...contained.npc,shiftId:'late'},true).containmentGreetings,contained.npc.containmentGreetings);
 f.db.prepare('INSERT INTO bar_coasters(employee_id,day,alias,identity_mode,body,updated_at) VALUES(?,?,?,?,?,?)').run(1,day,'甲','anonymous','一条杯垫留言',Date.parse('2026-11-11T15:59:50Z'));
 const water=(await f.request(1,'/api/player/bar/orders','POST',{drinkId:'mineral-water',requestId:'waer-water-00001'})).data;
 assert.ok(['每天多喝水！不错不错！','天呐，你居然在一堆美味中选择了一瓶矿泉水！究竟是内心的坚守还是见底的钱包使你做下如此选择？','只喝水吗？要不要我送你杯可乐？','每天～🎵多喝～一杯水🎵🌹健康🎤生活🎸every day💗记得～多尿尿～🎼🎹❤️‍🔥'].includes(water.bartenderLine));
});

test('twelve two-hour shifts give each of six bartenders four hours daily',()=>{
 const at=hour=>barScheduleAt(Date.parse(`2026-11-11T${String(hour).padStart(2,'0')}:00:00+08:00`));
 const blocks=Array.from({length:12},(_,i)=>at(i*2));
 assert.deepEqual(blocks.map(x=>x.blockIndex),Array.from({length:12},(_,i)=>i));
 assert.deepEqual(Object.values(Object.groupBy(blocks,x=>x.bartenderId)).map(items=>items.length),[2,2,2,2,2,2]);
 for(let hour=0;hour<24;hour+=2)assert.equal(at(hour).blockKey,at(hour+1).blockKey);
 assert.equal(at(5).shiftId,'morning');assert.equal(at(11).shiftId,'noon');assert.equal(at(22).shiftId,'night');
 for(let i=1;i<blocks.length;i++)assert.notEqual(blocks[i].bartenderId,blocks[i-1].bartenderId);
 assert.notEqual(barScheduleAt(Date.parse('2026-11-12T00:00:00+08:00')).bartenderId,blocks[0].bartenderId);
 assert.deepEqual(new Set(blocks.map(x=>x.bartenderId)),new Set(['jiang-zhengyi','waer','duyi','afulei','bicuillute','guanjue']));
});

test('entry resets old choices to the current duty while the chosen bartender stays for this visit',async t=>{
 const f=setup(t),time=Date.parse('2026-11-11T15:59:50Z'),scheduled=barScheduleAt(time).bartenderId,other=scheduled==='waer'?'jiang-zhengyi':'waer';
 assert.equal((await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'invalid'})).status,400);
 const changed=await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:other});assert.equal(changed.status,200);assert.equal(changed.data.npc.id,other);
 assert.equal((await f.request(2)).data.npc.id,scheduled);
 f.restart();assert.equal((await f.request(1)).data.npc.id,other);
 f.setTime(Date.parse('2026-11-12T00:00:00+08:00'));
 assert.equal((await f.request(1)).data.npc.id,other,'crossing a shift boundary does not override a choice mid-visit');
 const entered=await f.request(1,'/api/player/bar/enter','POST',{}),duty=barScheduleAt(Date.parse('2026-11-12T00:00:00+08:00')).bartenderId;
 assert.equal(entered.status,200);assert.equal(entered.data.npc.id,entered.data.oneReplacement&&duty==='afulei'?'one':duty);assert.equal(entered.data.menu.length,barDrinks.length);
 f.setTime(Date.parse('2026-11-12T02:00:00+08:00'));assert.equal((await f.request(1)).data.npc.id,entered.data.npc.id,'entry freezes the default for that visit');
 assert.equal((await f.request(1,'/api/player/bar/enter','POST',{})).data.npc.id,barScheduleAt(Date.parse('2026-11-12T02:00:00+08:00')).bartenderId);
});

test('manual switching puts Duyi before Afulei and leaves unfinished profiles out of the manual cycle',async t=>{
 const f=setup(t),scheduled=barScheduleAt(Date.parse('2026-11-11T15:59:50Z')).bartenderId;
 const preview=await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'afulei'});
 assert.equal(preview.status,200);
 assert.equal(preview.data.npc.name,'阿芙蕾');
 assert.equal(preview.data.npc.image,'/assets/bar/bartender-afulei.2d3fc1e0abaa.webp');
 assert.deepEqual(preview.data.bartenderOptions.map(item=>item.id),['jiang-zhengyi','waer','duyi','afulei','bicuillute','none']);
 assert.deepEqual(preview.data.futureBartenders.map(item=>item.name),['观觉']);
 assert.equal((await f.request(2)).data.npc.id,scheduled);
 const duyi=await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'duyi'});
 assert.equal(duyi.data.npc.image,'/assets/bar/bartender-duyi.099cb29c3627.webp');
 const bicuillute=await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'bicuillute'});
 assert.equal(bicuillute.status,200);assert.match(bicuillute.data.npc.image,/bartender-bicuillute\.[a-f0-9]+\.webp$/);
 assert.equal(bicuillute.data.futureBartenders.some(npc=>npc.id==='bicuillute'),false);
});

test('Afulei has private containment greetings and her own water and finished-drink lines',async t=>{
 const f=setup(t);
 await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'afulei'});
 await f.request(2,'/api/player/bar/bartender','POST',{bartenderId:'afulei'});
 assert.deepEqual((await f.request(1)).data.npc.containmentGreetings,[]);
 const night=(await f.request(2)).data.npc.containmentGreetings;
 assert.equal(night.length,6);
 assert.ok(night.includes('原来你可以喝酒喔？'));
 const cup=(await f.request(1,'/api/player/bar/preferences','POST',{glassId:'highball'})).data;
 assert.ok(['今天没有想喝的吗？','做好狂饮的准备了吗——当然，不想喝也没关系。'].includes(cup.bartenderLine));
 assert.equal((await f.request(1,'/api/player/bar/preferences','POST',{glassId:'highball'})).data.bartenderLine,undefined);
 const water=(await f.request(1,'/api/player/bar/orders','POST',{drinkId:'mineral-water',requestId:'afulei-water-0001'})).data;
 assert.ok(['纳尼？','纳尼？！','(°ロ°)!','当然，矿泉水也是明智的选择，健康最重要。','在公司也可以喝水喝到尿变白。','那我也来一杯含水浓度高达%99的凉白开吧！'].includes(water.bartenderLine));
 const retry=(await f.request(1,'/api/player/bar/orders','POST',{drinkId:'mineral-water',requestId:'afulei-water-0001'})).data;
 assert.equal(retry.bartenderLine,undefined);
 const waterId=water.myDrink.id;
 for(let i=0;i<4;i++)await f.request(1,'/api/player/bar/sip','POST',{orderId:waterId,requestId:'afulei-water-sip-000'+i});
 const alcohol=(await f.request(1,'/api/player/bar/orders','POST',{drinkId:'lemon-fizz',requestId:'afulei-alcohol-0001'})).data;
 assert.equal(alcohol.bartenderLine,undefined);
 let finished;
 for(let i=0;i<4;i++)finished=(await f.request(1,'/api/player/bar/sip','POST',{orderId:alcohol.myDrink.id,requestId:'afulei-alcohol-sip-000'+i})).data;
 assert.equal(finished.myDrink.remainingMl,0);
 assert.ok(['再来一杯吗？','酒量可以哦，不过还是比不上我。','现在喝上头了第二天怎么办！','还想喝吗？','不给我好评的全都杀了。'].includes(finished.bartenderLine));
});

test('Waer speaks once when a self-paid current drink is fully consumed and unfinished profiles remain marked not ready',async t=>{
 const f=setup(t),selected=await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'waer'});
 assert.equal(selected.data.npc.name,'德兰·瓦尔');
 assert.deepEqual(selected.data.futureBartenders.map(item=>[item.name,item.ready]),[['观觉',false]]);
 assert.equal((await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'duyi'})).status,200);
 assert.equal((await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'waer'})).status,200);
 const ordered=await f.request(1,'/api/player/bar/orders','POST',{drinkId:'mineral-water',requestId:'waer-finish-order-0001'}),id=ordered.data.myDrink.id;
 let last;
 for(let i=0;i<4;i++)last=await f.request(1,'/api/player/bar/sip','POST',{orderId:id,requestId:'waer-finish-sip-000'+i});
 assert.equal(last.data.myDrink.remainingMl,0);
 assert.ok(['还要再来一杯吗？','下单三杯送一杯！———骗你的，没有这种好事。:D'].includes(last.data.bartenderLine));
 const retry=await f.request(1,'/api/player/bar/sip','POST',{orderId:id,requestId:'waer-finish-sip-0003'});
 assert.equal(retry.data.bartenderLine,undefined);
});

test('Duyi touch charges rise by successful click count and duplicate requests never debit twice',async t=>{
 const f=setup(t);f.db.prepare('UPDATE employees SET balance=0 WHERE id=1').run();
 assert.equal((await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'duyi'})).status,200);
 const touch=(i,part='head')=>f.request(1,'/api/player/bar/touch','POST',{part,requestId:`00000000-0000-0000-0000-${String(i).padStart(12,'0')}`});
 for(let i=1;i<=12;i++){const response=await touch(i,i===10?'arms':i===11?'body':'head');assert.equal(response.status,200);assert.equal(response.data.touchCharge,0);if(i===5)assert.equal(response.data.bartenderLine,'我要上报工伤。');if(i===9)assert.equal(response.data.bartenderLine,'我要上报工伤。');if(i>=11)assert.equal(response.data.bartenderLine,duyiLines.armsSix[0]);}
 for(let i=13;i<=53;i++){const response=await touch(i);assert.equal(response.status,200);assert.equal(response.data.touchCharge,i<=27?100:i<=52?1000:10000);if(i===13)assert.equal(response.data.bartenderLine,'我说过要收费的。');else assert.ok(response.data.bartenderLine);assert.equal(response.data.balance,f.balanceFor(1));}
 const balance=f.balanceFor(1),retry=await touch(53);
 assert.equal(retry.data.touchCharge,10000);assert.equal(f.balanceFor(1),balance);assert.equal(balance,-36500);
 assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM balance_ledger WHERE reason='Sloper 调酒师触碰费用'").get().n,41);
});
test('Duyi continuous water orders reach the later water-only pool even while the previous bottle is untouched',async t=>{
 const f=setup(t);
 await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'duyi'});
 let last;
 for(let i=1;i<=11;i++){
  last=await f.request(1,'/api/player/bar/orders','POST',{drinkId:'mineral-water',requestId:`duyi-water-count-${String(i).padStart(4,'0')}`});
  assert.equal(last.status,200);
 }
 assert.ok([...duyiWaterLines.afterTenth(11),...duyiWaterLines.count(11)].includes(last.data.bartenderLine));
});

test('Duyi bottle lines require a direct sip from bottled beer or bottled liquor',async t=>{
 const bottled=barDrinks.find(drink=>drink.menuGroup?.id==='bottled');
 const spirits=barDrinks.find(drink=>drink.menuGroup?.id==='spirits');
 const always=()=>0,never=()=>1;
 assert.equal(duyiBottleSipLine(bottled,'bottle',always),duyiLines.bottledBeer[0]);
 assert.equal(duyiBottleSipLine(spirits,'bottle',always),duyiLines.bottledBeer[0]);
 assert.equal(duyiBottleSipLine(bottled,'glass',always),null);
 assert.equal(duyiBottleSipLine(spirits,'glass',always),null);
 assert.equal(duyiBottleSipLine(barDrinks.find(drink=>drink.id==='mineral-water'),'bottle',always),null);
 assert.equal(duyiBottleSipLine(bottled,'bottle',never),null);

 const f=setup(t);
 await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'duyi'});
 const order=(await f.request(1,'/api/player/bar/orders','POST',{drinkId:bottled.id,requestId:'duyi-bottle-order-0001'})).data;
 assert.ok(!duyiLines.bottledBeer.includes(order.bartenderLine),'ordering alone must not trigger the bottle-sip pool');
 const direct=(await f.request(1,'/api/player/bar/sip','POST',{orderId:order.myDrink.id,requestId:'duyi-bottle-sip-0001'})).data;
 assert.ok(!direct.bartenderLine||duyiLines.bottledBeer.includes(direct.bartenderLine));
 const retry=(await f.request(1,'/api/player/bar/sip','POST',{orderId:order.myDrink.id,requestId:'duyi-bottle-sip-0001'})).data;
 assert.equal(retry.bartenderLine,undefined);
 await f.request(1,'/api/player/bar/preferences','POST',{glassId:'highball'});
 const poured=await f.request(1,'/api/player/bar/pour','POST',{orderId:order.myDrink.id,requestId:'duyi-bottle-pour-0001'});
 assert.equal(poured.data.myDrink.drinkFrom,'glass');
 const glassSip=(await f.request(1,'/api/player/bar/sip','POST',{orderId:order.myDrink.id,requestId:'duyi-glass-sip-0001'})).data;
 assert.equal(glassSip.bartenderLine,undefined);
});


test('an empty bartender choice is private and silent, but a fresh entry restores the duty bartender',async t=>{
 const f=setup(t),scheduled=(await f.request(2)).data.npc.id;
 const empty=await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'none'});assert.equal(empty.status,200);
 assert.equal(empty.data.npc.id,'none');assert.equal(empty.data.npc.image,'');assert.deepEqual(empty.data.npc.containmentGreetings,[]);
 assert.ok(empty.data.bartenderOptions.some(item=>item.id==='none'&&item.name==='无人'));assert.equal((await f.request(2)).data.npc.id,scheduled);
 f.restart();assert.equal((await f.request(1)).data.npc.id,'none');
 const ignoredTouch=await f.request(1,'/api/player/bar/touch','POST',{part:'head',requestId:'00000000-0000-4000-8000-000000000001'});assert.equal(ignoredTouch.status,200);assert.equal(ignoredTouch.data.touchCharge,0);assert.equal(ignoredTouch.data.bartenderLine,null);
 const order=await f.request(1,'/api/player/bar/orders','POST',{drinkId:'mineral-water',requestId:'empty-bartender-order-0001'});assert.equal(order.status,200);assert.equal(order.data.npc.id,'none');assert.equal(order.data.bartenderLine,undefined);
 assert.equal((await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'waer'})).data.npc.id,'waer');
 assert.equal((await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'none'})).data.npc.id,'none');
 assert.equal((await f.request(1,'/api/player/bar/enter','POST',{})).data.npc.id,scheduled);
});


test('bar delta streams reconstruct full state, isolate accounts and reset on reconnect',async t=>{
 const f=setup(t),events=res=>res.output.split('event: bar\ndata: ').slice(1).map(chunk=>JSON.parse(chunk.split('\n')[0]));
 const first=await f.request(1,'/api/player/bar/events?delta=1');
 const initial=events(first)[0];assert.equal(initial.selfId,1);assert.ok(initial.dialogueOverrides);assert.equal(initial._delta,undefined);
 const legacy=await f.request(2,'/api/player/bar/events');
 let patches=events(first);assert.equal(patches.at(-1)._delta,true);assert.equal(patches.at(-1).dialogueOverrides,undefined);assert.equal(patches.at(-1).selfId,undefined);
 const posted=await f.request(2,'/api/player/bar/messages','POST',{body:'delta chat',identityMode:'anonymous'});assert.equal(posted.status,201);
 patches=events(first);let rebuilt=null;for(const {_delta,...fields} of patches)rebuilt=_delta?{...rebuilt,...fields}:fields;
 const full=(await f.request(1)).data;
 for(const key of ['items','guests','myDrink','balance','dialogueOverrides','npc'])assert.deepEqual(rebuilt[key],full[key],key);
 assert.equal(rebuilt.items.at(-1).body,'delta chat');assert.equal(rebuilt.selfId,1);assert.equal(events(legacy).at(-1).selfId,2);assert.equal(events(legacy).at(-1)._delta,undefined);
 const reconnect=await f.request(1,'/api/player/bar/events?delta=1');assert.equal(events(reconnect)[0]._delta,undefined);assert.equal(events(reconnect)[0].selfId,1);assert.deepEqual(events(reconnect)[0].items,full.items);
 const unchanged=JSON.parse(first.output.split('event: bar\ndata: ').at(-1).split('\n')[0]);
 t.diagnostic('fixture full='+Buffer.byteLength(JSON.stringify(initial))+' bytes, quiet delta='+Buffer.byteLength(JSON.stringify(unchanged))+' bytes');
 assert.ok(Buffer.byteLength(JSON.stringify(unchanged))<Buffer.byteLength(JSON.stringify(initial))/2,'unchanged room metadata is not resent');
});


test('batched paid touches aggregate writes, retain tariffs, reject malformed batches and stay bound to the actor',async t=>{
 const f=setup(t);await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'duyi'});
 const at=Date.parse('2026-11-11T15:59:50Z');const items=Array.from({length:32},(_,i)=>({part:['head','arms','body'][i%3],at,requestId:'11111111-1111-4111-8111-'+String(i).padStart(12,'0'),employeeId:2,charge:0}));
 const visitId=(await f.request(1)).data.touchVisitId;const body={visitId,bartenderId:'duyi',touches:items};const first=await f.request(1,'/api/player/bar/touch','POST',body);
 assert.equal(first.status,200);assert.equal(first.data.touchCharge,6500);assert.equal(f.balanceFor(1),3500);assert.equal(f.balanceFor(2),10000);assert.equal(first.data.acknowledgedTouches.length,32);
 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM balance_ledger').get().n,1);
 const stats=f.db.prepare("SELECT touch_count AS count,touch_charge AS charge FROM bar_bartender_stats WHERE bartender_id='duyi'").get();assert.deepEqual({...stats},{count:32,charge:6500});
 await f.request(1,'/api/player/bar/touch','POST',body);assert.equal(f.balanceFor(1),3500);assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM balance_ledger').get().n,1);
 const invalid=await f.request(1,'/api/player/bar/touch','POST',{bartenderId:'duyi',touches:[...items,{...items[0],part:'invalid'}]});assert.equal(invalid.status,400);assert.equal(f.balanceFor(1),3500);
 await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'jiang-zhengyi'});
 const stale=await f.request(1,'/api/player/bar/touch','POST',{visitId,bartenderId:'duyi',touches:items.map((x,i)=>({...x,requestId:'22222222-2222-4222-8222-'+String(i).padStart(12,'0')}))});assert.equal(stale.data.touchCharge,0);assert.equal(f.balanceFor(1),3500);
 await f.request(1,'/api/player/bar/enter','POST',{});await f.request(1,'/api/player/bar/bartender','POST',{bartenderId:'duyi'});
 const priorVisit=await f.request(1,'/api/player/bar/touch','POST',{...body,touches:items.map((x,i)=>({...x,requestId:'33333333-3333-4333-8333-'+String(i).padStart(12,'0')}))});assert.equal(priorVisit.data.touchCharge,0);assert.equal(priorVisit.data.touchState.events.length,0);assert.equal(f.balanceFor(1),3500);

});
