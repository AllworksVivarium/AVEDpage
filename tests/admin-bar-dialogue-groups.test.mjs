import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import dialogue from '../public/bar-dialogue.js';
import portraitMap from '../public/bar-portrait-zones.js';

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
 const start=source.indexOf('   async function changeTrigger('),end=source.indexOf('   switchInput.onchange=',start),handler=source.slice(start,end);
 assert.ok(start>0&&end>start);
 for(const confirmed of [false,true]){
  let saves=0;const pool={id:'duyi/client/smallTalk',label:'闲聊',trigger:{probability:1,enabled:true,revision:0}},triggerSelect={value:'chance',disabled:false};
  const state={pool,triggerSelect,triggerBusy:false,paintModes(){triggerSelect.value=pool.trigger.probability===1?'always':'chance';triggerSelect.disabled=state.triggerBusy;},AVEDFeedback:{confirm:async()=>confirmed,alert:message=>assert.fail(message)},api:async(path,options)=>{saves++;assert.equal(options.method,'PATCH');assert.equal(JSON.parse(options.body).confirmed,true);return {trigger:{probability:.5,revision:1,enabled:true}};}};
  await vm.runInNewContext('(async()=>{'+handler+';await changeTrigger({mode:"chance"},"概率抽取");})()',state);
  assert.equal(saves,confirmed?1:0);assert.equal(triggerSelect.value,confirmed?'chance':'always');assert.equal(triggerSelect.disabled,false);
 }
});

test('Duyi-specific editors remain exclusive without hiding shared touch and drinking categories',()=>{
 const duyi=dialogue.catalog.filter(pool=>pool.npc==='duyi');
 const exclusive=duyi.filter(pool=>pool.scope==='water'||pool.scope==='server'&&['paidTouch','firstPaidTouch'].includes(pool.key));
 for(const npc of Object.keys(dialogue.names).filter(npc=>npc!=='duyi')){
  const own=dialogue.catalog.filter(pool=>pool.npc===npc);
  const result=flat(group([...own,...exclusive.map(pool=>({...pool,npc,id:npc+'/'+pool.scope+'/'+pool.key}))]));
  assert.deepEqual(result.map(pool=>pool.id).sort(),own.map(pool=>pool.id).sort());
 }
 assert.ok(flat(group(duyi)).some(pool=>pool.key==='paidTouch'));
});

test('all six bartender editors group every trigger exactly once while preserving editable pool objects',()=>{
 for(const npc of Object.keys(dialogue.names)){
  const pools=dialogue.catalog.filter(pool=>pool.npc===npc&&!(npc==='duyi'&&['headSix','bodySix'].includes(pool.key))),before=pools.slice(),groups=group(pools),result=flat(groups);
  assert.ok(groups.some(group=>group.id==='usual'));assert.ok(groups.some(group=>group.id==='song'));
  assert.equal(result.length,pools.length);assert.equal(new Set(result.map(pool=>pool.id)).size,pools.length);
  assert.deepEqual(result.map(pool=>pool.id).sort(),pools.map(pool=>pool.id).sort());
  assert.deepEqual(pools,before);for(const pool of result)assert.equal(pool,pools.find(original=>original.id===pool.id));
 }
});

