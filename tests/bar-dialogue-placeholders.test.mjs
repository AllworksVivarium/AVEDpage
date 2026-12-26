import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import dialogue from '../public/bar-dialogue.js';
import {installBar} from '../server-bar.mjs';

const values={'{偏好乐曲名}':'偏好单曲','{真名}':'玩家甲','{饮品名}':'当前饮品','{常喝饮品名}':'常喝饮品','{其她客人}':'匿名客人','{瓶数}':4,'{留酒人}':'匿名留酒者'};
const template=dialogue.placeholders.map(item=>item.token).join('|')+'|{未知}';
const expected=dialogue.placeholders.map(item=>String(values[item.token])).join('|')+'|{未知}';

test('all six placeholders work in every bartender category including greetings, conditional chatter and arrays',()=>{
 const overrides=Object.fromEntries(dialogue.catalog.map(pool=>[pool.id,[{id:'default-0',text:pool.id+':'+template}]]));
 const clients=dialogue.bindClients(()=>overrides,undefined,()=>values),servers=dialogue.bindServers(()=>overrides,undefined,()=>values),kept=dialogue.bindKept(()=>overrides,undefined,()=>values);
 const water=dialogue.bindGroup('duyi','water',dialogue.defaults.water,()=>overrides,undefined,()=>values);
 for(const pool of dialogue.catalog){
  assert.deepEqual(pool.variables,dialogue.placeholders.map(item=>item.token));
  let result;
  if(pool.scope==='client'&&pool.key.startsWith('greetings.'))result=clients[pool.npc].greetings.find(slot=>slot.from===Number(pool.key.split('.')[1])).lines;
  else if(pool.scope==='client'&&pool.key.startsWith('conditional.'))result=clients[pool.npc].conditionalTalk.filter(item=>item.when===pool.key.split('.')[1]&&item.red===pool.key.endsWith('.red')).map(item=>item.line);
  else{
   const group=pool.scope==='client'?clients[pool.npc]:pool.scope==='server'?servers[pool.npc].lines:pool.scope==='kept'?kept[pool.npc]:water;
   result=typeof group[pool.key]==='function'?group[pool.key]():group[pool.key];
  }
  assert.deepEqual(result,[pool.id+':'+expected],pool.id);
 }
});

test('missing values have documented defaults, unknown tokens survive and inserted values are never expanded again',()=>{
 assert.equal(dialogue.renderText(template),dialogue.placeholders.map(item=>String(item.fallback)).join('|')+'|{未知}');
 assert.equal(dialogue.renderText('{真名}|{饮品名}|{瓶数}',{'{真名}':'{饮品名}','{饮品名}':'<img onerror=alert(1)>','{瓶数}':0}),'{饮品名}|<img onerror=alert(1)>|0');
 const servers=dialogue.bindServers(()=>({'waer/server/containmentRegularNamed':[{id:'default-0',text:template}]}),undefined,()=>values);
 assert.equal(servers.waer.lines.containmentRegularNamed('本次饮品','指定真名')[0],expected.replace('玩家甲','指定真名').replace('当前饮品','本次饮品'));
 const action=dialogue.catalog.find(pool=>pool.id==='duyi/server/ten').lines.find(line=>line.text==='*默默把你的杯子换成了更大的*');
 assert.equal(dialogue.originalLine('duyi','server','ten','玩家甲，换杯。',()=>({'duyi/server/ten':[{id:action.id,text:'{真名}，换杯。'}]}),()=>values),action.text);
});

