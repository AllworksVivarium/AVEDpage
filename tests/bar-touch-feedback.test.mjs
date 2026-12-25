import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {installDuyiDialogue} from '../server-bar-duyi.mjs';

const scope=vm.createContext({crypto:{randomUUID},setTimeout});
vm.runInContext(readFileSync(new URL('../public/bar-touch-feedback.js',import.meta.url),'utf8'),scope);
const {predict,create}=scope.AVEDBarTouchFeedback;
function fixture(t){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec('CREATE TABLE employees(id INTEGER PRIMARY KEY);CREATE TABLE bar_orders(id INTEGER PRIMARY KEY);');
 let now=100000,balance=100000,version=0;const ledger=[];
 const duyi=installDuyiDialogue({db,clock:()=>now,recordLedger:(id,amount)=>{balance+=amount;ledger.push(amount);}});
 const state=()=>({npc:{id:'duyi'},npcId:'duyi',balance,serverTime:now,stateVersion:++version,touchState:duyi.touchState(1)});
 const touch=body=>{const result=duyi.touch({employeeId:1,...body});return {...state(),touchCharge:result.charge};};
 return {duyi,ledger,state,touch,now:()=>now,advance:ms=>now+=ms};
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
test('rapid clicks update immediately and reversed responses never double-subtract or rewind balance',async t=>{
 const f=fixture(t),requests=[],shown=[],effects=[],lines=[];
 const ui=create({api:(path,{body})=>new Promise(resolve=>requests.push({resolve,data:f.touch(body)})),active:()=>true,onBalance:value=>shown.push(value),onCharge:(item,amount)=>effects.push(amount),onLine:data=>lines.push(data),onError:assert.fail,now:f.now});
 ui.receive(f.state());const tasks=[];
 for(let i=0;i<53;i++)tasks.push(ui.touch('head',{}));
 assert.equal(shown.at(-1),63500,'pending deductions are visible before any response');
 assert.equal(effects.length,41);
 for(const request of requests.toReversed()){request.resolve(request.data);await new Promise(resolve=>setImmediate(resolve));}
 await Promise.all(tasks);assert.equal(shown.at(-1),f.state().balance);assert.equal(shown.at(-1),63500);assert.equal(effects.length,41);assert.equal(lines.length,1,'older dialogue cannot replace the latest response');
});
test('lost response retries use one receipt, including after the visit resets',async t=>{
 const f=fixture(t);for(let i=0;i<12;i++)f.touch({part:'head',requestId:randomUUID()});
 const shown=[],keys=[];let failed=false;
 const ui=create({api:async(path,{body})=>{keys.push(body.requestId);const receipt=f.touch(body);if(!failed){failed=true;f.duyi.resetTouch(1);throw Object.assign(Error('lost'),{code:'NETWORK'});}return receipt;},sleep:async()=>{},active:()=>true,onBalance:v=>shown.push(v),onCharge:()=>{},onLine:()=>{},onError:assert.fail,now:f.now});
 ui.receive(f.state());await ui.touch('head',{});
 assert.equal(keys.length,2);assert.equal(keys[0],keys[1]);assert.deepEqual(f.ledger,[-100]);assert.equal(shown.at(-1),99900);
});
test('rejected predictions restore balance and late replies cannot change another visit',async t=>{
 const f=fixture(t);for(let i=0;i<12;i++)f.touch({part:'head',requestId:randomUUID()});
 const shown=[],errors=[];let active=true,resolve;
 const ui=create({api:async(path)=>{if(path==='/api/player/bar')return f.state();throw Object.assign(Error('rejected'),{code:'HTTP_ERROR',status:400});},active:()=>active,onBalance:v=>shown.push(v),onCharge:()=>{},onLine:()=>{},onError:e=>errors.push(e),now:f.now});
 ui.receive(f.state());const task=ui.touch('head',{});assert.equal(shown.at(-1),99900);await task;assert.equal(shown.at(-1),100000);assert.equal(errors.length,1);
 const late=create({api:()=>new Promise(r=>resolve=r),active:()=>active,onBalance:v=>shown.push(v),onCharge:()=>{},onLine:assert.fail,onError:assert.fail,now:f.now});late.receive(f.state());const pending=late.touch('head',{});active=false;const before=shown.length;resolve(f.state());await pending;assert.equal(shown.length,before);
});
