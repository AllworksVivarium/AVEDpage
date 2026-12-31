import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import dialogue from '../public/bar-dialogue.js';
import {installBar} from '../server-bar.mjs';
import {installBarDialogue} from '../server-bar-dialogue.mjs';
import {installDuyiDialogue} from '../server-bar-duyi.mjs';

function fixture(t){
 const db=new DatabaseSync(':memory:');
 const options={db,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async req=>req.body,requireAdmin:(req,res)=>{if(req.admin)return {id:1};res.status=req.actor?403:401;return null;}};
 let service=installBarDialogue(options);
 const request=async(method='GET',body,auth={admin:true})=>{const res={};await service.handle({...auth,method,body},res,new URL('http://localhost/api/admin/bar-dialogue'));return res;};
 const save=async(id,texts)=>{const pool=service.catalog().pools.find(pool=>pool.id===id);const lines=texts.map((text,index)=>({id:pool.lines[index]?.id??'custom-'+randomUUID(),text}));return request('PUT',{poolId:id,revision:pool.revision,lines});};
 t.after(()=>db.close());return {db,options,request,save,get service(){return service;},restart(){service=installBarDialogue(options);}};
}

test('fixed catalog exposes empty triggers, keeps the trigger list unchanged and enforces admin access',async t=>{
 const f=fixture(t),catalog=(await f.request()).data;
 assert.equal((await f.request('GET',undefined,{})).status,401);
 assert.equal((await f.request('GET',undefined,{actor:1})).status,403);
 assert.equal(catalog.bartenders.length,7);assert.ok(catalog.pools.every(pool=>pool.label));
 const id='waer/client/conditional.holding';assert.deepEqual(catalog.pools.find(pool=>pool.id===id).lines,[]);
 assert.equal((await f.save(id,['*看了一眼杯子*\n趁现在喝吧。'])).status,200);
 assert.equal((await f.save(id,[])).status,200);
 f.restart();assert.deepEqual((await f.request()).data.pools.find(pool=>pool.id===id).lines,[]);
 assert.deepEqual((await f.request()).data.pools.map(pool=>pool.id),catalog.pools.map(pool=>pool.id));
 assert.equal((await f.request('PUT',{poolId:'waer/client/new-trigger',revision:0,lines:[]})).status,400);
 assert.equal((await f.request('DELETE')).status,405);
});

test('upgrading preserves pre-existing admin text, empty pools and revisions without rewriting rows',t=>{
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec('CREATE TABLE bar_dialogue_pools(pool_id TEXT PRIMARY KEY,lines_json TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1)');
 const lines=[{id:'custom-'+randomUUID(),text:'  *保留动作* 管理端刚编辑的台词。\n标点与空格也保留。  '}];
 const insert=db.prepare('INSERT INTO bar_dialogue_pools VALUES(?,?,?)');
 insert.run('waer/client/smallTalk',JSON.stringify(lines),7);insert.run('afulei/server/water','[]',11);
 const before=db.prepare('SELECT * FROM bar_dialogue_pools ORDER BY pool_id').all();
 for(let restart=0;restart<2;restart++){
  const service=installBarDialogue({db});
  const pool=service.catalog().pools.find(pool=>pool.id==='waer/client/smallTalk');
  assert.deepEqual(pool.lines,lines);assert.equal(pool.revision,7);
  assert.deepEqual(dialogue.bindClients(()=>service.overrides()).waer.smallTalk,[lines[0].text]);
  assert.deepEqual(dialogue.bindServers(()=>service.overrides()).afulei.lines.water,[]);
  assert.equal(service.catalog().pools.find(pool=>pool.id==='afulei/server/water').revision,11);
  assert.deepEqual(db.prepare('SELECT * FROM bar_dialogue_pools ORDER BY pool_id').all(),before);
 }
});

