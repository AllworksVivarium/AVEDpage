import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {installDuyiDialogue} from '../server-bar-duyi.mjs';
import dialogue from '../public/bar-dialogue.js';
function fixture(t,{reject=false}={}){
 const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE employees(id INTEGER PRIMARY KEY);CREATE TABLE bar_orders(id INTEGER PRIMARY KEY);INSERT INTO employees VALUES(1);');
 const action='*换上大杯子*',ordinary='另一句';let rolls=[],halfDraw=false;
 const service=installDuyiDialogue({db,clock:()=>1000,recordLedger(){},lines:{...dialogue.defaults.duyi,ten:[action,ordinary,'第三句']},originalLine:(key,text)=>text===action?'*默默把你的杯子换成了更大的*':text,random:n=>{rolls.push(n);if(n===2&&!halfDraw){halfDraw=true;return reject?1:0;}return 0;}});
 let id=0;const finish=()=>{db.prepare('INSERT INTO bar_orders VALUES(?)').run(++id);return service.finished({employeeId:1,orderId:id,drinkId:'cocktail'});};
 t.after(()=>db.close());return {service,finish,action,ordinary,rolls};
}
test('the selected large-cup line has a half gate and only the actual spoken action emits the effect',t=>{
 const accepted=fixture(t);let result;for(let i=0;i<10;i++)result=accepted.finish();assert.equal(result.text,accepted.action);assert.equal(result.enlargeCup,true);assert.deepEqual(accepted.rolls,[3,2]);
 const rejected=fixture(t,{reject:true});for(let i=0;i<10;i++)result=rejected.finish();assert.equal(result.text,rejected.ordinary);assert.equal(result.enlargeCup,false);assert.deepEqual(rejected.rolls,[3,2,2]);
});
test('re-entering resets completion counts even at the same instant and keeps the new visit independent',t=>{
 const f=fixture(t);for(let i=0;i<9;i++)f.finish();f.service.beginVisit(1);
 assert.notEqual(f.finish()?.enlargeCup,true,'previous visit cannot supply nine completed cups');
 let result;for(let i=1;i<10;i++)result=f.finish();assert.equal(result.enlargeCup,true);
 f.service.beginVisit(1);assert.notEqual(f.finish()?.enlargeCup,true);
});
test('UI latches enlargement only with a spoken line and keeps it across ordinary state updates',()=>{
 const source=readFileSync(new URL('../public/bar-ui.js',import.meta.url),'utf8'),start=source.indexOf(' function receive('),end=source.indexOf('  const dayChanged=',start);
 const c={open:true,getUser:()=>({id:1}),feedback:{textContent:''},snapshot:null,switchWork:null,confirmedNpc:null,interactionStats:null,duyiBigCup:false,layout:'old'};
 vm.createContext(c);vm.runInContext(source.slice(start,end)+'\n}',c);
 const base={selfId:1,npc:{id:'duyi'}};c.receive({...base,bartenderEnlargeCup:true});assert.equal(c.duyiBigCup,false);
 c.receive({...base,bartenderLine:'其他台词'});assert.equal(c.duyiBigCup,false);
 c.receive({...base,bartenderLine:'换上大杯子',bartenderEnlargeCup:true});assert.equal(c.duyiBigCup,true);assert.equal(c.layout,'');
 c.snapshot=base;c.receive({...base,myDrink:{id:2}});assert.equal(c.duyiBigCup,true,'changing drinks retains the effect');
 c.receive({...base,npc:{id:'one'}});assert.equal(c.duyiBigCup,false);
 c.snapshot={...base,npc:{id:'one'}};c.receive(base);assert.equal(c.duyiBigCup,false,'switching back does not restore it');
});