test('a selected stored drink supplies its own drink and sender without leaking that context into later chatter',()=>{
 const source=readFileSync(new URL('../public/bar-ui.js',import.meta.url),'utf8');
 const context={AVEDBarDialogue:dialogue,Math,snapshot:{npc:{id:'duyi'},selfId:1,dialogueVariables:values,dialogueOverrides:{'duyi/kept/direct':[{id:'default-0',text:'{真名}|{饮品名}|{留酒人}'}],'duyi/kept/anonymous':[]}},drinks:[{id:'stored',name:'留酒饮品'}],getUser:()=>({name:'玩家甲'})};
 vm.createContext(context);
 vm.runInContext('const dialogueOverrides=()=>snapshot.dialogueOverrides;',context);
 vm.runInContext(source.slice(source.indexOf(' let dialogueEventValues='),source.indexOf(" let lastGreeting=")),context);
 vm.runInContext(source.match(/^ function pickLine\([^\n]+/m)[0],context);
 vm.runInContext(source.slice(source.indexOf(' function keptDrinkSpeech('),source.indexOf(' function showPendingKeptDrink(')),context);
 assert.equal(context.keptDrinkSpeech({recipientMode:'anonymous',senderMode:'anonymous',senderName:'匿名{真名}',drinkId:'stored'}),'玩家甲|留酒饮品|匿名{真名}');
 assert.equal(vm.runInContext('getDialogueContext()["{留酒人}"]',context),'匿名留酒者');
});

test('real HTTP route handlers resolve unrelated server pools per player and track mineral-water purchases',async t=>{
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE employees(id INTEGER PRIMARY KEY,balance INTEGER,display_name TEXT);CREATE TABLE profiles(employee_id INTEGER,anonymous_name TEXT);INSERT INTO employees VALUES(1,1000000,'玩家甲'),(2,1000000,'玩家乙');INSERT INTO profiles VALUES(1,'匿名甲'),(2,'匿名乙');");
 const bar=installBar({db,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async req=>{await Promise.resolve();return req.body;},requireEmployee:req=>({id:req.actor}),sessionEmployee:req=>({id:req.actor}),requireAdmin:req=>req.admin?{}:null,balanceFor:()=>1000000,recordLedger(){}});
 t.after(()=>{bar.close();db.close();});
 const request=async(actor,path,method='GET',body,admin=false)=>{const res=new EventEmitter();res.end=()=>{};await bar.handle({actor,method,body,admin},res,new URL('http://localhost'+path));return res;};
 const save=async(id,texts)=>{const catalog=(await request(1,'/api/admin/bar-dialogue','GET',undefined,true)).data;assert.deepEqual(catalog.placeholders,dialogue.placeholders);const pool=catalog.pools.find(pool=>pool.id===id);const res=await request(1,'/api/admin/bar-dialogue','PUT',{poolId:id,revision:pool.revision,lines:texts.map(text=>({id:'custom-'+randomUUID(),text}))},true);assert.equal(res.status,200);};
 await save('jiang-zhengyi/server/touchFirst',[template]);
 for(const actor of [1,2])assert.equal((await request(actor,'/api/player/bar/bartender','POST',{bartenderId:'jiang-zhengyi'})).status,200);
 const results=await Promise.all([1,2].map(actor=>request(actor,'/api/player/bar/touch','POST',{part:'head',requestId:randomUUID()})));
 for(const [index,res] of results.entries()){
  assert.equal(res.status,200);assert.equal(res.data.bartenderLine,'这首歌|'+['玩家甲','玩家乙'][index]+'|饮品|常喝的饮品|其他客人|0|有人|{未知}');
  assert.equal(res.data.dialogueVariables['{真名}'],['玩家甲','玩家乙'][index]);
 }
 await request(1,'/api/player/bar/bartender','POST',{bartenderId:'duyi'});
 await save('duyi/water/first',['{真名}|{饮品名}|{瓶数}']);
 for(const key of ['secondToTenth','count'])await save('duyi/water/'+key,[]);
 for(const count of [1,2]){
  const res=await request(1,'/api/player/bar/orders','POST',{drinkId:'mineral-water',requestId:randomUUID()});
  assert.equal(res.status,200,JSON.stringify(res.data));assert.equal(res.data.bartenderLine,'玩家甲|矿泉水|'+count);
 }
});