test('trigger modes require confirmation, reject stale changes and persist independently of edited sentences',async t=>{
 const f=fixture(t),poolId='duyi/client/smallTalk';
 const change=body=>f.request('PATCH',{poolId,revision:0,mode:'chance',...body});
 assert.equal(f.service.catalog().pools.find(pool=>pool.id===poolId).trigger.probability,1);
 assert.equal(f.service.catalog().pools.find(pool=>pool.id==='duyi/server/finished').trigger.probability,1/3);
 assert.equal((await change({})).status,400);assert.deepEqual(f.service.settings(),{});
 assert.equal((await change({confirmed:true,mode:'invalid'})).status,400);
 assert.equal((await f.request('PATCH',{poolId,confirmed:true,mode:'chance',revision:0},{})).status,401);
 await f.save(poolId,['管理端已经修改的句子。']);
 const stored=f.db.prepare('SELECT * FROM bar_dialogue_pools').all();
 assert.equal((await change({confirmed:true})).data.trigger.probability,0.5);
 assert.equal((await change({confirmed:true,mode:'always'})).status,409);
 f.restart();assert.equal(f.service.settings()[poolId].probability,0.5);
 assert.deepEqual(f.db.prepare('SELECT * FROM bar_dialogue_pools').all(),stored);
 assert.equal((await change({confirmed:true,revision:1,mode:'always'})).data.trigger.probability,1);
 const rare='duyi/server/bottledBeer';
 assert.equal((await f.request('PATCH',{poolId:rare,revision:0,mode:'always',confirmed:true})).data.trigger.probability,1);
 assert.equal((await f.request('PATCH',{poolId:rare,revision:1,mode:'chance',confirmed:true})).data.trigger.probability,1/3);
});

test('probability rolls can produce silence, stay stable within one event and respect empty pools',()=>{
 const id='duyi/client/smallTalk';let chance=0.5,roll=0.9,calls=0;
 const allow=dialogue.createTriggerRolls(()=>({[id]:chance}),()=>{calls++;return roll;});
 const clients=dialogue.bindClients(()=>({}),allow);
 assert.deepEqual(clients.duyi.smallTalk,['']);assert.deepEqual(clients.duyi.smallTalk,['']);assert.equal(calls,1);
 allow.begin();roll=0.1;assert.ok(clients.duyi.smallTalk.some(Boolean));
 allow.begin();chance=1;roll=0.9;assert.ok(clients.duyi.smallTalk.some(Boolean));
 assert.deepEqual(dialogue.bindClients(()=>({[id]:[]}),allow).duyi.smallTalk,[]);
 for(const id of ['duyi/server/finished','duyi/server/newDrink','duyi/server/bottledBeer'])assert.equal(dialogue.triggerDefault(id),1/3);
 assert.equal(dialogue.triggerDefault('waer/server/cup'),1);
});

test('browser speech selection preserves silence and never offers containment greetings to employees',()=>{
 const source=readFileSync(new URL('../public/bar-ui.js',import.meta.url),'utf8');
 const context={Math:{random:()=>0.99,floor:Math.floor},Date,triggerRolls:{begin(){}},window:{},lastGreeting:'',snapshot:{selfIsContainment:false,npc:{id:'duyi',shiftId:'night'}},dialogueProfiles:{duyi:{greetings:[{from:0,to:24,lines:['普通问候']}]}},serverDialogue:{duyi:{lines:{containmentGreetings:['收容问候']}}}};
 for(const name of ['pickLine','pickSpeech','localGreeting'])vm.runInNewContext(source.match(new RegExp('^ function '+name+'\\([^\\n]+','m'))[0],context);
 assert.equal(context.pickLine(['普通台词',''],''),'');
 assert.equal(context.localGreeting().text,'普通问候');
 context.snapshot.selfIsContainment=true;context.Math.random=()=>0;
 assert.equal(context.localGreeting().text,'收容问候');
});

