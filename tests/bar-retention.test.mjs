import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {installBar} from '../server-bar.mjs';

function fixture(t){
 const db=new DatabaseSync(':memory:');
 db.exec(`PRAGMA foreign_keys=ON;CREATE TABLE employees(id INTEGER PRIMARY KEY,display_name TEXT);
  INSERT INTO employees VALUES(1,'One'),(2,'Two'),(3,'Three');
  CREATE TABLE profiles(employee_id INTEGER,anonymous_name TEXT);CREATE TABLE balance_ledger(employee_id INTEGER,delta INTEGER,reason TEXT);`);
 let now=Date.parse('2026-12-26T04:00:00Z');
 const options={db,clock:()=>now,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async req=>req.body,requireEmployee:req=>({id:req.actor}),sessionEmployee:()=>null,balanceFor:()=>1000000,recordLedger:(id,delta,reason)=>db.prepare('INSERT INTO balance_ledger VALUES(?,?,?)').run(id,delta,reason)};
 let service=installBar(options);t.after(()=>{service.close();db.close();});
 const order=(id,employeeId,at,remaining=0)=>{
  db.prepare('INSERT INTO bar_orders(id,employee_id,day,drink_id,price,request_key,created_at) VALUES(?,?,?,\'lemon-cocktail\',100,?,?)').run(id,employeeId,new Date(at).toISOString().slice(0,10),'retention-order-'+id,new Date(at).toISOString());
  db.prepare('INSERT INTO bar_servings(order_id,volume_ml,remaining_ml,sip_count,sips_taken,strength) VALUES(?,200,?,4,?,80)').run(id,remaining,remaining?0:4);
 };
 const sip=(id,at)=>db.prepare('INSERT INTO bar_sips(employee_id,order_id,request_key,amount_ml,weighted_units,day,alias,created_at) VALUES(1,?,?,100,8000,?,\'One\',?)').run(id,'retention-sip-'+id,new Date(at).toISOString().slice(0,10),at);
 return {db,order,sip,get now(){return now;},advance:ms=>now+=ms,get service(){return service;},restart(){service.close();service=installBar(options);}};
}

test('five-day retention removes obsolete orders and cascaded detail while keeping active cups and recent consumption',t=>{
 const f=fixture(t),old=f.now-6*86400000,cutoff=f.now-5*86400000;
 f.order(10,1,old);f.sip(10,old);
 f.order(11,1,old);f.sip(11,f.now-86400000);
 f.order(20,2,old,200);f.db.prepare('INSERT INTO bar_table_state VALUES(?,?,0)').run(2,f.now);
 f.order(30,3,cutoff);
 f.db.prepare('INSERT INTO bar_pours(employee_id,order_id,request_key,action,amount_ml,created_at) VALUES(1,10,\'old-pour-request-01\',\'pour\',100,?)').run(old);
 f.db.prepare('INSERT INTO bar_waer_finished VALUES(10,1,?)').run(old);
 f.db.prepare('INSERT INTO bar_drink_daily VALUES(1,\'2026-12-19\',100,8000,1,\'One\',?)').run(old);
 f.db.prepare('INSERT INTO balance_ledger VALUES(1,-100,\'酒吧点单\')').run();
 f.service.currentOrder(1);f.service.prune();
 assert.deepEqual(f.db.prepare('SELECT id FROM bar_orders ORDER BY id').all().map(row=>row.id),[11,20,30]);
 assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_servings WHERE order_id=10').get().n,0);
 for(const table of ['bar_pours','bar_waer_finished','bar_drink_daily'])assert.equal(f.db.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n,0);
 assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_sips').get().n,1);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM balance_ledger').get().n,1);
 f.advance(31*60000);f.service.prune();assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_orders WHERE id=20').get().n,0);
 assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(),[]);
});

test('cleanup preserves order ID monotonicity after deleting all orders and restarting',async t=>{
 const f=fixture(t);f.order(900,1,f.now-6*86400000);
 f.db.prepare('INSERT INTO bar_table_state VALUES(1,?,900)').run(f.now-6*86400000);
 f.service.prune();assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_orders').get().n,0);f.restart();
 const res={};await f.service.handle({actor:1,method:'POST',body:{drinkId:'lemon-cocktail',requestId:'post-retention-new-order'}},res,new URL('http://localhost/api/player/bar/orders'));
 assert.equal(res.status,200);assert.ok(res.data.receipt.id>900);assert.equal(res.data.myDrink.id,res.data.receipt.id);
});

test('failed cleanup rolls back all order deletions and references',t=>{
 const f=fixture(t);f.order(1,1,f.now-6*86400000);
 f.db.exec("CREATE TRIGGER retention_failure BEFORE DELETE ON bar_sips BEGIN SELECT RAISE(ABORT,'fixture failure'); END");f.sip(1,f.now-6*86400000);
 assert.throws(()=>f.service.prune(),/fixture failure/);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_orders').get().n,1);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_servings').get().n,1);
});

test('cleanup keeps the same five-day usual-drink result even when its orders were purchased earlier',async t=>{
 const f=fixture(t);for(let i=0;i<3;i++){f.order(100+i,1,f.now-6*86400000);f.sip(100+i,f.now-i*86400000);}
 f.order(90,1,f.now-7*86400000);f.sip(90,f.now-7*86400000);
 const read=async()=>{const res={};await f.service.handle({actor:1,method:'GET'},res,new URL('http://localhost/api/player/bar'));assert.equal(res.status,200);return res.data.regularDrink;};
 const before=await read();assert.equal(before.drinkId,'lemon-cocktail');assert.equal(before.days,3);
 f.service.prune();assert.deepEqual(await read(),before);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_orders WHERE id=90').get().n,0);
});
