import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {installBarCoasters} from '../server-bar-coasters.mjs';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

test('coasters browse the latest ten in order, wrap after ten, and keep the existing daily write rule',t=>{
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());db.exec('CREATE TABLE employees(id INTEGER PRIMARY KEY,display_name TEXT);');
 const now=Date.parse('2026-12-26T08:00:00+08:00');let time=now;
 const service=installBarCoasters({db,clock:()=>time,dayFor:()=> '2026-12-26',name:id=>'匿名'+id});
 const employee=db.prepare('INSERT INTO employees VALUES(?,?)'),insert=db.prepare('INSERT INTO bar_coasters VALUES(?,?,?,?,?,?,?)');
 for(let i=1;i<=14;i++){employee.run(i,'实名'+i);insert.run(i,i,'2026-12-26','匿名'+i,'anonymous','留言'+i,now-i*1000);}
 let data=service.read(1);assert.deepEqual(data.items.map(item=>item.id),[2,3,4,5,6,7,8,9,10,11]);assert.equal(data.message.id,2);
 const seen=[];for(let i=0;i<10;i++){seen.push(data.message.id);data=service.read(1,data.message.id);}assert.equal(new Set(seen).size,10);assert.equal(data.message.id,2);
 assert.equal(data.own.body,'留言1');assert.equal(data.items.some(item=>'employee_id' in item),false);
 time+=2000;service.write({id:1},{body:'更新自己的当天留言'});assert.equal(db.prepare('SELECT COUNT(*) AS n FROM bar_coasters WHERE employee_id=1').get().n,1);
 db.prepare('UPDATE bar_coasters SET updated_at=? WHERE employee_id!=1').run(now-31*86400000);
 assert.deepEqual(service.read(1).items.map(item=>item.id),[1]);
});

test('switching reads the loaded ten locally without extra requests and preserves the writing draft',()=>{
 const source=readFileSync(new URL('../public/bar-play.js',import.meta.url),'utf8'),nodes=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{value:'尚未提交的草稿',textContent:'',disabled:false,classList:{toggle(){}}});return nodes.get(selector);};
 const context={coaster:{querySelector:node},coasterItems:[],coasterMessage:null,coasterBusy:false,getIdentity:()=> 'anonymous'};
 const render=source.slice(source.indexOf(' function renderCoaster('),source.indexOf(' async function openCoaster('));
 const next=source.split('\n').find(line=>line.startsWith(" coaster.querySelector('[data-coaster-another]').onclick="));
 vm.runInNewContext(render+next,context);
 const items=Array.from({length:10},(_,i)=>({id:i+1,body:'留言'+i,alias:'匿名'}));context.data={items,message:items[0]};vm.runInNewContext('renderCoaster(data)',context);
 for(let i=1;i<=10;i++){node('[data-coaster-another]').onclick();assert.equal(node('[data-coaster-body]').textContent,items[i%10].body);}
 assert.equal(node('textarea').value,'尚未提交的草稿');
 context.data={items:[items[0]],message:items[0]};vm.runInNewContext('renderCoaster(data)',context);assert.equal(node('[data-coaster-another]').disabled,true);
});