test('water and chatter pools merge existing edits once, preserve deletions and reject obsolete editor saves',async t=>{
 for(const [source,target,legacy] of [['duyi/server/waterExtra','duyi/water/first',dialogue.legacyWaterExtra],['duyi/client/coasterTalk','duyi/client/smallTalk',dialogue.legacyCoasterTalk]])
 for(const variant of ['both','extra','base','empty','defaults']){
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  db.exec('CREATE TABLE bar_dialogue_pools(pool_id TEXT PRIMARY KEY,lines_json TEXT NOT NULL,revision INTEGER NOT NULL);CREATE TABLE bar_dialogue_triggers(pool_id TEXT PRIMARY KEY,probability REAL NOT NULL,revision INTEGER NOT NULL)');
  const base=[{id:'default-0',text:'  修改过的基础句。\n保持空格。  '}],extra=[{id:'default-0',text:'修改过的额外句。'},{id:'custom-'+randomUUID(),text:'额外新增句。'}];
  const insert=db.prepare('INSERT INTO bar_dialogue_pools VALUES(?,?,?)');
  if(['both','base','empty'].includes(variant))insert.run(target,JSON.stringify(variant==='empty'?[]:base),7);
  if(['both','extra','empty'].includes(variant))insert.run(source,JSON.stringify(variant==='empty'?[]:extra),3);
  db.prepare('INSERT INTO bar_dialogue_triggers VALUES(?,?,?)').run(source,0.5,2);
  if(variant==='both')db.prepare('INSERT INTO bar_dialogue_triggers VALUES(?,?,?)').run(target,1,4);
  const options={db,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async req=>req.body,requireAdmin:()=>true};
  let service=installBarDialogue(options),pool=service.catalog().pools.find(pool=>pool.id===target);
  assert.ok(!service.catalog().pools.some(pool=>pool.id===source));assert.equal(db.prepare('SELECT * FROM bar_dialogue_pools WHERE pool_id=?').get(source),undefined);
  const expectedBase=['both','base'].includes(variant)?base.map(line=>line.text):variant==='empty'?[]:dialogue.catalog.find(pool=>pool.id===target).lines.slice(0,-legacy.length).map(line=>line.text);
  const expectedExtra=['both','extra'].includes(variant)?extra.map(line=>line.text):variant==='empty'?[]:legacy;
  assert.deepEqual(pool.lines.map(line=>line.text),[...expectedBase,...expectedExtra]);assert.equal(new Set(pool.lines.map(line=>line.id)).size,pool.lines.length);
  assert.equal(pool.trigger.probability,variant==='both'?1:0.5);
  const before=JSON.stringify(pool);service=installBarDialogue(options);assert.equal(JSON.stringify(service.catalog().pools.find(pool=>pool.id===target)),before);
  const res={};await service.handle({method:'PUT',body:{poolId:target,revision:pool.revision,lines:[]}},res,new URL('http://localhost/api/admin/bar-dialogue'));assert.equal(res.status,200);
  service=installBarDialogue(options);assert.deepEqual(service.catalog().pools.find(pool=>pool.id===target).lines,[]);
  const old={};await service.handle({method:'PUT',body:{poolId:source,revision:3,lines:extra}},old,new URL('http://localhost/api/admin/bar-dialogue'));assert.equal(old.status,400);
 }
});

test('all bartenders reserve independent active-conversation pools without replacing idle chatter',async t=>{
 const f=fixture(t);
 for(const npc of Object.keys(dialogue.names)){
  const id=npc+'/client/activeTalk',pool=f.service.catalog().pools.find(pool=>pool.id===id);
  assert.equal(pool.label,'主动搭话池');assert.deepEqual(pool.lines,dialogue.catalog.find(item=>item.id===id).lines);assert.equal(pool.trigger.probability,1);
  const before=f.service.catalog().pools.find(pool=>pool.id===npc+'/client/smallTalk').lines;
  assert.equal((await f.save(id,['主动搭话专用。'])).status,200);
  assert.deepEqual(dialogue.bindClients(()=>f.service.overrides())[npc].activeTalk,['主动搭话专用。']);
  assert.equal((await f.save(id,['修改后的专用回应。','新增回应。'])).status,200);
  assert.deepEqual(dialogue.bindClients(()=>f.service.overrides())[npc].activeTalk,['修改后的专用回应。','新增回应。']);
  assert.equal((await f.save(id,['主动搭话专用。'])).status,200);
  assert.deepEqual(f.service.catalog().pools.find(pool=>pool.id===npc+'/client/smallTalk').lines,before);
 }
 f.restart();assert.deepEqual(dialogue.bindClients(()=>f.service.overrides()).duyi.activeTalk,['主动搭话专用。']);
 await f.save('duyi/client/activeTalk',[]);assert.deepEqual(dialogue.bindClients(()=>f.service.overrides()).duyi.activeTalk,[]);
});

