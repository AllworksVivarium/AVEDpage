import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {EventEmitter} from 'node:events';
import {randomUUID} from 'node:crypto';
import {installBar} from '../server-bar.mjs';

function fixture(t){
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE employees(id INTEGER PRIMARY KEY,balance INTEGER,display_name TEXT);CREATE TABLE profiles(employee_id INTEGER,anonymous_name TEXT);INSERT INTO employees VALUES(1,1000,'甲'),(2,1000,'乙');INSERT INTO profiles VALUES(1,'甲'),(2,'乙');");
 let now=Date.parse('2026-12-25T04:00:00Z');
 const options={db,clock:()=>now,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async req=>req.body,
  requireEmployee:(req,res)=>{if(!req.actor){res.status=401;return null;}return {id:req.actor};},sessionEmployee:req=>({id:req.actor}),
  requireAdmin:(req,res)=>{if(!req.admin){res.status=403;return null;}return {id:req.actor};},balanceFor:id=>db.prepare('SELECT balance FROM employees WHERE id=?').get(id).balance,
  recordLedger(id,delta){if(options.balanceFor(id)+delta<0)throw Error('余额不足');db.prepare('UPDATE employees SET balance=balance+? WHERE id=?').run(delta,id);}};
 let bar=installBar(options);t.after(()=>{bar.close();db.close();});
 const request=async(path,body,actor=1,admin=true,method='POST')=>{const res=new EventEmitter();res.end=()=>{};await bar.handle({actor,admin,method,body},res,new URL('http://localhost'+path));return res;};
 const stats=async()=>{const response=await request('/api/admin/bar-interaction-stats',{code:'0401'});assert.equal(response.status,200);return response.data.items;};
 return {db,request,stats,advance:ms=>now+=ms,restart(){bar.close();bar=installBar(options);}};
}

test('only an authenticated administrator with the extra code can read aggregate bartender counters',async t=>{
 const f=fixture(t),path='/api/admin/bar-interaction-stats';
 assert.equal((await f.request(path,{code:'0401'},2,false)).status,403);
 assert.equal((await f.request(path,{code:'wrong'})).status,403);
 assert.equal((await f.request(path,null,1,true,'GET')).status,405);
 const items=await f.stats();assert.equal(items.length,6);assert.ok(items.every(row=>row.visibleMs===0&&row.talkCount===0&&row.touchCount===0&&row.touchCharge===0));
 assert.deepEqual(Object.keys(items[0]).sort(),['bartenderId','name','talkCount','touchCharge','touchCount','visibleMs']);
 for(let i=0;i<10;i++)await f.request(path,{code:'bad'});
 assert.equal((await f.request(path,{code:'0401'})).status,429);f.advance(60001);assert.equal((await f.request(path,{code:'0401'})).status,200);
});

test('client batches are bounded, atomic, deduplicated and anonymous in storage; totals survive restart',async t=>{
 const f=fixture(t),path='/api/player/bar/interactions',row={bartenderId:'waer',visibleMs:60000,talkCount:3,touchCount:7},batch={requestId:randomUUID(),items:[row]};
 assert.equal((await f.request(path,batch,null,false)).status,401);
 assert.equal((await f.request(path,batch)).status,200);assert.equal((await f.request(path,batch)).status,200);
 for(const invalid of [{...row,visibleMs:90001},{...row,talkCount:-1},{...row,touchCount:0.5},{...row,bartenderId:'none'}])assert.equal((await f.request(path,{requestId:randomUUID(),items:[row,invalid]})).status,400);
 await f.request(path,{requestId:randomUUID(),items:[{bartenderId:'duyi',visibleMs:1000,talkCount:2,touchCount:100}]});
 f.restart();const items=await f.stats(),waer=items.find(row=>row.bartenderId==='waer'),duyi=items.find(row=>row.bartenderId==='duyi');
 assert.equal(waer.visibleMs,60000);assert.equal(waer.talkCount,3);assert.equal(waer.touchCount,7);assert.equal(waer.touchCharge,0);
 assert.equal(duyi.touchCount,0,'client cannot inflate server-counted touches');assert.equal(duyi.talkCount,2);
 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM bar_bartender_stats').get().n,6);
 assert.deepEqual(f.db.prepare('PRAGMA table_info(bar_bartender_stats)').all().map(column=>column.name),['bartender_id','visible_ms','talk_count','touch_count','touch_charge']);
});

test('actual accepted touches and successful fees count once, independently of dialogue text and orders',async t=>{
 const f=fixture(t);await f.request('/api/player/bar/bartender',{bartenderId:'duyi'});
 let last;for(let i=0;i<13;i++){last={part:'head',requestId:randomUUID()};assert.equal((await f.request('/api/player/bar/touch',last)).status,200);}
 await f.request('/api/player/bar/touch',last);
 let duyi=(await f.stats()).find(row=>row.bartenderId==='duyi');assert.equal(duyi.touchCount,13);assert.equal(duyi.touchCharge,100);
 f.db.exec('UPDATE employees SET balance=0 WHERE id=1');assert.equal((await f.request('/api/player/bar/touch',{part:'arms',requestId:randomUUID()})).status,400);
 duyi=(await f.stats()).find(row=>row.bartenderId==='duyi');assert.equal(duyi.touchCount,13);assert.equal(duyi.touchCharge,100);
 await f.request('/api/player/bar/bartender',{bartenderId:'jiang-zhengyi'});const touch={part:'head',requestId:randomUUID()};await f.request('/api/player/bar/touch',touch);await f.request('/api/player/bar/touch',touch);
 const jiang=(await f.stats()).find(row=>row.bartenderId==='jiang-zhengyi');assert.equal(jiang.touchCount,1);assert.equal(jiang.touchCharge,0);
});
