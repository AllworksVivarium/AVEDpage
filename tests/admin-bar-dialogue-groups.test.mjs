import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import dialogue from '../public/bar-dialogue.js';

const source=readFileSync(new URL('../public/admin-bar-dialogue.js',import.meta.url),'utf8'),context={};
vm.runInNewContext(source.slice(0,source.indexOf('async function renderBarDialogueAdmin')),context);
const group=context.groupBarDialoguePools;
const flat=groups=>Array.from(groups).flatMap(group=>Array.from(group.audiences).flatMap(audience=>Array.from(audience.pools)));

test('every bartender has a dedicated active-conversation editor first in ordinary chatter',()=>{
 for(const npc of Object.keys(dialogue.names)){
  const groups=group(dialogue.catalog.filter(pool=>pool.npc===npc));
  const general=groups.find(group=>group.id==='chatter').audiences.find(audience=>audience.id==='general');
  assert.equal(general.pools[0].id,npc+'/client/activeTalk');
  assert.equal(flat(groups).filter(pool=>pool.key==='activeTalk').length,1);
 }
});

test('canceling trigger confirmation restores the selection without issuing a save',async()=>{
 const handler=source.match(/triggerSelect.onchange=async\(\)=>\{([\s\S]*?)\n   \};/)[1];
 for(const confirmed of [false,true]){
  let saves=0;
  const pool={npc:'duyi',id:'duyi/client/smallTalk',label:'闲聊',trigger:{probability:1,revision:0}};
  const triggerSelect={value:'chance',disabled:false};
  const state={pool,triggerSelect,data:{bartenders:[{id:'duyi',name:'独一'}]},mode:()=>pool.trigger.probability===1?'always':'chance',AVEDFeedback:{confirm:async()=>confirmed,alert:message=>assert.fail(message)},api:async(path,options)=>{
   saves++;assert.equal(options.method,'PATCH');assert.equal(JSON.parse(options.body).confirmed,true);
   return {trigger:{probability:0.5,revision:1}};
  }};
  await vm.runInNewContext('(async()=>{'+handler+'})()',state);
  assert.equal(saves,confirmed?1:0);assert.equal(triggerSelect.value,confirmed?'chance':'always');assert.equal(triggerSelect.disabled,false);
 }
});

test('Duyi-specific editors remain exclusive without hiding shared touch and drinking categories',()=>{
 const duyi=dialogue.catalog.filter(pool=>pool.npc==='duyi');
 const exclusive=duyi.filter(pool=>pool.scope==='water'||pool.scope==='server'&&['paidTouch','firstPaidTouch','headSix','five','ten','waterExtra'].includes(pool.key));
 for(const npc of Object.keys(dialogue.names).filter(npc=>npc!=='duyi')){
  const own=dialogue.catalog.filter(pool=>pool.npc===npc);
  const result=flat(group([...own,...exclusive.map(pool=>({...pool,npc,id:npc+'/'+pool.scope+'/'+pool.key}))]));
  assert.deepEqual(result.map(pool=>pool.id).sort(),own.map(pool=>pool.id).sort());
 }
 assert.ok(flat(group(duyi)).some(pool=>pool.key==='paidTouch'));
});

test('all six bartender editors group every trigger exactly once while preserving editable pool objects',()=>{
 for(const npc of Object.keys(dialogue.names)){
  const pools=dialogue.catalog.filter(pool=>pool.npc===npc),before=pools.slice(),groups=group(pools),result=flat(groups);
  assert.deepEqual(Array.from(groups,group=>group.id),['entry','chatter','order','drinking','touch','song']);
  assert.equal(result.length,pools.length);assert.equal(new Set(result.map(pool=>pool.id)).size,pools.length);
  assert.deepEqual(result.map(pool=>pool.id).sort(),pools.map(pool=>pool.id).sort());
  assert.deepEqual(pools,before);for(const pool of result)assert.equal(pool,pools.find(original=>original.id===pool.id));
 }
});

test('entry variants stay together, containment night entry follows containment entry, and similar action triggers share categories',()=>{
 const groups=group(dialogue.catalog.filter(pool=>pool.npc==='duyi'));
 const entry=groups.find(group=>group.id==='entry'),containment=entry.audiences.find(audience=>audience.id==='containment'),keys=Array.from(containment.pools,pool=>pool.key);
 assert.deepEqual(keys,['containmentGreetings','nightContainmentGreetings','containmentUsualGreetings']);
 assert.ok(entry.audiences.find(audience=>audience.id==='general').pools.some(pool=>pool.scope==='kept'));
 const category=key=>groups.find(group=>flat([group]).some(pool=>pool.key===key))?.id;
 for(const key of ['first','milk','rapidOrder','regular','count'])assert.equal(category(key),'order');
 for(const key of ['finished','three','five','ten','rankFirst','bottledBeer'])assert.equal(category(key),'drinking');
 for(const key of ['head','armsSix','firstPaidTouch','paidTouch'])assert.equal(category(key),'touch');
 for(const key of ['song','albumTalk'])assert.equal(category(key),'song');
 assert.equal(groups.find(group=>group.id==='song').label,'背景音乐相关');
 assert.equal(category('conditional.selfContainment.red'),'chatter');
 const jiang=group(dialogue.catalog.filter(pool=>pool.npc==='jiang-zhengyi'));
 assert.ok(jiang.find(group=>group.id==='chatter').audiences.find(audience=>audience.id==='containment').pools.some(pool=>pool.key==='conditional.employeeWithContainmentPresent.red'));
});

test('reserved bartenders retain their empty categories within the same navigation hierarchy',()=>{
 for(const npc of ['bicuillute','guanjue']){
  const result=flat(group(dialogue.catalog.filter(pool=>pool.npc===npc)));assert.ok(result.length>20);assert.ok(result.every(pool=>pool.lines.length===0));
 }
});