test('future bartenders have empty editor categories that can be populated independently',async t=>{
 const f=fixture(t),catalog=(await f.request()).data;
 assert.deepEqual(catalog.bartenders.filter(npc=>['bicuillute','guanjue'].includes(npc.id)),[{id:'bicuillute',name:'碧翠鲁特'},{id:'guanjue',name:'观觉'}]);
 for(const id of ['bicuillute','guanjue']){
  const pools=catalog.pools.filter(pool=>pool.npc===id);assert.ok(pools.length>20);assert.ok(pools.every(pool=>pool.lines.length===0));
  for(const scope of ['client','server','kept'])assert.ok(pools.some(pool=>pool.scope===scope));
  assert.equal((await f.save(id+'/client/smallTalk',['*测试动作* 新增台词。'])).status,200);
  assert.equal((await f.save(id+'/server/regular',['您的{饮品名}。'])).status,200);
  assert.deepEqual(dialogue.bindClients(()=>f.service.overrides())[id].smallTalk,['*测试动作* 新增台词。']);
  assert.deepEqual(dialogue.bindServers(()=>f.service.overrides())[id].lines.regular('牛奶'),['您的牛奶。']);
 }
 f.restart();assert.ok(f.service.catalog().pools.filter(pool=>pool.npc==='bicuillute'&&pool.id.endsWith('/smallTalk'))[0].lines.length===1);
});

test('Bicuillute ear touch has its own editable persistent pool and does not change head or arm dialogue',async t=>{
 const f=fixture(t),id='bicuillute/client/ears',pool=f.service.catalog().pools.find(pool=>pool.id===id);
 assert.equal(pool.label,'耳朵触碰池');assert.deepEqual(pool.lines,[]);
 assert.equal(f.service.catalog().pools.some(pool=>pool.id==='guanjue/client/ears'),false);
 const text='*耳朵轻轻动了一下* {真名}。';
 assert.equal((await f.save(id,[text])).status,200);f.restart();
 const client=dialogue.bindClients(()=>f.service.overrides(),undefined,()=>({'{真名}':'客人'})).bicuillute;
 assert.deepEqual(client.ears,['*耳朵轻轻动了一下* 客人。']);assert.deepEqual(client.head,[]);assert.deepEqual(client.arms,[]);
 await f.save(id,[]);assert.deepEqual(client.ears,[]);
});

test('saved edits persist, preserve exact text, reject stale writes and affect browser pools without reload',async t=>{
 const f=fixture(t),context=vm.createContext({});vm.runInContext(readFileSync(new URL('../public/bar-dialogue.js',import.meta.url),'utf8'),context);
 const client=context.AVEDBarDialogue.bindClients(()=>f.service.overrides()),kept=context.AVEDBarDialogue.bindKept(()=>f.service.overrides());
 const id='duyi/client/usualGreetings',text='  *欠身* 您的{饮品名}。\n需要酒单吗？  ';
 assert.equal((await f.save(id,[text])).status,200);assert.deepEqual(Array.from(client.duyi.usualGreetings('冰牛奶')),['  *欠身* 您的冰牛奶。\n需要酒单吗？  ']);
 assert.equal((await f.request('PUT',{poolId:id,revision:0,lines:[]})).status,409);
 assert.equal((await f.request('PUT',{poolId:id,revision:1,lines:[{id:'custom-'+randomUUID(),text:'   '}]})).status,400);
 const empty='waer/client/conditional.holding';await f.save(empty,['新加入的条件台词']);assert.ok(client.waer.conditionalTalk.some(item=>item.when==='holding'&&item.line==='新加入的条件台词'&&!item.red));
 await f.save('afulei/kept/anonymous',['匿名留酒。']);assert.equal(kept.afulei.anonymous[0],'匿名留酒。');
 f.restart();assert.equal(f.service.overrides()[id][0].text,text);
 await f.save(id,[]);assert.equal(client.duyi.usualGreetings('冰牛奶').length,0);
});

