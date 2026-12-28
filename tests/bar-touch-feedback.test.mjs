import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {installDuyiDialogue} from '../server-bar-duyi.mjs';

const scope=vm.createContext({crypto:{randomUUID},setTimeout,clearTimeout});
vm.runInContext(readFileSync(new URL('../public/bar-touch-feedback.js',import.meta.url),'utf8'),scope);
const {predict,create}=scope.AVEDBarTouchFeedback;
function fixture(t){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec('CREATE TABLE employees(id INTEGER PRIMARY KEY);CREATE TABLE bar_orders(id INTEGER PRIMARY KEY);');
 let now=100000,balance=100000,version=0;const ledger=[];
 const duyi=installDuyiDialogue({db,clock:()=>now,recordLedger:(id,amount)=>{balance+=amount;ledger.push(amount);}});
 const state=()=>({npc:{id:'duyi'},npcId:'duyi',balance,serverTime:now,stateVersion:++version,touchState:duyi.touchState(1)});
 const touch=body=>{const result=duyi.touch({employeeId:1,...body});return {...state(),touchCharge:result.charge};};
 const batch=body=>{const values=duyi.batch(1,body.touches);return {...state(),touchCharge:values.reduce((n,v)=>n+v.charge,0),acknowledgedTouches:body.touches.map(v=>v.requestId),touchResults:body.touches.map((v,i)=>({requestId:v.requestId,charge:values[i].charge}))};};
 return {duyi,ledger,state,touch,batch,now:()=>now,advance:ms=>now+=ms};
}
test('predicted tariffs match server thresholds, slow clicks, and all three charge tiers',t=>{
 const f=fixture(t);let state=null;
 for(let i=0;i<90;i++){
  if(i<3)f.advance(11000);else f.advance(30);
  const predicted=predict(state,f.now()),actual=f.touch({part:['head','arms','body'][i%3],requestId:randomUUID()});
  assert.equal(predicted.charge,actual.touchCharge,'touch '+(i+1));state=predicted.state;
 }
 assert.ok(f.ledger.includes(-100));assert.ok(f.ledger.includes(-1000));assert.ok(f.ledger.includes(-10000));
});