test('entry variants stay together, containment night entry follows containment entry, and similar action triggers share categories',()=>{
 const groups=group(dialogue.catalog.filter(pool=>pool.npc==='duyi'));
 const entry=groups.find(group=>group.id==='entry'),containment=entry.audiences.find(audience=>audience.id==='containment'),keys=Array.from(containment.pools,pool=>pool.key);
 assert.deepEqual(keys,['containmentGreetings','nightContainmentGreetings']);
 assert.ok(groups.find(group=>group.id==='kept').audiences.some(audience=>audience.pools.some(pool=>pool.scope==='kept')));
 const category=key=>groups.find(group=>flat([group]).some(pool=>pool.key===key))?.id;
 for(const key of ['milk','rapidOrder'])assert.equal(category(key),'order');
 for(const key of ['regular','containmentRegular','usualGreetings','containmentUsualGreetings'])assert.equal(category(key),'usual');
 for(const key of ['first','count'])assert.equal(category(key),'water');
 for(const key of ['finished','three','five','ten','rankFirst','bottledBeer'])assert.equal(category(key),'drinking');
 for(const key of ['head','armsSix','firstPaidTouch','paidTouch'])assert.equal(category(key),'touch');
 for(const key of ['song','albumTalk','musicPreference'])assert.equal(category(key),'song');
 assert.equal(groups.find(group=>group.id==='song').label,'音乐互动');
 assert.equal(category('conditional.selfContainment.red'),'chatter');
 const jiang=group(dialogue.catalog.filter(pool=>pool.npc==='jiang-zhengyi'));
 assert.ok(jiang.find(group=>group.id==='chatter').audiences.find(audience=>audience.id==='containment').pools.some(pool=>pool.key==='conditional.employeeWithContainmentPresent.red'));
});

test('reserved bartenders retain their empty categories within the same navigation hierarchy',()=>{
 for(const npc of ['bicuillute','guanjue']){
  const result=flat(group(dialogue.catalog.filter(pool=>pool.npc===npc)));assert.ok(result.length>20);assert.ok(result.every(pool=>pool.lines.length===0));
 }
});

test('Bicuillute ear dialogue appears in ordinary portrait touch, including TXT export',()=>{
 const pools=dialogue.catalog.filter(pool=>pool.npc==='bicuillute');
 const touch=group(pools).find(item=>item.id==='touch');
 assert.ok(touch.audiences.find(item=>item.id==='general').pools.some(pool=>pool.key==='ears'));
 const text=context.barDialogueTextExport({bartenders:[{id:'bicuillute',name:'碧翠鲁特'}],pools:[{...pools.find(pool=>pool.key==='ears'),label:'触碰耳朵',lines:[{text:'测试耳朵台词。'}]}]},'bicuillute');
 assert.match(text,/触碰耳朵/);assert.match(text,/测试耳朵台词。/);
});

test('ear hit areas belong only to a visible Bicuillute portrait and do not replace the head area',()=>{
 const ui=readFileSync(new URL('../public/bar-ui.js',import.meta.url),'utf8');
 const position=ui.slice(ui.indexOf(' function positionPortraitZones()'),ui.indexOf(' function positionBubble()'));
 const portrait={hidden:false,getBoundingClientRect:()=>({left:100,top:10,width:200,height:300})},scene={getBoundingClientRect:()=>({left:0,top:0})};
 const zones=['body','head','arms-left','ears-left','ears-right','ears-implant'].map(id=>({dataset:{portraitPart:id.startsWith('ears-')?'ears':id,portraitZone:id},style:{},setAttribute(key,value){this[key]=value;}}));
 const state={AVEDBarPortraitZones:portraitMap,open:true,snapshot:{npc:{id:'bicuillute',name:'碧翠鲁特'}},portraitZones:zones,$:selector=>selector==='.bar-npc'?portrait:scene};
 vm.runInNewContext(position+';positionPortraitZones()',state);
 const ears=zones.slice(3);assert.equal(ears[0].hidden,false);assert.equal(ears[1].hidden,true);assert.equal(ears[2].hidden,false);assert.match(ears[2]['aria-label'],/人工耳蜗/);assert.equal(zones[1].hidden,false);
 assert.equal(ears[0].style.left,100+200*portraitMap.layout('bicuillute','ears-left').bounds[0]+'px');assert.match(ears[2].style.clipPath,/^polygon/);
 state.snapshot.npc.id='waer';vm.runInNewContext('positionPortraitZones()',state);assert.ok(ears.every(zone=>zone.hidden));
 state.snapshot.npc.id='bicuillute';portrait.hidden=true;vm.runInNewContext('positionPortraitZones()',state);assert.ok(zones.every(zone=>zone.hidden));
});