test('server edit routes change real touch and containment greeting responses and survive bar reinstallation',async t=>{
 const db=new DatabaseSync(':memory:');db.exec("CREATE TABLE employees(id INTEGER PRIMARY KEY,balance INTEGER,display_name TEXT);CREATE TABLE profiles(employee_id INTEGER,anonymous_name TEXT);INSERT INTO employees VALUES(1,1000,'测试');INSERT INTO profiles VALUES(1,'匿名');");
 const options={db,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async req=>req.body,requireEmployee:()=>({id:1}),sessionEmployee:()=>({id:1}),requireAdmin:(req,res)=>{if(req.admin)return {id:1};res.status=403;return null;},balanceFor:()=>100000,recordLedger(){},isContainment:()=>true,getMusic:()=>({enabled:true,tracks:[{id:1,title:'测试曲目',durationSeconds:180,url:'/test.mp3'}]})};
 options.dialogueRandom=()=>0.99;
 let bar=installBar(options);t.after(()=>{bar.close();db.close();});
 const request=async(path,method='GET',body,admin=false)=>{const res=new EventEmitter();res.end=()=>{};await bar.handle({method,body,admin},res,new URL('http://localhost'+path));return res;};
 let catalog=(await request('/api/admin/bar-dialogue','GET',undefined,true)).data;
 const player=(await request('/api/player/bar')).data;
 assert.deepEqual(player.bartenderOptions.map(npc=>npc.id),['jiang-zhengyi','waer','duyi','afulei','bicuillute','none']);
 assert.equal((await request('/api/player/bar/bartender','POST',{bartenderId:'bicuillute'})).status,200);
 for(const bartenderId of ['guanjue'])assert.equal((await request('/api/player/bar/bartender','POST',{bartenderId})).status,400);
 for(const [id,text] of [['jiang-zhengyi/server/touchFirst','改后的首次触碰。'],['jiang-zhengyi/server/containmentGreetings','改后的收容问候。'],['duyi/server/song','改后的点歌文本。']]){
  const pool=catalog.pools.find(pool=>pool.id===id);assert.equal((await request('/api/admin/bar-dialogue','PUT',{poolId:id,revision:0,lines:[{id:pool.lines[0].id,text}]},true)).status,200);
 }
 await request('/api/player/bar/bartender','POST',{bartenderId:'jiang-zhengyi'});
 assert.equal((await request('/api/player/bar/touch','POST',{part:'head',requestId:randomUUID()})).data.bartenderLine,'改后的首次触碰。');
 assert.deepEqual((await request('/api/player/bar')).data.npc.containmentGreetings,['改后的收容问候。']);
 bar.close();bar=installBar(options);
 assert.equal((await request('/api/player/bar/touch','POST',{part:'head',requestId:randomUUID()})).data.bartenderLine,'改后的首次触碰。');
 await request('/api/player/bar/bartender','POST',{bartenderId:'duyi'});
 const song=await request('/api/player/bar/jukebox','POST',{trackId:1,identityMode:'anonymous',requestId:randomUUID()});assert.equal(song.status,200,JSON.stringify(song.data));assert.equal(song.data.bartenderLine,'改后的点歌文本。');
 const change=await request('/api/admin/bar-dialogue','PATCH',{poolId:'duyi/server/song',revision:0,mode:'chance',confirmed:true},true);assert.equal(change.status,200);
 const silent=await request('/api/player/bar/jukebox','POST',{trackId:1,identityMode:'anonymous',requestId:randomUUID()});assert.equal(silent.status,200);assert.equal(silent.data.bartenderLine,undefined);
 assert.equal(silent.data.dialogueTriggerSettings['duyi/server/song'].probability,0.5);
 assert.equal((await request('/api/admin/bar-dialogue','PATCH',{poolId:'duyi/server/song',revision:1,mode:'always',confirmed:true},true)).status,200);
 db.exec('UPDATE bar_jukebox_requests SET ends_at=0');
 const certain=await request('/api/player/bar/jukebox','POST',{trackId:1,identityMode:'anonymous',requestId:randomUUID()});assert.equal(certain.status,200);assert.equal(certain.data.bartenderLine,'改后的点歌文本。');
});

test('empty Duyi warning and paid pools do not affect the tenth-to-twelfth warning tier or charging',async t=>{
 const f=fixture(t);f.db.exec('CREATE TABLE employees(id INTEGER PRIMARY KEY);CREATE TABLE bar_orders(id INTEGER PRIMARY KEY);');
 for(const key of ['headSix','armsSix','firstPaidTouch','paidTouch'])await f.save('duyi/server/'+key,[]);
 const lines=dialogue.bindServers(()=>f.service.overrides()).duyi.lines,charges=[];
 const duyi=installDuyiDialogue({db:f.db,clock:()=>1000,recordLedger:(id,delta)=>charges.push(delta),lines});
 for(let i=1;i<=14;i++){const response=duyi.touch({employeeId:1,part:i%2?'head':'body',requestId:randomUUID()});assert.equal(response.charge,i<=12?0:100);if(i>=10)assert.equal(response.text,null);if(i===9)assert.equal(response.text,'我要上报工伤。');}
 assert.deepEqual(charges,[-100,-100]);
});