test('53 rapid touches use two bounded requests and two ledger rows with immediate predictions',async t=>{
 const f=fixture(t),requests=[],shown=[],effects=[],lines=[];
 const ui=create({api:(path,{body})=>new Promise(resolve=>requests.push({resolve,body})),active:()=>true,onBalance:value=>shown.push(value),onCharge:(item,amount)=>effects.push(amount),onLine:data=>lines.push(data),onError:assert.fail,now:f.now});
 ui.receive(f.state());const tasks=[];for(let i=0;i<53;i++)tasks.push(ui.touch('head',{}));
 assert.equal(requests.length,0);assert.equal(shown.at(-1),63500);assert.equal(effects.length,41);
 const flush=ui.flush();assert.equal(requests.length,1);assert.equal(requests[0].body.touches.length,32);
 requests[0].resolve(f.batch(requests[0].body));await new Promise(setImmediate);
 assert.equal(requests.length,2);assert.equal(requests[1].body.touches.length,21);requests[1].resolve(f.batch(requests[1].body));
 await flush;await Promise.all(tasks);assert.equal(shown.at(-1),63500);assert.equal(f.ledger.length,2);assert.equal(effects.length,41);assert.equal(lines.length,2);
 ui.receive({...f.state(),serverTime:f.now()-1,balance:100000});assert.equal(shown.at(-1),63500,'old stream data cannot restore a stale balance');
});
test('lost batch response retries the same touch IDs without charging twice',async t=>{
 const f=fixture(t);for(let i=0;i<12;i++)f.touch({part:'head',requestId:randomUUID()});
 const shown=[],bodies=[];let failed=false;
 const ui=create({api:async(path,{body})=>{bodies.push(body);const receipt=f.batch(body);if(!failed){failed=true;f.duyi.resetTouch(1);throw Object.assign(Error('lost'),{code:'NETWORK'});}return receipt;},sleep:async()=>{},active:()=>true,onBalance:v=>shown.push(v),onCharge:()=>{},onLine:()=>{},onError:assert.fail,now:f.now});
 ui.receive(f.state());const task=ui.touch('head',{});await ui.flush();await task;
 assert.equal(bodies.length,2);assert.deepEqual(bodies[0],bodies[1]);assert.deepEqual(f.ledger,[-100]);assert.equal(shown.at(-1),99900);
});
test('rejected batches restore predictions and exit flushes buffered touches without playing effects',async t=>{
 const f=fixture(t);for(let i=0;i<12;i++)f.touch({part:'head',requestId:randomUUID()});
 const shown=[],errors=[];let active=true;
 const ui=create({api:async(path)=>{if(path==='/api/player/bar')return f.state();throw Object.assign(Error('rejected'),{status:400});},active:()=>active,onBalance:v=>shown.push(v),onCharge:()=>{},onLine:()=>{},onError:e=>errors.push(e),now:f.now});
 ui.receive(f.state());ui.touch('head',{});assert.equal(shown.at(-1),99900);await ui.flush();assert.equal(shown.at(-1),100000);assert.equal(errors.length,1);
 let calls=0;const exiting=create({api:async(path,{body})=>{calls++;return f.batch(body);},active:()=>active,authorized:()=>true,onBalance:()=>{},onCharge:()=>{},onLine:assert.fail,onError:assert.fail,now:f.now});
 exiting.receive(f.state());exiting.touch('body',{});active=false;await exiting.settled();assert.equal(calls,1);assert.deepEqual(f.ledger,[-100]);
});
test('switching isolates old batch replies from new character effects and dialogue',async t=>{
 const f=fixture(t);for(let i=0;i<13;i++)f.touch({part:'body',requestId:randomUUID()});
 const effects=[],lines=[],errors=[],requests=[],shown=[];
 const ui=create({api:(path,{body})=>new Promise((resolve,reject)=>requests.push({body,resolve,reject})),active:()=>true,onBalance:value=>shown.push(value),onCharge:(_,amount)=>effects.push(amount),onLine:data=>lines.push(data),onError:error=>errors.push(error),now:f.now});
 ui.receive(f.state());ui.touch('head',{});const flushing=ui.flush();assert.equal(effects.length,1);
 ui.select('jiang-zhengyi');const next=ui.touch('body',{});const accepted=f.batch(requests[0].body);ui.receive({...accepted,npcId:'jiang-zhengyi',touchState:null});assert.equal(shown.at(-1),99800,'stream acknowledgements must not subtract an old paid batch twice');requests[0].resolve(accepted);await new Promise(setImmediate);
 assert.equal(lines.length,0);assert.equal(effects.length,1);assert.equal(requests[1].body.bartenderId,'jiang-zhengyi');
 requests[1].resolve({npcId:'jiang-zhengyi',serverTime:f.now(),stateVersion:100,balance:99800,touchState:null,touchCharge:0});await flushing;await next;
 ui.touch('head',{});const stale=ui.flush();ui.select('afulei');requests[2].reject(Error('stale'));await stale;assert.equal(errors.length,0);
 await ui.touch('body',{});assert.equal(requests.length,3);
});
test('batch event times preserve the rolling window and failed debit rolls back counters and receipts',t=>{
 const f=fixture(t);const at=f.now();f.advance(12000);
 const events=Array.from({length:12},(_,i)=>({part:['head','arms','body'][i%3],requestId:randomUUID(),at:i===0?at:at+11000+i}));
 f.duyi.batch(1,events);assert.equal(f.duyi.touchState(1).events.length,11);assert.equal(f.duyi.touchState(1).warningClicks,1);assert.equal(f.ledger.length,0);
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());db.exec('CREATE TABLE employees(id INTEGER PRIMARY KEY);CREATE TABLE bar_orders(id INTEGER PRIMARY KEY);');let fail=true,debits=0;
 const duyi=installDuyiDialogue({db,clock:f.now,recordLedger:()=>{if(fail)throw Error('write failed');debits++;}});
 const items=Array.from({length:15},()=>({part:'body',requestId:randomUUID(),at:f.now()}));
 assert.throws(()=>duyi.batch(1,items),/write failed/);assert.equal(duyi.touchState(1).events.length,0);
 fail=false;duyi.batch(1,items);assert.equal(debits,1);assert.equal(duyi.touchState(1).chargedClicks,3);duyi.batch(1,items);assert.equal(debits,1);
});