test('editing an action sentence preserves its original action and server placeholders remain dynamic',async t=>{
 const f=fixture(t),pool=f.service.catalog().pools.find(pool=>pool.id==='duyi/server/ten'),action=pool.lines.find(line=>line.text==='*默默把你的杯子换成了更大的*');
 await f.request('PUT',{poolId:pool.id,revision:0,lines:[{id:action.id,text:'*换了一个大杯子*'}]});
 assert.equal(dialogue.originalLine('duyi','server','ten','*换了一个大杯子*',()=>f.service.overrides()),'*默默把你的杯子换成了更大的*');
 f.db.exec('CREATE TABLE employees(id INTEGER PRIMARY KEY);CREATE TABLE bar_orders(id INTEGER PRIMARY KEY);INSERT INTO employees VALUES(1);');
 const duyi=installDuyiDialogue({db:f.db,clock:()=>1000,recordLedger(){},lines:dialogue.bindServers(()=>f.service.overrides()).duyi.lines,originalLine:(key,text)=>dialogue.originalLine('duyi','server',key,text,()=>f.service.overrides()),random:()=>0});
 let finished;for(let i=1;i<=10;i++){f.db.prepare('INSERT INTO bar_orders(id) VALUES(?)').run(i);finished=duyi.finished({employeeId:1,orderId:i,drinkId:'test-drink'});}
 assert.equal(finished.text,'*换了一个大杯子*');assert.equal(finished.enlargeCup,true);
 await f.save('waer/server/containmentRegularNamed',['{真名}，您的{饮品名}。']);
 assert.deepEqual(dialogue.bindServers(()=>f.service.overrides()).waer.lines.containmentRegularNamed('牛奶','测试姓名'),['测试姓名，您的牛奶。']);
});

test('clearing all Duyi first-water candidates keeps an order silent instead of failing to store a null sentence',async t=>{
 const f=fixture(t);f.db.exec('CREATE TABLE employees(id INTEGER PRIMARY KEY);CREATE TABLE bar_orders(id INTEGER PRIMARY KEY,employee_id INTEGER,drink_id TEXT,created_at TEXT);INSERT INTO employees VALUES(1);INSERT INTO bar_orders VALUES(1,1,\'mineral-water\',\'2026-12-24T00:00:00Z\');');
 await f.save('duyi/water/first',[]);
 const duyi=installDuyiDialogue({db:f.db,clock:()=>Date.parse('2026-12-24T00:00:00Z'),recordLedger(){},lines:dialogue.bindServers(()=>f.service.overrides()).duyi.lines,water:dialogue.bindGroup('duyi','water',dialogue.defaults.water,()=>f.service.overrides())});
 assert.equal(duyi.order({employeeId:1,orderId:1,drink:{id:'mineral-water'}}).text,null);
});


test('full TXT export includes current saved trigger settings and every line without changing stored text',async t=>{
 const f=fixture(t),text='  *保留动作* 管理端当前文本。\n下一行 {真名} 与空格。  ';
 await f.save('duyi/client/smallTalk',[text]);await f.save('duyi/server/song',[]);
 await f.request('PATCH',{poolId:'duyi/client/smallTalk',revision:0,mode:'chance',confirmed:true});
 const before=f.db.prepare('SELECT * FROM bar_dialogue_pools ORDER BY pool_id').all(),context={};
 vm.runInNewContext(readFileSync(new URL('../public/admin-bar-dialogue.js',import.meta.url),'utf8'),context);
 const catalog=f.service.catalog(),exported=context.barDialogueTextExport(catalog,'duyi');
 assert.ok(exported.startsWith(dialogue.names.duyi+' 调酒师台词'));assert.ok(exported.includes(text));assert.ok(exported.includes('满足条件时概率抽取（50%）'));assert.ok(exported.includes('（无台词）'));
 for(const pool of catalog.pools.filter(pool=>pool.npc==='duyi'&&!['headSix','bodySix'].includes(pool.key))){assert.ok(exported.includes('分类编号：'+pool.id));assert.ok(exported.includes('触发条件：'+(pool.condition||pool.label||pool.key)));for(const line of pool.lines)assert.ok(exported.includes(line.text));}
 assert.ok(!exported.includes('分类编号：waer/'));assert.ok(exported.includes('【通用占位符】'));
 assert.deepEqual(f.db.prepare('SELECT * FROM bar_dialogue_pools ORDER BY pool_id').all(),before);assert.throws(()=>context.barDialogueTextExport(catalog,'invalid'));
});
